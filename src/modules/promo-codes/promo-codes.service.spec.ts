import PriceRulesEnum from '../../shared/common/price-rules/price-rules.enum';
import { BadRequestException, NotFoundException } from '@nestjs/common';

import { PromoCodesService } from './promo-codes.service';
import CreatePromoCodeDto from './interfaces/dto/createPromoCode.dto';

const USER_ID: string = '507f1f77bcf86cd799439011';
const PRODUCT_A: string = '507f1f77bcf86cd799439aaa';
const PRODUCT_B: string = '507f1f77bcf86cd799439bbb';
const STORE_A: string = '507f1f77bcf86cd799439ccc';
const STORE_OTHER: string = '507f1f77bcf86cd799439ddd';

const dto = (
	overrides: Partial<CreatePromoCodeDto> = {},
): CreatePromoCodeDto => ({
	name: 'Ten off',
	code: 'TEN10',
	description: null,
	type: PriceRulesEnum.Type.SIMPLE,
	valueType: PriceRulesEnum.ValueType.PERCENTAGE,
	value: 10,
	productIds: [PRODUCT_A],
	storeIds: [],
	minQuantity: null,
	useOnSite: false,
	isActive: true,
	expiresAt: null,
	...overrides,
});

const buildService = (ownedProductIds: string[] = [PRODUCT_A, PRODUCT_B]) => {
	const model: any = {
		create: jest.fn(async (doc: any) => ({ _id: 'new', ...doc })),
		findOne: jest.fn().mockResolvedValue(null),
		find: jest.fn().mockResolvedValue([]),
		findOneAndUpdate: jest.fn(async (_filter: any, update: any) => ({
			_id: 'existing',
			...update.$set,
		})),
	};

	const productsService: any = {
		findByIds: jest.fn(async (productIds: string[]) =>
			productIds
				.filter((productId: string) => ownedProductIds.includes(productId))
				.map((productId: string) => ({ _id: productId, userId: USER_ID })),
		),
	};

	const storesService: any = {
		findByIds: jest.fn(async (storeIds: string[]) =>
			storeIds.map((storeId: string) => ({
				_id: storeId,
				userId: storeId === STORE_A ? USER_ID : 'someone-else',
			})),
		),
	};

	return {
		service: new PromoCodesService(model, productsService, storesService),
		model,
		productsService,
	};
};

describe('PromoCodesService', () => {
	describe('create', () => {
		it('creates a simple rule for the caller, without a quantity', async () => {
			const { service, model } = buildService();

			await service.create(USER_ID, dto({ minQuantity: 5 }));

			expect(model.create).toHaveBeenCalledWith(
				expect.objectContaining({
					userId: USER_ID,
					type: PriceRulesEnum.Type.SIMPLE,
					minQuantity: null,
					productIds: [PRODUCT_A],
				}),
			);
		});

		it('creates a quantity rule with its quantity', async () => {
			const { service, model } = buildService();

			await service.create(
				USER_ID,
				dto({ type: PriceRulesEnum.Type.QUANTITY, minQuantity: 3 }),
			);

			expect(model.create).toHaveBeenCalledWith(
				expect.objectContaining({ minQuantity: 3 }),
			);
		});

		it('creates a combo of two products', async () => {
			const { service, model } = buildService();

			await service.create(
				USER_ID,
				dto({
					type: PriceRulesEnum.Type.COMBO,
					productIds: [PRODUCT_A, PRODUCT_B, PRODUCT_A],
				}),
			);

			expect(model.create).toHaveBeenCalledWith(
				expect.objectContaining({ productIds: [PRODUCT_A, PRODUCT_B] }),
			);
		});

		it.each([
			['a value of zero', dto({ value: 0 })],
			['a percentage over 100', dto({ value: 101 })],
			[
				'a combo without products',
				dto({ type: PriceRulesEnum.Type.COMBO, productIds: [] }),
			],
			['a code with a space', dto({ code: 'TEN OFF' })],
			['no code', dto({ code: null })],
			['an empty code', dto({ code: '  ' })],
			['a code too short', dto({ code: 'AB' })],
			['a combo of one product', dto({ type: PriceRulesEnum.Type.COMBO })],
			[
				'a quantity rule without a quantity',
				dto({ type: PriceRulesEnum.Type.QUANTITY, minQuantity: null }),
			],
			[
				'a quantity rule below two units',
				dto({ type: PriceRulesEnum.Type.QUANTITY, minQuantity: 1 }),
			],
			[
				'a quantity that is not whole',
				dto({ type: PriceRulesEnum.Type.QUANTITY, minQuantity: 2.5 }),
			],
		])('refuses %s', async (_label: string, invalid: CreatePromoCodeDto) => {
			const { service, model } = buildService();

			await expect(service.create(USER_ID, invalid)).rejects.toBeInstanceOf(
				BadRequestException,
			);
			expect(model.create).not.toHaveBeenCalled();
		});

		it('allows no products: the rule is of the whole purchase', async () => {
			const { service, model, productsService } = buildService();

			await service.create(USER_ID, dto({ productIds: [] }));

			expect(model.create).toHaveBeenCalledWith(
				expect.objectContaining({ productIds: [] }),
			);
			expect(productsService.findByIds).not.toHaveBeenCalled();
		});

		it('keeps the code in upper case', async () => {
			const { service, model } = buildService();

			await service.create(USER_ID, dto({ code: ' verao-10 ' }));

			expect(model.create.mock.calls[0][0].code).toBe('VERAO-10');
		});

		it('refuses a code another rule of the user has', async () => {
			const { service, model } = buildService();

			model.findOne.mockResolvedValue({ _id: 'other', code: 'VERAO10' });

			await expect(
				service.create(USER_ID, dto({ code: 'verao10' })),
			).rejects.toBeInstanceOf(BadRequestException);
		});

		it('keeps the stores it is valid in', async () => {
			const { service, model } = buildService();

			await service.create(USER_ID, dto({ storeIds: [STORE_A, STORE_A] }));

			expect(model.create).toHaveBeenCalledWith(
				expect.objectContaining({ storeIds: [STORE_A] }),
			);
		});

		it('refuses a store of someone else', async () => {
			const { service } = buildService();

			await expect(
				service.create(USER_ID, dto({ storeIds: [STORE_A, STORE_OTHER] })),
			).rejects.toBeInstanceOf(BadRequestException);
		});

		it('allows an amount over 100', async () => {
			const { service } = buildService();

			await expect(
				service.create(
					USER_ID,
					dto({ valueType: PriceRulesEnum.ValueType.AMOUNT, value: 250 }),
				),
			).resolves.toBeDefined();
		});

		it('refuses a product of someone else', async () => {
			const { service } = buildService([PRODUCT_B]);

			await expect(service.create(USER_ID, dto())).rejects.toBeInstanceOf(
				BadRequestException,
			);
		});
	});

	describe('the list', () => {
		it('searches the code as well as the name and the description', async () => {
			const { service, model } = buildService();

			model.countDocuments = jest.fn().mockResolvedValue(0);

			await service.findByUserTableState(USER_ID, {
				search: 'promo10',
			} as any);

			expect(model.countDocuments.mock.calls[0][0].$or).toEqual([
				{ name: /promo10/i },
				{ code: /promo10/i },
				{ description: /promo10/i },
			]);
		});
	});

	describe('when it expires', () => {
		it('never expires when no date is given', async () => {
			const { service, model } = buildService();

			await service.create(USER_ID, dto());

			expect(model.create.mock.calls[0][0].expiresAt).toBeNull();
		});

		it('keeps the date it expires at', async () => {
			const { service, model } = buildService();

			await service.create(
				USER_ID,
				dto({ expiresAt: '2030-01-31T23:59:59.999Z' }),
			);

			expect(model.create.mock.calls[0][0].expiresAt).toEqual(
				new Date('2030-01-31T23:59:59.999Z'),
			);
		});

		it('leaves the expired ones out of what a sale gets', async () => {
			const { service, model } = buildService();

			await service.findActiveByUser(USER_ID);

			expect(model.find).toHaveBeenCalledWith({
				userId: USER_ID,
				isActive: true,
				$or: [{ expiresAt: null }, { expiresAt: { $gt: expect.any(Date) } }],
			});
		});
	});

	describe('update', () => {
		it('refuses a rule the caller does not own', async () => {
			const { service, model } = buildService();

			await expect(
				service.update(USER_ID, { ...dto(), promoCodeId: 'other' }),
			).rejects.toBeInstanceOf(NotFoundException);
			expect(model.findOneAndUpdate).not.toHaveBeenCalled();
		});

		it('changes a rule of the caller', async () => {
			const { service, model } = buildService();

			model.findOne.mockResolvedValue({ _id: 'existing', userId: USER_ID });

			// Its own code is not someone else's: it may keep it.
			await service.update(USER_ID, {
				...dto({ value: 25, code: 'VERAO10' }),
				promoCodeId: 'existing',
			});

			expect(model.findOneAndUpdate).toHaveBeenCalledWith(
				{ _id: 'existing', userId: USER_ID },
				{ $set: expect.objectContaining({ value: 25 }) },
				{ new: true },
			);
		});
	});
});
