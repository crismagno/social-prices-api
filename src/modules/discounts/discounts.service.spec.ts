import { BadRequestException, NotFoundException } from '@nestjs/common';

import PriceRulesEnum from '../../shared/common/price-rules/price-rules.enum';
import { DiscountsService } from './discounts.service';
import CreateDiscountDto from './interfaces/dto/createDiscount.dto';

const USER_ID: string = '507f1f77bcf86cd799439011';
const PRODUCT_A: string = '507f1f77bcf86cd799439aaa';
const PRODUCT_B: string = '507f1f77bcf86cd799439bbb';
const STORE_A: string = '507f1f77bcf86cd799439ccc';
const STORE_OTHER: string = '507f1f77bcf86cd799439ddd';

const dto = (
	overrides: Partial<CreateDiscountDto> = {},
): CreateDiscountDto => ({
	name: 'Ten off',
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
		service: new DiscountsService(model, productsService, storesService),
		model,
	};
};

describe('DiscountsService', () => {
	describe('create', () => {
		it('creates a simple discount for the caller, without a quantity', async () => {
			const { service, model } = buildService();

			await service.create(USER_ID, dto({ minQuantity: 5 }));

			expect(model.create).toHaveBeenCalledWith(
				expect.objectContaining({
					userId: USER_ID,
					minQuantity: null,
					productIds: [PRODUCT_A],
				}),
			);
		});

		it('creates a quantity discount with its quantity', async () => {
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
			['no products', dto({ productIds: [] })],
			['a combo of one product', dto({ type: PriceRulesEnum.Type.COMBO })],
			[
				'a quantity discount without a quantity',
				dto({ type: PriceRulesEnum.Type.QUANTITY, minQuantity: null }),
			],
			[
				'a quantity discount below two units',
				dto({ type: PriceRulesEnum.Type.QUANTITY, minQuantity: 1 }),
			],
		])('refuses %s', async (_label: string, invalid: CreateDiscountDto) => {
			const { service, model } = buildService();

			await expect(service.create(USER_ID, invalid)).rejects.toBeInstanceOf(
				BadRequestException,
			);
			expect(model.create).not.toHaveBeenCalled();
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

		it('refuses a product of someone else', async () => {
			const { service } = buildService([PRODUCT_B]);

			await expect(service.create(USER_ID, dto())).rejects.toBeInstanceOf(
				BadRequestException,
			);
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
		it('refuses a discount the caller does not own', async () => {
			const { service, model } = buildService();

			await expect(
				service.update(USER_ID, { ...dto(), discountId: 'other' }),
			).rejects.toBeInstanceOf(NotFoundException);
			expect(model.findOneAndUpdate).not.toHaveBeenCalled();
		});

		it('changes a discount of the caller', async () => {
			const { service, model } = buildService();

			model.findOne.mockResolvedValue({ _id: 'existing', userId: USER_ID });

			await service.update(USER_ID, {
				...dto({ value: 25 }),
				discountId: 'existing',
			});

			expect(model.findOneAndUpdate).toHaveBeenCalledWith(
				{ _id: 'existing', userId: USER_ID },
				{ $set: expect.objectContaining({ value: 25 }) },
				{ new: true },
			);
		});
	});
});
