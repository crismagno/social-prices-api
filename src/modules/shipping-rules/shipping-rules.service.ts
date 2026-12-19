import { FilterQuery, Model } from 'mongoose';

import {
	BadRequestException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';

import { schemasName } from '../../infra/database/mongo/schemas';
import ChargeRulesEnum from '../../shared/common/charge-rules/charge-rules.enum';
import { queryOptions } from '../../shared/utils/table/table-state';
import {
	ITableStateRequest,
	ITableStateResponse,
} from '../../shared/utils/table/table-state.interface';
import { IProduct } from '../products/interfaces/product.interface';
import { ProductsService } from '../products/products.service';
import { IStore } from '../stores/interfaces/store.interface';
import { StoresService } from '../stores/stores.service';
import CreateShippingRuleDto from './interfaces/dto/createShippingRule.dto';
import UpdateShippingRuleDto from './interfaces/dto/updateShippingRule.dto';
import { IShippingRuleEntity } from './interfaces/shipping-rules.interface';
import { ShippingRule } from './interfaces/shipping-rules.schema';
import {
	shippingRuleFieldsOf,
	TShippingRuleFields,
} from './shipping-rule-fields';

@Injectable()
export class ShippingRulesService {
	// #region Constructor

	constructor(
		@InjectModel(schemasName.shippingRule)
		private readonly _shippingRuleModel: Model<ShippingRule>,
		private readonly _productsService: ProductsService,
		private readonly _storesService: StoresService,
	) {}

	// #endregion

	// #region Public Methods

	public async findById(
		shippingRuleId: string,
		userId: string,
	): Promise<IShippingRuleEntity | null> {
		return this._shippingRuleModel.findOne({ _id: shippingRuleId, userId });
	}

	public async findByUserTableState(
		userId: string,
		tableState: ITableStateRequest<IShippingRuleEntity>,
	): Promise<ITableStateResponse<IShippingRuleEntity[]>> {
		const filter: FilterQuery<IShippingRuleEntity> = { userId };

		if (tableState.search) {
			const search = new RegExp(this._escapeRegExp(tableState.search), 'i');

			filter.$or = [
				{ name: search },
				{ description: search },
				{ 'region.cities': search },
				{ 'region.street': search },
			];
		}

		if (tableState.filters?.valueType?.length) {
			filter.valueType = { $in: tableState.filters.valueType };
		}

		if (tableState.filters?.isActive?.length === 1) {
			filter.isActive = !!tableState.filters.isActive[0];
		}

		const [total, data]: [number, IShippingRuleEntity[]] = await Promise.all([
			this._shippingRuleModel.countDocuments(filter),
			this._shippingRuleModel.find(
				filter,
				null,
				queryOptions<IShippingRuleEntity>(tableState),
			),
		]);

		return { data, total };
	}

	/** The rules a sale of this user reads; the channel is told to the calculator. */
	public async findActiveByUser(
		userId: string,
	): Promise<IShippingRuleEntity[]> {
		return this._shippingRuleModel.find({ userId, isActive: true });
	}

	/** The rules an order of this user's site reads. */
	public async findActiveForSiteByUser(
		userId: string,
	): Promise<IShippingRuleEntity[]> {
		return this._shippingRuleModel.find({
			userId,
			isActive: true,
			$or: [
				{ channels: { $size: 0 } },
				{ channels: ChargeRulesEnum.Channel.SITE },
			],
		});
	}

	public async create(
		userId: string,
		createShippingRuleDto: CreateShippingRuleDto,
	): Promise<IShippingRuleEntity> {
		const fields: TShippingRuleFields = await this._toFieldsOrFail(
			userId,
			createShippingRuleDto,
		);

		const now: Date = new Date();

		return (await this._shippingRuleModel.create({
			...fields,
			userId,
			createdAt: now,
			updatedAt: now,
		})) as unknown as IShippingRuleEntity;
	}

	public async update(
		userId: string,
		updateShippingRuleDto: UpdateShippingRuleDto,
	): Promise<IShippingRuleEntity> {
		const fields: TShippingRuleFields = await this._toFieldsOrFail(
			userId,
			updateShippingRuleDto,
		);

		const shippingRule: IShippingRuleEntity | null =
			await this._shippingRuleModel.findOneAndUpdate(
				{ _id: updateShippingRuleDto.shippingRuleId, userId },
				{ $set: { ...fields, updatedAt: new Date() } },
				{ new: true },
			);

		if (!shippingRule) {
			throw new NotFoundException('Shipping rule not found!');
		}

		return shippingRule;
	}

	public async remove(userId: string, shippingRuleId: string): Promise<void> {
		const result = await this._shippingRuleModel.deleteOne({
			_id: shippingRuleId,
			userId,
		});

		if (!result.deletedCount) {
			throw new NotFoundException('Shipping rule not found!');
		}
	}

	// #endregion

	// #region Private Methods

	/** The rule as it is stored, or why it cannot be. */
	private async _toFieldsOrFail(
		userId: string,
		dto: CreateShippingRuleDto,
	): Promise<TShippingRuleFields> {
		const fields: TShippingRuleFields = shippingRuleFieldsOf(dto);

		if (fields.productIds.length) {
			const products: IProduct[] = await this._productsService.findByIds(
				fields.productIds,
			);

			this._assertAllOfUser(
				userId,
				fields.productIds,
				products,
				'Some products were not found.',
			);
		}

		if (fields.storeIds.length) {
			const stores: IStore[] = await this._storesService.findByIds(
				fields.storeIds,
			);

			this._assertAllOfUser(
				userId,
				fields.storeIds,
				stores,
				'Some stores were not found.',
			);
		}

		return fields;
	}

	private _assertAllOfUser(
		userId: string,
		ids: string[],
		found: { _id: unknown; userId: unknown }[],
		message: string,
	): void {
		const ownedIds: Set<string> = new Set(
			found
				.filter((item) => String(item.userId) === userId)
				.map((item) => String(item._id)),
		);

		if (ids.some((id: string) => !ownedIds.has(id))) {
			throw new BadRequestException(message);
		}
	}

	private _escapeRegExp(text: string): string {
		return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	}

	// #endregion
}
