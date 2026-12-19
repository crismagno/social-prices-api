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
import CreateTaxRuleDto from './interfaces/dto/createTaxRule.dto';
import UpdateTaxRuleDto from './interfaces/dto/updateTaxRule.dto';
import { ITaxRuleEntity } from './interfaces/tax-rules.interface';
import { TaxRule } from './interfaces/tax-rules.schema';
import { taxRuleFieldsOf, TTaxRuleFields } from './tax-rule-fields';

@Injectable()
export class TaxRulesService {
	// #region Constructor

	constructor(
		@InjectModel(schemasName.taxRule)
		private readonly _taxRuleModel: Model<TaxRule>,
		private readonly _productsService: ProductsService,
		private readonly _storesService: StoresService,
	) {}

	// #endregion

	// #region Public Methods

	public async findById(
		taxRuleId: string,
		userId: string,
	): Promise<ITaxRuleEntity | null> {
		return this._taxRuleModel.findOne({ _id: taxRuleId, userId });
	}

	public async findByUserTableState(
		userId: string,
		tableState: ITableStateRequest<ITaxRuleEntity>,
	): Promise<ITableStateResponse<ITaxRuleEntity[]>> {
		const filter: FilterQuery<ITaxRuleEntity> = { userId };

		if (tableState.search) {
			const search = new RegExp(this._escapeRegExp(tableState.search), 'i');

			filter.$or = [{ name: search }, { description: search }];
		}

		if (tableState.filters?.valueType?.length) {
			filter.valueType = { $in: tableState.filters.valueType };
		}

		if (tableState.filters?.isActive?.length === 1) {
			filter.isActive = !!tableState.filters.isActive[0];
		}

		const [total, data]: [number, ITaxRuleEntity[]] = await Promise.all([
			this._taxRuleModel.countDocuments(filter),
			this._taxRuleModel.find(
				filter,
				null,
				queryOptions<ITaxRuleEntity>(tableState),
			),
		]);

		return { data, total };
	}

	/** The rules a sale of this user reads; the channel is told to the calculator. */
	public async findActiveByUser(userId: string): Promise<ITaxRuleEntity[]> {
		return this._taxRuleModel.find({ userId, isActive: true });
	}

	/** The rules an order of this user's site reads. */
	public async findActiveForSiteByUser(
		userId: string,
	): Promise<ITaxRuleEntity[]> {
		return this._taxRuleModel.find({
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
		createTaxRuleDto: CreateTaxRuleDto,
	): Promise<ITaxRuleEntity> {
		const fields: TTaxRuleFields = await this._toFieldsOrFail(
			userId,
			createTaxRuleDto,
		);

		const now: Date = new Date();

		return (await this._taxRuleModel.create({
			...fields,
			userId,
			createdAt: now,
			updatedAt: now,
		})) as unknown as ITaxRuleEntity;
	}

	public async update(
		userId: string,
		updateTaxRuleDto: UpdateTaxRuleDto,
	): Promise<ITaxRuleEntity> {
		const fields: TTaxRuleFields = await this._toFieldsOrFail(
			userId,
			updateTaxRuleDto,
		);

		const taxRule: ITaxRuleEntity | null =
			await this._taxRuleModel.findOneAndUpdate(
				{ _id: updateTaxRuleDto.taxRuleId, userId },
				{ $set: { ...fields, updatedAt: new Date() } },
				{ new: true },
			);

		if (!taxRule) {
			throw new NotFoundException('Tax rule not found!');
		}

		return taxRule;
	}

	public async remove(userId: string, taxRuleId: string): Promise<void> {
		const result = await this._taxRuleModel.deleteOne({
			_id: taxRuleId,
			userId,
		});

		if (!result.deletedCount) {
			throw new NotFoundException('Tax rule not found!');
		}
	}

	// #endregion

	// #region Private Methods

	/** The rule as it is stored, or why it cannot be. */
	private async _toFieldsOrFail(
		userId: string,
		dto: CreateTaxRuleDto,
	): Promise<TTaxRuleFields> {
		const fields: TTaxRuleFields = taxRuleFieldsOf(dto);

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
