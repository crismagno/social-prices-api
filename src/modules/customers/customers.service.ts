import { ManagedUpload } from 'aws-sdk/clients/s3';
import FeatureLimitsEnum from '../feature-limits/interfaces/feature-limits.enum';
import { FeatureLimitsService } from '../feature-limits/feature-limits.service';
import { randomUUID } from 'crypto';
import * as ExcelJS from 'exceljs';
import { escapeRegExp, find, includes, some } from 'lodash';
import mongoose, {
	AnyKeys,
	AnyObject,
	FilterQuery,
	Model,
	QueryOptions,
	Types,
	UpdateQuery,
} from 'mongoose';

import {
	BadRequestException,
	ConflictException,
	Injectable,
	InternalServerErrorException,
	Logger,
	NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';

import { schemasName } from '../../infra/database/mongo/schemas';
import AddressEnum from '../../shared/common/address/address.enum';
import { IAddress } from '../../shared/common/address/address.interface';
import { CreateAddressDto } from '../../shared/common/address/CreateAddress.dto';
import PersonEnum from '../../shared/common/person/person.enum';
import PhoneNumberEnum from '../../shared/common/phone/phone-number.enum';
import { IPhoneNumber } from '../../shared/common/phone/phone-number.interface';
import { parseToDate } from '../../shared/utils/dates/dates.utils';
import {
	createUsernameByName,
	isValidEmail,
	removeSpaces,
} from '../../shared/utils/global/global';
import { countries } from '../../shared/utils/mock-data/countries';
import {
	ICountryMockData,
	IStateMockData,
} from '../../shared/utils/mock-data/interfaces';
import { states } from '../../shared/utils/mock-data/states';
import {
	arrayObjectIdToString,
	arrayStringToObjectId,
	createAddressName,
	createPhoneNumberName,
} from '../../shared/utils/strings/strings';
import {
	queryOptions,
	queryOptionsBySort,
} from '../../shared/utils/table/table-state';
import {
	ITableStateRequest,
	ITableStateResponse,
} from '../../shared/utils/table/table-state.interface';
import { FilesUploadsService } from '../files-uploads/files-uploads.service';
import { IFileUpload } from '../files-uploads/interfaces/file-upload.interface';
import FilesUploadsEnum from '../files-uploads/interfaces/files-uploads.enum';
import {
	IFileUploadTemplateError,
	IFileUploadTemplateErrorRow,
} from '../files-uploads/interfaces/files-uploads.type';
import { FilesService } from '../files/files-service';
import FilesEnum from '../files/interfaces/files.enum';
import { NotificationsService } from '../notifications/notifications.service';
import { SocketsGateway } from '../sockets/sockets.gateway';
import TagsEnum from '../tags/interfaces/tags.enum';
import { ITag } from '../tags/interfaces/tags.interface';
import { IStore } from '../stores/interfaces/store.interface';
import { StoresService } from '../stores/stores.service';
import { TagsService } from '../tags/tags.service';
import { IUser } from '../users/interfaces/user.interface';
import { UsersService } from '../users/users.service';
import { CustomersValidationService } from './customers-validation.service';
import { ICustomer } from './interfaces/customer.interface';
import { Customer } from './interfaces/customer.schema';
import {
	ICustomerFileUploadTemplateRow,
	ICustomerStoreLink,
	IFiltersDownloadCustomers,
	IFindByOwnerUserIdAndPropertiesParams,
	IUpdateCustomersStoreResponse,
} from './interfaces/customers.type';
import CreateCustomerDto from './interfaces/dto/createCustomer.dto';
import UpdateCustomerDto from './interfaces/dto/updateCustomer.dto';
import UpdateCustomersStoreDto from './interfaces/dto/updateCustomersStore.dto';

@Injectable()
export class CustomersService {
	// #region Private Properties

	private readonly _logger: Logger;

	// #endregion

	// #region Constructor

	constructor(
		@InjectModel(schemasName.customer)
		private readonly _customerModel: Model<Customer>,
		private readonly _usersService: UsersService,
		private readonly _filesService: FilesService,
		private readonly _notificationsService: NotificationsService,
		private readonly _customersValidationService: CustomersValidationService,
		private readonly _tagsService: TagsService,
		private readonly _socketsGateway: SocketsGateway,
		private readonly _filesUploadsService: FilesUploadsService,
		private readonly _featureLimitsService: FeatureLimitsService,
		private readonly _storesService: StoresService,
	) {
		this._logger = new Logger(CustomersService.name);
	}

	// #endregion

	// #region Public Methods

	public async findById(customerId: string): Promise<ICustomer | null> {
		return this._customerModel.findById(customerId);
	}

	/**
	 * The customer plus whether its linked account still exists: a user removed
	 * from the database leaves a stale userId behind.
	 */
	public async findByIdWithAccount(
		customerId: string,
	): Promise<ICustomer | null> {
		const customer: ICustomer | null = await this.findById(customerId);

		if (!customer) {
			return null;
		}

		return {
			...this._plain(customer),
			hasAccount: await this._hasAccount(customer),
		} as ICustomer;
	}

	public async countByOwnerUserId(ownerUserId: string): Promise<number> {
		return this._customerModel.countDocuments({ ownerUserId });
	}

	public async findByMainPropertiesAndOwnerUserId(
		name: string,
		email: string,
		birthDate: Date,
		ownerUserId: string,
	): Promise<ICustomer | null> {
		return this._customerModel.findOne({ name, ownerUserId, email, birthDate });
	}

	public async findByIdOrFail(customerId: string): Promise<ICustomer> {
		const customer: ICustomer | null = await this.findById(customerId);

		if (!customer) {
			throw new NotFoundException('Customer not found!');
		}

		return customer;
	}

	public async findByOwnerUserId(ownerUserId: string): Promise<ICustomer[]> {
		const customers: ICustomer[] = await this._customerModel.find({
			ownerUserId,
		});

		return customers;
	}

	public async findByIds(customerIds: string[]): Promise<ICustomer[]> {
		const customers: ICustomer[] = await this._customerModel.find({
			_id: { $in: customerIds },
		});

		return customers;
	}

	public async findByOwnerUserIdAndUserId(
		ownerUserId: string,
		userId: string,
	): Promise<ICustomer> {
		const customer: ICustomer = await this._customerModel.findOne({
			ownerUserId,
			userId,
		});

		return customer;
	}

	public async findByOwnerUserIdAndProperties({
		email,
		name,
		ownerUserId,
	}: IFindByOwnerUserIdAndPropertiesParams): Promise<ICustomer> {
		const customer: ICustomer = await this._customerModel.findOne({
			ownerUserId,
			email,
			name,
		});

		return customer;
	}

	/** The owner's customer with this email, whatever the case it was typed in. */
	public async findByOwnerUserIdAndEmail(
		ownerUserId: string,
		email: string,
	): Promise<ICustomer | null> {
		const trimmed: string = String(email ?? '').trim();

		if (!trimmed) {
			return null;
		}

		return this._customerModel.findOne({
			ownerUserId,
			email: new RegExp(`^${escapeRegExp(trimmed)}$`, 'i'),
		});
	}

	public async findByOwnerUserIdAndUniqName(
		ownerUserId: string,
		uniqName: string,
	): Promise<ICustomer | undefined> {
		return this._customerModel.findOne({
			ownerUserId,
			uniqName,
		});
	}

	public async validateUniqName(
		ownerUserId: string,
		uniqName?: string,
		customerId?: string,
	): Promise<void> {
		const sanitizedUniqName: string = removeSpaces(uniqName);

		if (!sanitizedUniqName) {
			return;
		}

		const customer: ICustomer = await this._customerModel.findOne({
			ownerUserId,
			uniqName: sanitizedUniqName,
		});

		if (customer && customer?._id.toString() !== customerId) {
			throw new InternalServerErrorException('Uniq Name already exist!');
		}
	}

	public async findByOwnerUserTableState(
		ownerUserId: string,
		tableState: ITableStateRequest<ICustomer>,
		storeId?: string,
	): Promise<ITableStateResponse<ICustomer[]>> {
		const filter: FilterQuery<ICustomer> = {
			ownerUserId,
		};

		if (storeId) {
			filter.storesIds = storeId;
		}

		if (tableState.search) {
			const search = new RegExp(tableState.search, 'ig');

			filter.$or = [
				{
					name: search,
				},
				{
					email: search,
				},
				{
					uniqName: search,
				},
				{
					idNumber: search,
				},
				{
					cpf: search,
				},
				{
					cnpj: search,
				},
			];
		}

		if (tableState?.filters?.gender) {
			filter.gender = { $in: tableState.filters.gender as PersonEnum.Gender[] };
		}

		if (tableState?.filters?.tagsIds?.length) {
			filter.tagsIds = { $in: tableState.filters.tagsIds };
		}

		for (const field of ['name', 'uniqName', 'email'] as const) {
			const text: string | undefined =
				tableState?.filters?.[field]?.[0]?.trim();

			if (text) {
				filter[field] = new RegExp(escapeRegExp(text), 'i');
			}
		}

		const response: ITableStateResponse<ICustomer[]> = {
			data: [],
			total: 0,
		};

		response.total = await this._customerModel.countDocuments(filter);
		response.data = await this._customerModel.find(
			filter,
			null,
			queryOptions<ICustomer>(tableState),
		);

		return response;
	}

	/** The customers of one of the owner's stores, with the usual search, sort and pages. */
	public async findByStoreTableState(
		ownerUserId: string,
		storeId: string,
		tableState: ITableStateRequest<ICustomer>,
	): Promise<ITableStateResponse<ICustomer[]>> {
		const store = await this._storesService.findByIdOrFail(storeId);

		if (String(store.userId) !== ownerUserId) {
			throw new NotFoundException('Store not found!');
		}

		return await this.findByOwnerUserTableState(
			ownerUserId,
			tableState ?? ({} as ITableStateRequest<ICustomer>),
			storeId,
		);
	}

	/**
	 * Adds one of the owner's stores to, or takes it away from, many of their
	 * customers at once.
	 */
	public async updateCustomersStore(
		updateCustomersStoreDto: UpdateCustomersStoreDto,
		ownerUserId: string,
	): Promise<IUpdateCustomersStoreResponse> {
		const { storeId, customerIds, isAssociated } = updateCustomersStoreDto;

		const store = await this._storesService.findByIdOrFail(storeId);

		if (String(store.userId) !== ownerUserId) {
			throw new NotFoundException('Store not found!');
		}

		const ownerCustomersFilter = { _id: { $in: customerIds }, ownerUserId };

		const result = isAssociated
			? await this._customerModel.updateMany(
					{ ...ownerCustomersFilter, storesIds: { $ne: storeId } },
					{ $addToSet: { storesIds: storeId } },
			  )
			: await this._customerModel.updateMany(
					{ ...ownerCustomersFilter, storesIds: storeId },
					{ $pull: { storesIds: storeId } },
			  );

		return { updatedCount: result.modifiedCount };
	}

	/**
	 * Adds stores to customers, never removing any. One write per customer, so a
	 * whole upload of sales costs one round trip.
	 */
	public async addStoresToCustomers(
		links: ICustomerStoreLink[],
	): Promise<void> {
		const storesByCustomer: Map<string, Set<string>> = new Map();

		for (const { customerId, storeId } of links) {
			if (!storesByCustomer.has(customerId)) {
				storesByCustomer.set(customerId, new Set());
			}

			storesByCustomer.get(customerId).add(storeId);
		}

		if (!storesByCustomer.size) {
			return;
		}

		await this._customerModel.bulkWrite(
			[...storesByCustomer].map(([customerId, storeIds]) => ({
				updateOne: {
					filter: { _id: new Types.ObjectId(customerId) },
					update: {
						$addToSet: {
							storesIds: {
								$each: [...storeIds].map((id) => new Types.ObjectId(id)),
							},
						},
					},
				},
			})) as any,
		);
	}

	/** A new customer account takes over the store customers carrying its email. */
	public async linkUserByEmail(userId: string, email: string): Promise<void> {
		await this._customerModel.updateMany(
			{
				email: new RegExp(`^${escapeRegExp(email)}$`, 'i'),
				userId: null,
			},
			{ $set: { userId } },
		);
	}

	/** Emails one of the owner's customers a link to create a customer account. */
	public async invite(
		ownerUserId: string,
		customerId: string,
	): Promise<ICustomer> {
		const customer: ICustomer = await this.findByIdOrFail(customerId);

		if (String(customer.ownerUserId) !== ownerUserId) {
			throw new NotFoundException('Customer not found!');
		}

		if (!customer.email) {
			throw new BadRequestException('Customer has no email.');
		}

		const hasAccount: boolean = await this._hasAccount(customer);

		if (customer.userId && !hasAccount) {
			// The linked account no longer exists: drop the stale link.
			await this._customerModel.findByIdAndUpdate(customer._id, {
				$set: { userId: null },
			});
		}

		if (
			hasAccount ||
			(await this._usersService.findOneByEmail(customer.email))
		) {
			throw new ConflictException({
				code: 'CUSTOMER_ALREADY_HAS_ACCOUNT',
				message: 'This email already has an account.',
			});
		}

		const owner: IUser =
			await this._usersService.findOneByIdOrFail(ownerUserId);

		await this._notificationsService.sendCustomerInvite({
			toEmail: customer.email,
			customerName: customer.name,
			storeOwnerName: owner.name,
		});

		const invitedAt: Date = new Date();

		await this._customerModel.findByIdAndUpdate(customer._id, {
			$set: { invitedAt },
		});

		return {
			...this._plain(customer),
			userId: null,
			hasAccount: false,
			invitedAt,
		} as ICustomer;
	}

	public async create(
		file: Express.Multer.File | null,
		createCustomerDto: CreateCustomerDto,
		ownerUserId: string,
	): Promise<ICustomer> {
		await this._featureLimitsService.assertCanCreate(
			ownerUserId,
			FeatureLimitsEnum.Feature.CUSTOMERS,
		);

		const user: IUser = await this._usersService.findOneByIdOrFail(ownerUserId);

		await this.validateUniqName(ownerUserId, createCustomerDto.uniqName);

		const storesIds: string[] =
			(await this._validateStoresOfOwner(
				ownerUserId,
				createCustomerDto.storesIds,
			)) ?? [];

		let responseFile: ManagedUpload.SendData | null = null;

		if (file) {
			responseFile = await this._filesService.uploadFile(
				file,
				FilesEnum.Folder.CUSTOMERS,
			);
		}

		if (typeof createCustomerDto.addresses === 'string') {
			createCustomerDto.addresses = JSON.parse(createCustomerDto.addresses);
		}

		if (typeof createCustomerDto.phoneNumbers === 'string') {
			createCustomerDto.phoneNumbers = JSON.parse(
				createCustomerDto.phoneNumbers,
			);
		}

		if (typeof createCustomerDto.tagsIds === 'string') {
			createCustomerDto.tagsIds = JSON.parse(createCustomerDto.tagsIds);
		}

		const now: Date = new Date();

		const customer = new this._customerModel({
			avatar: responseFile?.Key ?? null,
			name: createCustomerDto.name,
			email: createCustomerDto.email,
			birthDate: createCustomerDto.birthDate,
			addresses: createCustomerDto.addresses,
			gender: createCustomerDto.gender,
			about: createCustomerDto.about,
			idNumber: createCustomerDto.idNumber || null,
			cpf: createCustomerDto.cpf || null,
			cnpj: createCustomerDto.cnpj || null,
			phoneNumbers: createCustomerDto.phoneNumbers,
			tagsIds: createCustomerDto.tagsIds,
			storesIds,
			ownerUserId,
			createdAt: now,
			updatedAt: now,
			userId: createCustomerDto.userId,
			uniqName: createCustomerDto.uniqName
				? removeSpaces(createCustomerDto.uniqName)
				: createUsernameByName(createCustomerDto.name),
			uploadFilename: null,
		});

		const newCustomer: ICustomer = await customer.save();

		await this._notificationsService.createdCustomer(user, newCustomer);

		return newCustomer;
	}

	public async update(
		file: Express.Multer.File,
		updateCustomerDto: UpdateCustomerDto,
		userId: string,
	): Promise<ICustomer> {
		const user: IUser = await this._usersService.findOneByIdOrFail(userId);

		await this.validateUniqName(
			userId,
			updateCustomerDto.uniqName,
			updateCustomerDto.customerId,
		);

		const customer: ICustomer = await this.findByIdOrFail(
			updateCustomerDto.customerId,
		);

		// Before any upload, so a refused store leaves nothing behind.
		const storesIds: string[] | undefined = await this._validateStoresOfOwner(
			userId,
			updateCustomerDto.storesIds,
		);

		if (typeof updateCustomerDto.addresses === 'string') {
			updateCustomerDto.addresses = JSON.parse(updateCustomerDto.addresses);
		}

		if (typeof updateCustomerDto.phoneNumbers === 'string') {
			updateCustomerDto.phoneNumbers = JSON.parse(
				updateCustomerDto.phoneNumbers,
			);
		}

		if (typeof updateCustomerDto.tagsIds === 'string') {
			updateCustomerDto.tagsIds = JSON.parse(updateCustomerDto.tagsIds);
		}

		const now: Date = new Date();

		const $set: AnyKeys<Customer> & AnyObject = {
			name: updateCustomerDto.name,
			email: updateCustomerDto.email,
			birthDate: updateCustomerDto.birthDate,
			addresses: updateCustomerDto.addresses,
			gender: updateCustomerDto.gender,
			about: updateCustomerDto.about,
			idNumber: updateCustomerDto.idNumber || null,
			cpf: updateCustomerDto.cpf || null,
			cnpj: updateCustomerDto.cnpj || null,
			phoneNumbers: updateCustomerDto.phoneNumbers,
			tagsIds: updateCustomerDto.tagsIds,
			...(storesIds ? { storesIds } : {}),
			updatedAt: now,
			uniqName: updateCustomerDto.uniqName
				? removeSpaces(updateCustomerDto.uniqName)
				: createUsernameByName(updateCustomerDto.name),
		};

		let responseFile: ManagedUpload.SendData | null = null;

		if (file) {
			responseFile = await this._filesService.uploadFile(
				file,
				FilesEnum.Folder.CUSTOMERS,
			);

			$set.avatar = responseFile.Key;

			if (customer.avatar) {
				await this._filesService.deleteFile(customer.avatar);
			}
		}

		const customerUpdated: ICustomer =
			await this._customerModel.findByIdAndUpdate(customer._id, { $set });

		await this._notificationsService.updatedCustomer(user, customerUpdated);

		return customerUpdated;
	}

	public async uploadCustomers(
		files: Express.Multer.File[],
		userId: string,
		employeeId: string,
	): Promise<void> {
		const hasUploadCustomersProcessing: boolean =
			await this._filesUploadsService.hasUploadCustomersProcessingByUserId(
				userId,
			);

		if (hasUploadCustomersProcessing) {
			throw new InternalServerErrorException(
				'In the moment you have upload customers files processing. please wait finish to try upload new files.',
			);
		}

		const tags: ITag[] = await this._tagsService.findByType(
			userId,
			TagsEnum.Type.CUSTOMER,
		);

		const now: Date = new Date();

		this._filesService
			.getUploadFilesUrl(files, FilesEnum.Folder.CUSTOMERS)
			.then(async (filenames: string[]) => {
				const filesUploads: IFileUpload[] =
					await this._filesUploadsService.createMulti({
						employeeId,
						filenames,
						type: FilesUploadsEnum.Type.UPLOAD_CUSTOMERS,
						userId,
					});

				const fileUploadTemplateErrors: IFileUploadTemplateError<ICustomerFileUploadTemplateRow>[] =
					[];

				for await (const [
					index,
					{ filename, _id: fileUploadId },
				] of filesUploads.entries()) {
					await this._filesUploadsService.findByIdAndUpdate(fileUploadId, {
						$set: {
							status: FilesUploadsEnum.Status.PROCESSING,
							updatedAt: new Date(),
						},
					});

					const fileUploadTemplateError: IFileUploadTemplateError<ICustomerFileUploadTemplateRow> =
						{
							filename,
							fileNumber: index + 1,
							rowsError: [],
							processError: undefined,
							fileColumns: {
								rowNumber: 'Row Number',
								name: 'Name',
								email: 'Email',
								birthDate: 'Birth Date',
								gender: 'Gender',
								tags: 'Tags',
								about: 'About',
								country: 'Country',
								state: 'State',
								city: 'City',
								zipCode: 'Zip Code',
								address1: 'Address1',
								address2: 'Address2',
								district: 'District',
								addressDescription: 'Address Description',
								addressTypes: 'Address Types',
								phoneType: 'Phone Type',
								phoneNumber: 'Phone Number',
								phoneMessengers: 'Phone Messengers',
								idNumber: 'ID Number',
								cpf: 'CPF',
								cnpj: 'CNPJ',
								other: 'Other',
							},
						};

					try {
						const customerFileUploadTemplateRows: ICustomerFileUploadTemplateRow[] =
							await this._getCustomerFileUploadTemplateRowsByFilename(filename);

						await this._filesUploadsService.findByIdAndUpdate(fileUploadId, {
							$set: {
								updatedAt: new Date(),
								totalToProcess: customerFileUploadTemplateRows.length,
							},
						});

						await this._featureLimitsService.assertCanCreate(
							userId,
							FeatureLimitsEnum.Feature.CUSTOMERS,
							customerFileUploadTemplateRows.length,
						);

						fileUploadTemplateError.rowsError =
							await this._processCustomerFileUploadTemplateRows(
								customerFileUploadTemplateRows,
								userId,
								tags,
								now,
								filename,
							);

						await this._filesUploadsService.findByIdAndUpdate(fileUploadId, {
							$set: {
								updatedAt: new Date(),
								totalError: fileUploadTemplateError.rowsError.length,
								totalSuccess:
									customerFileUploadTemplateRows.length -
									fileUploadTemplateError.rowsError.length,
								totalProcessed: customerFileUploadTemplateRows.length,
							},
						});
					} catch (error: any) {
						fileUploadTemplateError.processError = error?.message;
						this._logger.error(error);
					} finally {
						await this._filesService.deleteFile(filename);
					}

					const fileUploadSet: Partial<IFileUpload> = {
						updatedAt: new Date(),
						status: FilesUploadsEnum.Status.COMPLETED,
					};

					if (
						fileUploadTemplateError.rowsError.length > 0 ||
						fileUploadTemplateError.processError
					) {
						fileUploadTemplateErrors.push(fileUploadTemplateError);
						fileUploadSet.errors = fileUploadTemplateError;
						fileUploadSet.status = FilesUploadsEnum.Status.ERROR;
					}

					await this._filesUploadsService.findByIdAndUpdate(fileUploadId, {
						$set: fileUploadSet,
					});

					this._socketsGateway.handleResponseUploadCustomersFileToUser(userId);
				}

				this._socketsGateway.handleUploadCustomersResponseToEmployee(
					fileUploadTemplateErrors,
					employeeId,
				);
			})
			.catch((error: any) => {
				this._logger.error(error);
				throw new Error('Error when attempt process customers upload.');
			});
	}

	public async downloadCustomers(
		ownerUserId: string,
		filters: IFiltersDownloadCustomers,
	): Promise<Buffer> {
		const filter: FilterQuery<ICustomer> = {
			ownerUserId,
		};

		if (filters.search) {
			const search = new RegExp(filters.search, 'ig');

			filter.$or = [
				{
					name: search,
				},
				{
					email: search,
				},
				{
					uniqName: search,
				},
				{
					idNumber: search,
				},
				{
					cpf: search,
				},
				{
					cnpj: search,
				},
			];
		}

		if (filters.storeIds?.length) {
			filter.storesIds = { $in: arrayStringToObjectId(filters.storeIds) };
		}

		if (filters.gender) {
			filter.gender = { $in: filters.gender };
		}

		if (filters.tagsIds?.length) {
			filter.tagsIds = { $in: filters.tagsIds };
		}

		const customers: ICustomer[] = await this._customerModel.find(
			filter,
			null,
			queryOptionsBySort<ICustomer>({
				field: filters.sortField as any,
				order: filters.sortOrder,
			}),
		);

		const tags: ITag[] = await this._tagsService.findByType(
			ownerUserId,
			TagsEnum.Type.CUSTOMER,
		);

		const stores: IStore[] =
			await this._storesService.findByUserId(ownerUserId);

		const workbook: ExcelJS.Workbook = new ExcelJS.Workbook();
		const worksheet: ExcelJS.Worksheet = workbook.addWorksheet('Data');

		const columns = {
			name: 'Name',
			email: 'Email',
			birthDate: 'Birth Date',
			gender: 'Gender',
			tags: 'Tags',
			about: 'About',
			idNumber: 'ID Number',
			cpf: 'CPF',
			cnpj: 'CNPJ',
			stores: 'Stores',
			invitedAt: 'Invited At',
			addresses: 'Addresses',
			phones: 'Phones',
			createdAt: 'Created At',
			uniqName: 'Uniq Name',
		};

		const sheetColumns: any[] = [];

		for (const columnKey in columns) {
			sheetColumns.push({
				header: columns[columnKey],
				key: columnKey,
				width: columnKey === 'addresses' ? 50 : 30,
			});
		}

		worksheet.columns = sheetColumns;

		for (const customer of customers) {
			const tagsNames: string = customer.tagsIds.reduce(
				(acc: string, tagId, index: number) => {
					const tag = find(tags, { _id: tagId }) as ITag | undefined;

					const isLastIndex: boolean = customer.tagsIds.length - 1 === index;

					if (tag) {
						acc += `${tag.name}${isLastIndex ? '' : ', '}`;
					}

					return acc;
				},
				'',
			);

			const addresses: string = customer.addresses.reduce(
				(acc: string, address: IAddress, index: number) => {
					acc += `${index === 0 ? '' : '\n'}(${index + 1}) ${createAddressName(
						address,
					)}`;

					return acc;
				},
				'',
			);

			const phones: string = customer.phoneNumbers.reduce(
				(acc: string, phone: IPhoneNumber, index: number) => {
					acc += `${index === 0 ? '' : '\n'}(${
						index + 1
					}) ${createPhoneNumberName(phone)}`;

					return acc;
				},
				'',
			);

			worksheet.addRow({
				name: customer.name,
				email: customer.email,
				birthDate: customer.birthDate,
				gender: PersonEnum.GenderLabels[customer.gender],
				tags: tagsNames,
				about: customer.about,
				idNumber: customer.idNumber,
				cpf: customer.cpf,
				cnpj: customer.cnpj,
				stores: (customer.storesIds ?? [])
					.map(
						(storeId) =>
							stores.find(
								(store: IStore) => String(store._id) === String(storeId),
							)?.name,
					)
					.filter(Boolean)
					.join(', '),
				invitedAt: customer.invitedAt ?? '',
				addresses: addresses,
				phones: phones,
				createdAt: customer.createdAt,
				uniqName: customer.uniqName,
			});
		}

		const buffer = await workbook.xlsx.writeBuffer();
		return buffer as Buffer;
	}

	public async findByIdAndUpdate(
		customerId: string,
		update?: UpdateQuery<ICustomer>,
		options?: QueryOptions<ICustomer>,
	): Promise<ICustomer> {
		return this._customerModel.findByIdAndUpdate(customerId, update, options);
	}

	public async insert(customer: ICustomer): Promise<ICustomer> {
		if (customer.userId) {
			await this._featureLimitsService.assertCanCreate(
				String(customer.userId),
				FeatureLimitsEnum.Feature.CUSTOMERS,
			);
		}

		return await this._customerModel.create(customer);
	}

	/**
	 * Saves on one of the owner's customers an address typed outside the
	 * customer form (the fast sale). An address already saved is not repeated.
	 */
	public async addAddress(
		ownerUserId: string,
		customerId: string,
		createAddressDto: CreateAddressDto,
	): Promise<ICustomer> {
		const customer: ICustomer = await this.findByIdOrFail(customerId);

		if (String(customer.ownerUserId) !== ownerUserId) {
			throw new NotFoundException('Customer not found!');
		}

		if (
			!createAddressDto?.address1?.trim() ||
			!createAddressDto?.city?.trim()
		) {
			throw new BadRequestException('Address and city are required.');
		}

		const address: IAddress = {
			address1: createAddressDto.address1.trim(),
			address2: createAddressDto.address2?.trim() || null,
			city: createAddressDto.city.trim(),
			country: createAddressDto.country,
			description: createAddressDto.description ?? null,
			district: createAddressDto.district?.trim() ?? '',
			isValid: true,
			state: createAddressDto.state ?? null,
			types: createAddressDto.types?.length
				? createAddressDto.types
				: [AddressEnum.Type.SHIPPING],
			uid: createAddressDto.uid || randomUUID(),
			zip: createAddressDto.zip?.trim() ?? '',
		};

		const normalize = (value: string | null | undefined): string =>
			(value ?? '').trim().toLowerCase();

		const isAlreadySaved: boolean = (customer.addresses ?? []).some(
			(saved: IAddress) =>
				normalize(saved.address1) === normalize(address.address1) &&
				normalize(saved.address2) === normalize(address.address2) &&
				normalize(saved.city) === normalize(address.city) &&
				normalize(saved.zip) === normalize(address.zip),
		);

		if (isAlreadySaved) {
			return this._plain(customer);
		}

		return await this.inertAddressToCustomer(customerId, address);
	}

	public async inertAddressToCustomer(
		customerId: string,
		newAddress: IAddress,
	): Promise<ICustomer> {
		return await this._customerModel.findOneAndUpdate(
			{
				_id: new mongoose.Types.ObjectId(customerId),
			},
			{
				$push: {
					addresses: newAddress,
				},
			},
			{ new: true },
		);
	}

	// #endregion

	// #region Private Methods

	/**
	 * The stores sent from the form, deduplicated, after checking they all belong
	 * to the owner. Undefined when none were sent, so an update keeps what it had.
	 */
	private async _hasAccount(customer: ICustomer): Promise<boolean> {
		if (!customer.userId) {
			return false;
		}

		return !!(await this._usersService.findOneById(String(customer.userId)));
	}

	private _plain(customer: ICustomer): ICustomer {
		const document: any = customer;

		return typeof document?.toObject === 'function'
			? document.toObject()
			: customer;
	}

	private async _validateStoresOfOwner(
		ownerUserId: string,
		storesIds: string[] | string | undefined,
	): Promise<string[] | undefined> {
		if (storesIds === undefined || storesIds === null) {
			return undefined;
		}

		const ids: unknown =
			typeof storesIds === 'string' ? JSON.parse(storesIds) : storesIds;

		if (!Array.isArray(ids)) {
			throw new BadRequestException('storesIds must be a list.');
		}

		const unique: string[] = [...new Set(ids.map(String))];

		const ownerStoreIds: string[] =
			await this._storesService.findStoreIdsByUserId(ownerUserId);

		if (unique.some((id: string) => !ownerStoreIds.includes(id))) {
			throw new BadRequestException('Store not found!');
		}

		return unique;
	}

	private async _getCustomerFileUploadTemplateRowsByFilename(
		filename: string,
	): Promise<ICustomerFileUploadTemplateRow[]> {
		const fileBuffer: Buffer | null =
			await this._filesService.getFileBufferByFilename(filename);

		if (!fileBuffer) {
			throw new Error(`File Error, no data in file: ${filename}`);
		}

		const workbook: ExcelJS.Workbook = new ExcelJS.Workbook();
		await workbook.xlsx.load(fileBuffer);

		const worksheet: ExcelJS.Worksheet = workbook.getWorksheet('Template');

		this._customersValidationService.validateCustomersUploadTemplate(
			worksheet.getRow(1),
		);

		const worksheetRowsCountToIterate: number = worksheet.rowCount + 1;

		const customerFileUploadTemplateRows: ICustomerFileUploadTemplateRow[] = [];

		for (
			let rowNumber = 2;
			rowNumber < worksheetRowsCountToIterate;
			rowNumber++
		) {
			if (worksheetRowsCountToIterate === rowNumber) {
				break;
			}

			const row: ExcelJS.Row = worksheet.getRow(rowNumber);

			const name: string = row.getCell('A')?.text?.trim();
			const email: string = row.getCell('B')?.text?.trim();
			const birthDate: string = row.getCell('C')?.text?.trim();
			const gender: string = row.getCell('D')?.text?.trim();
			const tags: string = row.getCell('E')?.text?.trim();
			const about: string = row.getCell('F')?.text?.trim();
			const country: string = row.getCell('G')?.text?.trim();
			const state: string = row.getCell('H')?.text?.trim();
			const city: string = row.getCell('I')?.text?.trim();
			const zipCode: string = row.getCell('J')?.text?.trim();
			const address1: string = row.getCell('K')?.text?.trim();
			const address2: string = row.getCell('L')?.text?.trim();
			const district: string = row.getCell('M')?.text?.trim();
			const addressDescription: string = row.getCell('N')?.text?.trim();
			const addressTypes: string = row.getCell('O')?.text?.trim();
			const phoneType: string = row.getCell('P')?.text?.trim();
			const phoneNumber: string = row.getCell('Q')?.text?.trim();
			const phoneMessengers: string = row.getCell('R')?.text?.trim();
			const idNumber: string = row.getCell('S')?.text?.trim();
			const cpf: string = row.getCell('T')?.text?.trim();
			const cnpj: string = row.getCell('U')?.text?.trim();

			customerFileUploadTemplateRows.push({
				rowNumber,
				idNumber,
				cpf,
				cnpj,
				name,
				about,
				address1,
				address2,
				addressDescription,
				addressTypes,
				birthDate,
				city,
				country,
				district,
				email,
				gender,
				phoneMessengers,
				phoneNumber,
				phoneType,
				state,
				tags,
				zipCode,
			});
		}

		return customerFileUploadTemplateRows;
	}

	private async _processCustomerFileUploadTemplateRows(
		customerFileUploadTemplateRows: ICustomerFileUploadTemplateRow[],
		ownerUserId: string,
		tags: ITag[],
		now: Date,
		filename: string,
	): Promise<IFileUploadTemplateErrorRow<ICustomerFileUploadTemplateRow>[]> {
		const customersToCreate: ICustomer[] = [];

		const fileUploadTemplateErrorRows: IFileUploadTemplateErrorRow<ICustomerFileUploadTemplateRow>[] =
			[];

		for await (const customerFileUploadTemplateRow of customerFileUploadTemplateRows) {
			const fileUploadTemplateErrorRow: IFileUploadTemplateErrorRow<ICustomerFileUploadTemplateRow> =
				{
					rowNumber: customerFileUploadTemplateRow.rowNumber,
					reasons: [],
				};

			try {
				if (!customerFileUploadTemplateRow.name?.trim()) {
					fileUploadTemplateErrorRow.reasons.push({
						message: 'Name is required!',
						property: 'name',
					});
				}

				if (
					customerFileUploadTemplateRow.email &&
					!isValidEmail(customerFileUploadTemplateRow.email)
				) {
					fileUploadTemplateErrorRow.reasons.push({
						message: 'Email invalid format!',
						property: 'email',
					});
				}

				const birthDate: Date | null = customerFileUploadTemplateRow.birthDate
					? parseToDate(customerFileUploadTemplateRow.birthDate)
					: null;

				if (customerFileUploadTemplateRow.birthDate) {
					if (!birthDate) {
						fileUploadTemplateErrorRow.reasons.push({
							message: 'Birth Date invalid format!',
							property: 'birthDate',
						});
					}
				}

				if (
					customerFileUploadTemplateRow.gender &&
					!includes(
						Object.keys(PersonEnum.Gender),
						customerFileUploadTemplateRow.gender.toUpperCase(),
					)
				) {
					fileUploadTemplateErrorRow.reasons.push({
						message: 'Gender invalid!',
						property: 'gender',
					});
				}

				if (
					customerFileUploadTemplateRow.address1 ||
					customerFileUploadTemplateRow.country ||
					customerFileUploadTemplateRow.state ||
					customerFileUploadTemplateRow.city ||
					customerFileUploadTemplateRow.zipCode ||
					customerFileUploadTemplateRow.district
				) {
					if (!customerFileUploadTemplateRow.address1?.trim()) {
						fileUploadTemplateErrorRow.reasons.push({
							message: 'Address1 invalid!',
							property: 'address1',
						});
					}

					if (!customerFileUploadTemplateRow.country?.trim()) {
						fileUploadTemplateErrorRow.reasons.push({
							message: 'Country invalid!',
							property: 'country',
						});
					}

					if (!customerFileUploadTemplateRow.state?.trim()) {
						fileUploadTemplateErrorRow.reasons.push({
							message: 'State invalid!',
							property: 'state',
						});
					}

					if (!customerFileUploadTemplateRow.city?.trim()) {
						fileUploadTemplateErrorRow.reasons.push({
							message: 'City invalid!',
							property: 'city',
						});
					}

					if (!customerFileUploadTemplateRow.zipCode) {
						fileUploadTemplateErrorRow.reasons.push({
							message: 'Zip Code invalid!',
							property: 'zipCode',
						});
					}

					if (!customerFileUploadTemplateRow.district?.trim()) {
						fileUploadTemplateErrorRow.reasons.push({
							message: 'District invalid!',
							property: 'district',
						});
					}
				}

				if (fileUploadTemplateErrorRow.reasons.length > 0) {
					fileUploadTemplateErrorRows.push(fileUploadTemplateErrorRow);
					continue;
				}

				const customerToUpdate: ICustomer | null =
					customerFileUploadTemplateRow.email && birthDate
						? await this.findByMainPropertiesAndOwnerUserId(
								customerFileUploadTemplateRow.name,
								customerFileUploadTemplateRow.email,
								birthDate,
								ownerUserId,
						  )
						: null;

				const tagsByCustomerUploadTemplateRow: string[] =
					await this._getTagsByCustomerFileUploadTemplateRow(
						customerFileUploadTemplateRow.tags,
						ownerUserId,
						tags,
						arrayObjectIdToString(customerToUpdate?.tagsIds as any[]),
					);

				const tagsIds: Types.ObjectId[] = arrayStringToObjectId(
					tagsByCustomerUploadTemplateRow,
				);

				const phoneNumbers: IPhoneNumber[] =
					this._getPhoneNumbersByCustomerFileUploadTemplateRow(
						customerFileUploadTemplateRow,
						customerToUpdate?.phoneNumbers,
					);

				const addresses: IAddress[] =
					this._getAddressesByCustomerFileUploadTemplateRow(
						customerFileUploadTemplateRow,
						customerToUpdate?.addresses,
					);

				if (customerToUpdate) {
					customerToUpdate.gender = customerFileUploadTemplateRow.gender
						? (customerFileUploadTemplateRow.gender.toUpperCase() as PersonEnum.Gender)
						: customerToUpdate.gender;
					customerToUpdate.tagsIds = tagsIds as any[];
					customerToUpdate.about =
						customerFileUploadTemplateRow.about ?? customerToUpdate.about;
					customerToUpdate.phoneNumbers = phoneNumbers;
					customerToUpdate.addresses = addresses;
					customerToUpdate.idNumber =
						customerFileUploadTemplateRow.idNumber || customerToUpdate.idNumber;
					customerToUpdate.cpf =
						customerFileUploadTemplateRow.cpf || customerToUpdate.cpf;
					customerToUpdate.cnpj =
						customerFileUploadTemplateRow.cnpj || customerToUpdate.cnpj;

					await this._customerModel.updateOne(
						{
							_id: new Types.ObjectId(customerToUpdate._id),
						},
						{
							$set: customerToUpdate,
						},
					);
				} else {
					customersToCreate.push({
						avatar: null,
						idNumber: customerFileUploadTemplateRow.idNumber || null,
						cpf: customerFileUploadTemplateRow.cpf || null,
						cnpj: customerFileUploadTemplateRow.cnpj || null,
						name: customerFileUploadTemplateRow.name,
						email: customerFileUploadTemplateRow.email,
						birthDate: birthDate,
						addresses,
						gender: customerFileUploadTemplateRow.gender
							? (customerFileUploadTemplateRow.gender.toUpperCase() as PersonEnum.Gender)
							: PersonEnum.Gender.OTHER,
						about: customerFileUploadTemplateRow.about,
						phoneNumbers,
						tagsIds: tagsIds as any[],
						storesIds: [],
						ownerUserId: ownerUserId as any,
						createdAt: now,
						updatedAt: now,
						userId: null,
						_id: null,
						uploadFilename: filename,
						uniqName: createUsernameByName(customerFileUploadTemplateRow.name),
					});
				}
			} catch (error: any) {
				fileUploadTemplateErrorRow.reasons.push({
					message: 'Error when attempt process row',
					property: 'other',
				});

				fileUploadTemplateErrorRows.push(fileUploadTemplateErrorRow);
			}
		}

		if (customersToCreate.length > 0) {
			await this._customerModel.create(customersToCreate);
		}

		return fileUploadTemplateErrorRows;
	}

	private async _getTagsByCustomerFileUploadTemplateRow(
		tagsFromRow: string,
		userId: string,
		tagsFromUser: ITag[] = [],
		tagsIdsFromCustomer: string[] = [],
	): Promise<string[]> {
		if (!tagsFromRow?.trim()) {
			return tagsIdsFromCustomer;
		}

		for await (let tagFromRow of tagsFromRow.split(',')) {
			try {
				tagFromRow = tagFromRow?.trim();

				if (!tagFromRow) {
					continue;
				}

				const tagFromUser: ITag | null = find(tagsFromUser, {
					name: tagFromRow,
				});

				if (tagFromUser) {
					const tagIdFromUser: string = tagFromUser._id.toString();
					if (!includes(tagsIdsFromCustomer, tagIdFromUser)) {
						tagsIdsFromCustomer.push(tagIdFromUser);
					}
				} else {
					const tagCreated: ITag = await this._tagsService.create({
						color: TagsEnum.tagDefaultColor,
						description: null,
						name: tagFromRow,
						type: TagsEnum.Type.CUSTOMER,
						userId,
					});

					tagsFromUser.push(tagCreated);
					tagsIdsFromCustomer.push(tagCreated._id);
				}
			} catch (error: any) {
				this._logger.error(error);
			}
		}

		return tagsIdsFromCustomer;
	}

	private _getPhoneNumbersByCustomerFileUploadTemplateRow(
		customerFileUploadTemplateRow: ICustomerFileUploadTemplateRow,
		phoneNumbers: IPhoneNumber[] = [],
	): IPhoneNumber[] {
		const phoneNumber: string | null = customerFileUploadTemplateRow.phoneNumber
			? customerFileUploadTemplateRow.phoneNumber.toString().trim()
			: null;

		let phoneType: string | null = customerFileUploadTemplateRow.phoneType
			? customerFileUploadTemplateRow.phoneType?.toUpperCase().trim()
			: null;

		if (!phoneNumber) {
			return phoneNumbers;
		}

		phoneType = includes(Object.keys(PhoneNumberEnum.Type), phoneType)
			? phoneType
			: PhoneNumberEnum.Type.OTHER;

		if (some(phoneNumbers, { number: phoneNumber, type: phoneType })) {
			return phoneNumbers;
		}

		const messengers: PhoneNumberEnum.PhoneNumberMessenger[] = (
			customerFileUploadTemplateRow.phoneMessengers?.trim()
				? customerFileUploadTemplateRow.phoneMessengers
						.toUpperCase()
						.split(',')
						.map((phoneMessenger: string) => phoneMessenger.trim())
						.filter((phoneMessenger: string) =>
							includes(
								Object.keys(PhoneNumberEnum.PhoneNumberMessenger),
								phoneMessenger,
							),
						)
				: []
		) as PhoneNumberEnum.PhoneNumberMessenger[];

		phoneNumbers.push({
			messengers,
			number: phoneNumber,
			type: phoneType as PhoneNumberEnum.Type,
			uid: Date.now().toString(),
		});

		return phoneNumbers;
	}

	private _getAddressesByCustomerFileUploadTemplateRow(
		customerFileUploadTemplateRow: ICustomerFileUploadTemplateRow,
		addresses: IAddress[] = [],
	): IAddress[] {
		if (
			!(
				customerFileUploadTemplateRow.address1 ||
				customerFileUploadTemplateRow.country ||
				customerFileUploadTemplateRow.state ||
				customerFileUploadTemplateRow.city ||
				customerFileUploadTemplateRow.zipCode ||
				customerFileUploadTemplateRow.district
			)
		) {
			return addresses;
		}

		customerFileUploadTemplateRow.address1 =
			customerFileUploadTemplateRow.address1?.trim();
		customerFileUploadTemplateRow.country =
			customerFileUploadTemplateRow.country?.trim();
		customerFileUploadTemplateRow.state =
			customerFileUploadTemplateRow.state?.trim();
		customerFileUploadTemplateRow.city =
			customerFileUploadTemplateRow.city?.trim();
		customerFileUploadTemplateRow.zipCode =
			customerFileUploadTemplateRow.zipCode &&
			String(customerFileUploadTemplateRow.zipCode)?.trim();
		customerFileUploadTemplateRow.district =
			customerFileUploadTemplateRow.district?.trim();

		const country: ICountryMockData = find(
			countries,
			(country: ICountryMockData) =>
				country.code === customerFileUploadTemplateRow.country ||
				country.name === customerFileUploadTemplateRow.country,
		) ?? {
			code: customerFileUploadTemplateRow.country,
			name: customerFileUploadTemplateRow.country,
		};

		const state: IStateMockData = find(
			states,
			(state: IStateMockData) =>
				state.code === customerFileUploadTemplateRow.state ||
				state.name === customerFileUploadTemplateRow.state,
		) ?? {
			code: customerFileUploadTemplateRow.state,
			name: customerFileUploadTemplateRow.state,
		};

		const types: AddressEnum.Type[] = (
			customerFileUploadTemplateRow.addressTypes
				? customerFileUploadTemplateRow.addressTypes
						.toUpperCase()
						.split(',')
						.map((addressType: string) => addressType.trim())
						.filter((addressType: string) =>
							includes(Object.keys(AddressEnum.Type), addressType),
						)
				: []
		) as AddressEnum.Type[];

		addresses.push({
			address1: customerFileUploadTemplateRow.address1,
			address2: customerFileUploadTemplateRow.address2,
			city: customerFileUploadTemplateRow.city,
			country,
			description: customerFileUploadTemplateRow.addressDescription,
			district: customerFileUploadTemplateRow.district,
			isValid: true,
			state,
			uid: Date.now().toString(),
			zip: customerFileUploadTemplateRow.zipCode.toString(),
			types,
		});

		return addresses;
	}

	// #endregion
}
