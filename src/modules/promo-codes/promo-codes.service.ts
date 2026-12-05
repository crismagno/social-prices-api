import { promoCodeTableFiltersOf } from './promo-code-table-filters';
import {
	notExpiredFilter,
	toExpiresAt,
} from '../../shared/common/price-rules/price-rules-expiry';
import { priceRuleValuesError } from '../../shared/common/price-rules/price-rules-validation';
import PriceRulesEnum from '../../shared/common/price-rules/price-rules.enum';
import { FilterQuery, Model } from 'mongoose';

import {
	BadRequestException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';

import { schemasName } from '../../infra/database/mongo/schemas';
import { queryOptions } from '../../shared/utils/table/table-state';
import {
	ITableStateRequest,
	ITableStateResponse,
} from '../../shared/utils/table/table-state.interface';
import { IProduct } from '../products/interfaces/product.interface';
import { ProductsService } from '../products/products.service';
import { IStore } from '../stores/interfaces/store.interface';
import { StoresService } from '../stores/stores.service';
import { normalizePromoCode } from '../../shared/common/price-rules/price-rules-calculator';
import CreatePromoCodeDto from './interfaces/dto/createPromoCode.dto';
import UpdatePromoCodeDto from './interfaces/dto/updatePromoCode.dto';
import PromoCodesEnum from './interfaces/promo-codes.enum';
import { IPromoCode } from './interfaces/promo-codes.interface';
import { PromoCode } from './interfaces/promo-codes.schema';

/** What of a rule is stored: the same for a new one and a changed one. */
type TPromoCodeFields = Pick<
	IPromoCode,
	| 'name'
	| 'code'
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
export class PromoCodesService {
	// #region Constructor

	constructor(
		@InjectModel(schemasName.promoCode)
		private readonly _promoCodeModel: Model<PromoCode>,
		private readonly _productsService: ProductsService,
		private readonly _storesService: StoresService,
	) {}

	// #endregion

	// #region Public Methods

	public async findById(
		promoCodeId: string,
		userId: string,
	): Promise<IPromoCode | null> {
		return this._promoCodeModel.findOne({ _id: promoCodeId, userId });
	}

	public async findByUserTableState(
		userId: string,
		tableState: ITableStateRequest<IPromoCode>,
	): Promise<ITableStateResponse<IPromoCode[]>> {
		const filter: FilterQuery<IPromoCode> = { userId };

		if (tableState.search) {
			const search = new RegExp(this._escapeRegExp(tableState.search), 'i');

			filter.$or = [
				{ name: search },
				{ code: search },
				{ description: search },
			];
		}

		const conditions: FilterQuery<IPromoCode>[] = promoCodeTableFiltersOf(
			tableState.filters,
		);

		if (conditions.length) {
			filter.$and = conditions;
		}

		const [total, data]: [number, IPromoCode[]] = await Promise.all([
			this._promoCodeModel.countDocuments(filter),
			this._promoCodeModel.find(
				filter,
				null,
				queryOptions<IPromoCode>(tableState),
			),
		]);

		return { data, total };
	}

	/** The rules a sale of this user may get. */
	public async findActiveByUser(userId: string): Promise<IPromoCode[]> {
		return this._promoCodeModel.find({
			userId,
			isActive: true,
			...notExpiredFilter(),
		});
	}

	/**
	 * The promo code a visitor of this user's site typed, if it is on and is one
	 * of the site's: none when the code is not known.
	 */
	public async findActiveForSiteByCode(
		userId: string,
		typedCode: string | null | undefined,
	): Promise<IPromoCode[]> {
		const code: string = normalizePromoCode(typedCode);

		if (!code) {
			return [];
		}

		return this._promoCodeModel.find({
			userId,
			isActive: true,
			useOnSite: true,
			code,
			...notExpiredFilter(),
		});
	}

	public async create(
		userId: string,
		createPromoCodeDto: CreatePromoCodeDto,
	): Promise<IPromoCode> {
		const fields: TPromoCodeFields = await this._toFieldsOrFail(
			userId,
			createPromoCodeDto,
		);

		const now: Date = new Date();

		return (await this._promoCodeModel.create({
			...fields,
			userId,
			createdAt: now,
			updatedAt: now,
		})) as unknown as IPromoCode;
	}

	public async update(
		userId: string,
		updatePromoCodeDto: UpdatePromoCodeDto,
	): Promise<IPromoCode> {
		const promoCode: IPromoCode | null = await this.findById(
			updatePromoCodeDto.promoCodeId,
			userId,
		);

		if (!promoCode) {
			throw new NotFoundException('PromoCode not found!');
		}

		const fields: TPromoCodeFields = await this._toFieldsOrFail(
			userId,
			updatePromoCodeDto,
			updatePromoCodeDto.promoCodeId,
		);

		return this._promoCodeModel.findOneAndUpdate(
			{ _id: updatePromoCodeDto.promoCodeId, userId },
			{ $set: { ...fields, updatedAt: new Date() } },
			{ new: true },
		);
	}

	// #endregion

	// #region Private Methods

	/** The rule as it is stored, or why it cannot be. */
	private async _toFieldsOrFail(
		userId: string,
		dto: CreatePromoCodeDto,
		promoCodeId?: string,
	): Promise<TPromoCodeFields> {
		const productIds: string[] = Array.from(
			new Set((dto.productIds ?? []).map(String)),
		);

		const isQuantity: boolean = dto.type === PriceRulesEnum.Type.QUANTITY;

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

		// What makes it a promo code: without one it would be a discount.
		const code: string = normalizePromoCode(dto.code);

		if (!PromoCodesEnum.CODE_PATTERN.test(code)) {
			throw new BadRequestException(
				'The code must have 3 to 30 letters, digits, dashes or underscores.',
			);
		}

		await this._assertCodeIsFree(userId, code, promoCodeId);

		// No stores is allowed too: the rule is then valid in all of them.
		const storeIds: string[] = Array.from(
			new Set((dto.storeIds ?? []).map(String)),
		);

		if (storeIds.length) {
			await this._assertStoresOfUser(userId, storeIds);
		}

		// No products is allowed: the rule is then of the whole purchase.
		if (productIds.length) {
			await this._assertProductsOfUser(userId, productIds);
		}

		return {
			name: dto.name.trim(),
			code,
			description: dto.description?.trim() || null,
			type: dto.type,
			valueType: dto.valueType,
			value: dto.value,
			productIds,
			storeIds,
			minQuantity: isQuantity ? dto.minQuantity : null,
			useOnSite: !!dto.useOnSite,
			isActive: !!dto.isActive,
			expiresAt: toExpiresAt(dto.expiresAt),
		};
	}

	/** Two rules of a user with one code could not be told apart when typed. */
	private async _assertCodeIsFree(
		userId: string,
		code: string,
		promoCodeId?: string,
	): Promise<void> {
		const existing: IPromoCode | null = await this._promoCodeModel.findOne({
			userId,
			code,
		});

		if (existing && String(existing._id) !== promoCodeId) {
			throw new BadRequestException(`The code "${code}" is already in use.`);
		}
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
