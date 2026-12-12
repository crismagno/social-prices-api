import { ManagedUpload } from 'aws-sdk/clients/s3';
import FeatureLimitsEnum from '../feature-limits/interfaces/feature-limits.enum';
import { FeatureLimitsService } from '../feature-limits/feature-limits.service';
import { FilterQuery, Model, Types, UpdateQuery } from 'mongoose';

import {
	BadRequestException,
	Injectable,
	Logger,
	NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';

import { schemasName } from '../../infra/database/mongo/schemas';
import { ISoftDelete } from '../../shared/common/soft-delete/soft-delete.interface';
import { queryOptions } from '../../shared/utils/table/table-state';
import {
	ITableStateRequest,
	ITableStateResponse,
} from '../../shared/utils/table/table-state.interface';
import { FilesService } from '../files/files-service';
import FilesEnum from '../files/interfaces/files.enum';
import { NotificationsService } from '../notifications/notifications.service';
import { IUser } from '../users/interfaces/user.interface';
import { UsersService } from '../users/users.service';
import CreateStoreDto from './interfaces/dto/createStore.dto';
import UpdateStoreDto from './interfaces/dto/updateStore.dto';
import { IStore } from './interfaces/store.interface';
import { Store } from './interfaces/store.schema';
import StoresEnum from './interfaces/stores.enum';

@Injectable()
export class StoresService {
	// #region Private Properties

	private readonly _logger: Logger;

	// #endregion

	// #region Constructor

	constructor(
		@InjectModel(schemasName.store) private readonly _storeModel: Model<Store>,
		private readonly _notificationsService: NotificationsService,
		private readonly _usersService: UsersService,
		private readonly _filesService: FilesService,
		private readonly _featureLimitsService: FeatureLimitsService,
	) {
		this._logger = new Logger(StoresService.name);
	}

	// #endregion

	// #region Public Methods

	public async findById(storeId: string): Promise<IStore | null> {
		return this._storeModel.findById(storeId);
	}

	public async findByIds(storeIds: string[]): Promise<IStore[]> {
		return this._storeModel.find({ _id: { $in: storeIds } });
	}

	public async findByIdOrFail(storeId: string): Promise<IStore> {
		const store: IStore | null = await this.findById(storeId);

		if (!store) {
			throw new NotFoundException('Store not found!');
		}

		return store;
	}

	public async findByUserId(userId: string): Promise<IStore[]> {
		const stores: IStore[] = await this._storeModel.find({ userId });

		return stores;
	}

	public async findStoreIdsByUserId(userId: string): Promise<string[]> {
		const stores: IStore[] = await this._storeModel.find(
			{ userId },
			{ _id: 1 },
		);

		const storesIds: string[] = stores.map((store: IStore) => store._id);

		return storesIds.map((storeId) => storeId.toString());
	}

	public async findStoresByUserId(userId: string): Promise<IStore[]> {
		return this._storeModel.find({ userId });
	}

	public async findByUserTableState(
		userId: string,
		tableState: ITableStateRequest<IStore>,
	): Promise<ITableStateResponse<IStore[]>> {
		const filter: FilterQuery<IStore> = {
			userId,
		};

		if (tableState.search) {
			const search = new RegExp(tableState.search, 'ig');

			filter.$or = [
				{
					name: search,
				},
				{
					email: search,
				},
			];
		}

		if (tableState?.filters?.status) {
			filter.status = { $in: tableState.filters.status as StoresEnum.Status };
		}

		if (tableState?.filters?.categoriesIds) {
			filter.categoriesIds = { $in: tableState.filters.categoriesIds };
		}

		if (tableState?.filters?.tagsIds) {
			filter.tagsIds = { $in: tableState.filters.tagsIds };
		}

		const response: ITableStateResponse<IStore[]> = {
			data: [],
			total: 0,
		};

		response.total = await this._storeModel.countDocuments(filter);
		response.data = await this._storeModel.find(
			filter,
			null,
			queryOptions<IStore>(tableState),
		);

		return response;
	}

	public async findOneByEmail(email: string): Promise<IStore | undefined> {
		return this._storeModel.findOne({ email });
	}

	public async findOneByName(name: string): Promise<IStore | undefined> {
		return this._storeModel.findOne({ name });
	}

	public async findOneByNameOrEmail(
		name: string,
		email: string,
	): Promise<IStore | undefined> {
		return this._storeModel.findOne({
			$or: [{ name }, { email }],
		});
	}

	public async validateCreate(name: string, email: string): Promise<void> {
		const storeByNameOrEmail: IStore | undefined =
			await this.findOneByNameOrEmail(name, email);

		if (!storeByNameOrEmail) {
			return;
		}

		if (storeByNameOrEmail?.name === name) {
			throw new BadRequestException('Invalid name, please try a new name.');
		}

		if (storeByNameOrEmail?.email === email) {
			throw new BadRequestException('Invalid email, please try a new email.');
		}
	}

	public async create(
		file: Express.Multer.File,
		createStoreDto: CreateStoreDto,
		userId: string,
	): Promise<IStore> {
		await this._featureLimitsService.assertCanCreate(
			userId,
			FeatureLimitsEnum.Feature.STORES,
		);

		await this.validateCreate(createStoreDto.name, createStoreDto.email);

		const user: IUser = await this._usersService.findOneByIdOrFail(userId);

		let logo: string | null = null;

		if (file) {
			const responseFile: ManagedUpload.SendData =
				await this._filesService.uploadFile(file, FilesEnum.Folder.STORES);

			logo = responseFile.Key;
		}

		if (typeof createStoreDto.addresses === 'string') {
			createStoreDto.addresses = JSON.parse(createStoreDto.addresses);
		}

		if (typeof createStoreDto.phoneNumbers === 'string') {
			createStoreDto.phoneNumbers = JSON.parse(createStoreDto.phoneNumbers);
		}

		if (typeof createStoreDto.categoriesIds === 'string') {
			createStoreDto.categoriesIds = JSON.parse(createStoreDto.categoriesIds);
		}

		if (typeof createStoreDto.tagsIds === 'string') {
			createStoreDto.tagsIds = JSON.parse(createStoreDto.tagsIds);
		}

		const now: Date = new Date();

		const store = new this._storeModel({
			logo,
			status: createStoreDto.status,
			userId,
			addresses: createStoreDto.addresses,
			phoneNumbers: createStoreDto.phoneNumbers,
			name: createStoreDto.name,
			email: createStoreDto.email,
			description: createStoreDto.description,
			startedAt: createStoreDto.startedAt,
			about: createStoreDto.about,
			categoriesIds: createStoreDto.categoriesIds,
			tagsIds: createStoreDto.tagsIds,
			createdAt: now,
			updatedAt: now,
			cnpj: createStoreDto.cnpj,
			type: this._parseType(createStoreDto.type),
			isVisibleInSearch:
				this._parseBoolean(createStoreDto.isVisibleInSearch) ?? true,
		});

		const newStore: IStore = await store.save();

		await this._notificationsService.createdStore(user, newStore);

		return newStore;
	}

	public async update(
		file: Express.Multer.File,
		updateStoreDto: UpdateStoreDto,
	): Promise<IStore> {
		const store: IStore = await this.findByIdOrFail(updateStoreDto.storeId);

		if (store?.email !== updateStoreDto.email) {
			const storeByEmail: IStore | undefined = await this.findOneByEmail(
				updateStoreDto.email,
			);

			if (storeByEmail?.email === updateStoreDto.email) {
				throw new BadRequestException('Invalid email, please try a new email.');
			}
		}

		if (store?.name !== updateStoreDto.name) {
			const storeByName: IStore | undefined = await this.findOneByName(
				updateStoreDto.name,
			);

			if (storeByName?.name === updateStoreDto.name) {
				throw new BadRequestException('Invalid name, please try a new name.');
			}
		}

		if (typeof updateStoreDto.addresses === 'string') {
			updateStoreDto.addresses = JSON.parse(updateStoreDto.addresses);
		}

		if (typeof updateStoreDto.phoneNumbers === 'string') {
			updateStoreDto.phoneNumbers = JSON.parse(updateStoreDto.phoneNumbers);
		}

		if (typeof updateStoreDto.categoriesIds === 'string') {
			updateStoreDto.categoriesIds = JSON.parse(updateStoreDto.categoriesIds);
		}

		if (typeof updateStoreDto.tagsIds === 'string') {
			updateStoreDto.tagsIds = JSON.parse(updateStoreDto.tagsIds);
		}

		const user: IUser = await this._usersService.findOneByIdOrFail(
			store.userId.toString(),
		);

		const now: Date = new Date();

		const $set: UpdateQuery<IStore> = {
			addresses: updateStoreDto.addresses,
			phoneNumbers: updateStoreDto.phoneNumbers,
			name: updateStoreDto.name,
			email: updateStoreDto.email,
			description: updateStoreDto.description,
			startedAt: updateStoreDto.startedAt,
			about: updateStoreDto.about,
			status: updateStoreDto.status,
			categoriesIds: updateStoreDto.categoriesIds,
			tagsIds: updateStoreDto.tagsIds,
			updatedAt: now,
			cnpj: updateStoreDto.cnpj,
			type: this._parseType(updateStoreDto.type),
		};

		const isVisibleInSearch: boolean | undefined = this._parseBoolean(
			updateStoreDto.isVisibleInSearch,
		);

		if (isVisibleInSearch !== undefined) {
			$set.isVisibleInSearch = isVisibleInSearch;
		}

		let responseFile: ManagedUpload.SendData | null = null;

		if (file) {
			responseFile = await this._filesService.uploadFile(
				file,
				FilesEnum.Folder.STORES,
			);
			$set.logo = responseFile.Key;

			await this._filesService.deleteFile(store.logo);
		}

		const updatedStore: IStore = await this._storeModel.findOneAndUpdate(
			new Types.ObjectId(updateStoreDto.storeId),
			{
				$set,
			},
			{
				new: true,
			},
		);

		await this._notificationsService.updatedStore(user, updatedStore);

		return updatedStore;
	}

	public async deactivateByUserId(
		userId: string,
		softDelete: ISoftDelete,
	): Promise<void> {
		await this._storeModel.updateMany(
			{ userId: new Types.ObjectId(userId) },
			{
				$set: {
					status: StoresEnum.Status.INACTIVE,
					softDelete,
				},
			},
		);
	}

	// #endregion

	// #region Private Methods

	/** A boolean as it comes from a multipart form; undefined when it was not sent. */
	private _parseBoolean(value: unknown): boolean | undefined {
		if (value === true || value === 'true') {
			return true;
		}

		if (value === false || value === 'false') {
			return false;
		}

		return undefined;
	}

	/**
	 * The type of the store, or null when none was chosen: a multipart form
	 * sends an empty one as the text "null".
	 */
	private _parseType(value: unknown): StoresEnum.Type | null {
		return Object.values(StoresEnum.Type).includes(value as StoresEnum.Type)
			? (value as StoresEnum.Type)
			: null;
	}

	// #endregion
}
