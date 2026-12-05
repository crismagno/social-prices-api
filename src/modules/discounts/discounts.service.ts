import {
	notExpiredFilter,
	toExpiresAt,
} from '../../shared/common/price-rules/price-rules-expiry';
import { FilterQuery, Model } from 'mongoose';

import {
	BadRequestException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';

import { schemasName } from '../../infra/database/mongo/schemas';
import PriceRulesEnum from '../../shared/common/price-rules/price-rules.enum';
import { priceRuleValuesError } from '../../shared/common/price-rules/price-rules-validation';
import { queryOptions } from '../../shared/utils/table/table-state';
import {
	ITableStateRequest,
	ITableStateResponse,
} from '../../shared/utils/table/table-state.interface';
import { IProduct } from '../products/interfaces/product.interface';
import { ProductsService } from '../products/products.service';
import { IStore } from '../stores/interfaces/store.interface';
import { StoresService } from '../stores/stores.service';
import CreateDiscountDto from './interfaces/dto/createDiscount.dto';
import UpdateDiscountDto from './interfaces/dto/updateDiscount.dto';
import { IDiscount } from './interfaces/discounts.interface';
import { Discount } from './interfaces/discounts.schema';

/** What of a discount is stored: the same for a new one and a changed one. */
type TDiscountFields = Pick<
	IDiscount,
	| 'name'
	| 'description'
	| 'type'
	| 'valueType'
	| 'value'
	| 'minQuantity'
	| 'useOnSite'
	| 'isActive'
	| 'expiresAt'
> & { productIds: string[]; storeIds: string[] };

@Injectable()
export class DiscountsService {
	// #region Constructor

	constructor(
		@InjectModel(schemasName.discount)
		private readonly _discountModel: Model<Discount>,
		private readonly _productsService: ProductsService,
		private readonly _storesService: StoresService,
	) {}

	// #endregion

	// #region Public Methods

	public async findById(
		discountId: string,
		userId: string,
	): Promise<IDiscount | null> {
		return this._discountModel.findOne({ _id: discountId, userId });
	}

	/** Every discount of the user, on or off: what the screen of them shows. */
	public async findByUser(userId: string): Promise<IDiscount[]> {
		return this._discountModel.find({ userId }).sort({ createdAt: -1 });
	}

	public async findByUserTableState(
		userId: string,
		tableState: ITableStateRequest<IDiscount>,
	): Promise<ITableStateResponse<IDiscount[]>> {
		const filter: FilterQuery<IDiscount> = { userId };

		if (tableState.search) {
			const search = new RegExp(this._escapeRegExp(tableState.search), 'i');

			filter.$or = [{ name: search }, { description: search }];
		}

		if (tableState.filters?.type?.length) {
			filter.type = { $in: tableState.filters.type as PriceRulesEnum.Type[] };
		}

		const [total, data]: [number, IDiscount[]] = await Promise.all([
			this._discountModel.countDocuments(filter),
			this._discountModel.find(
				filter,
				null,
				queryOptions<IDiscount>(tableState),
			),
		]);

		return { data, total };
	}

	/** The discounts a sale of this user gets. */
	public async findActiveByUser(userId: string): Promise<IDiscount[]> {
		return this._discountModel.find({
			userId,
			isActive: true,
			...notExpiredFilter(),
		});
	}

	/** The discounts a visitor of this user's site gets. */
	public async findActiveForSiteByUser(userId: string): Promise<IDiscount[]> {
		return this._discountModel.find({
			userId,
			isActive: true,
			useOnSite: true,
			...notExpiredFilter(),
		});
	}

	public async create(
		userId: string,
		createDiscountDto: CreateDiscountDto,
	): Promise<IDiscount> {
		const fields: TDiscountFields = await this._toFieldsOrFail(
			userId,
			createDiscountDto,
		);

		const now: Date = new Date();

		return (await this._discountModel.create({
			...fields,
			userId,
			createdAt: now,
			updatedAt: now,
		})) as unknown as IDiscount;
	}

	public async update(
		userId: string,
		updateDiscountDto: UpdateDiscountDto,
	): Promise<IDiscount> {
		const discount: IDiscount | null = await this.findById(
			updateDiscountDto.discountId,
			userId,
		);

		if (!discount) {
			throw new NotFoundException('Discount not found!');
		}

		const fields: TDiscountFields = await this._toFieldsOrFail(
			userId,
			updateDiscountDto,
		);

		return this._discountModel.findOneAndUpdate(
			{ _id: updateDiscountDto.discountId, userId },
			{ $set: { ...fields, updatedAt: new Date() } },
			{ new: true },
		);
	}

	// #endregion

	// #region Private Methods

	/** The discount as it is stored, or why it cannot be. */
	private async _toFieldsOrFail(
		userId: string,
		dto: CreateDiscountDto,
	): Promise<TDiscountFields> {
		const productIds: string[] = Array.from(
			new Set((dto.productIds ?? []).map(String)),
		);

		// A discount is of products: with none it would be of nothing.
		if (!productIds.length) {
			throw new BadRequestException('Select at least one product.');
		}

		const valuesError: string | null = priceRuleValuesError({
			type: dto.type,
			valueType: dto.valueType,
			value: dto.value,
			productIds,
			minQuantity: dto.minQuantity,
		});

		if (valuesError) {
			throw new BadRequestException(valuesError);
		}

		await this._assertProductsOfUser(userId, productIds);

		// No stores is allowed: the discount is then valid in all of them.
		const storeIds: string[] = Array.from(
			new Set((dto.storeIds ?? []).map(String)),
		);

		if (storeIds.length) {
			await this._assertStoresOfUser(userId, storeIds);
		}

		return {
			name: dto.name.trim(),
			description: dto.description?.trim() || null,
			type: dto.type,
			valueType: dto.valueType,
			value: dto.value,
			productIds,
			storeIds,
			minQuantity:
				dto.type === PriceRulesEnum.Type.QUANTITY ? dto.minQuantity : null,
			useOnSite: !!dto.useOnSite,
			isActive: !!dto.isActive,
			expiresAt: toExpiresAt(dto.expiresAt),
		};
	}

	private async _assertProductsOfUser(
		userId: string,
		productIds: string[],
	): Promise<void> {
		const products: IProduct[] =
			await this._productsService.findByIds(productIds);

		const ownedIds: Set<string> = new Set(
			products
				.filter((product: IProduct) => String(product.userId) === userId)
				.map((product: IProduct) => String(product._id)),
		);

		if (productIds.some((productId: string) => !ownedIds.has(productId))) {
			throw new BadRequestException('Some products were not found.');
		}
	}

	private async _assertStoresOfUser(
		userId: string,
		storeIds: string[],
	): Promise<void> {
		const stores: IStore[] = await this._storesService.findByIds(storeIds);

		const ownedIds: Set<string> = new Set(
			stores
				.filter((store: IStore) => String(store.userId) === userId)
				.map((store: IStore) => String(store._id)),
		);

		if (storeIds.some((storeId: string) => !ownedIds.has(storeId))) {
			throw new BadRequestException('Some stores were not found.');
		}
	}

	private _escapeRegExp(text: string): string {
		return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	}

	// #endregion
}
