import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';

import PersonEnum from '../../shared/common/person/person.enum';
import SalesEnum from '../sales/interfaces/sales.enum';
import CreateSiteOrderDto from './interfaces/dto/createSiteOrder.dto';
import { StoreSiteOrdersService } from './store-site-orders.service';

const OWNER = new Types.ObjectId().toString();
const STORE = new Types.ObjectId().toString();
const ADMIN = new Types.ObjectId().toString();
const P1 = new Types.ObjectId().toString();
const P2 = new Types.ObjectId().toString();
const I1 = new Types.ObjectId().toString();
const I2 = new Types.ObjectId().toString();

const sellable = (
	productId: string,
	itemId: string,
	price: number,
	quantity: number,
) => ({
	product: { _id: productId, name: 'p' },
	item: {
		_id: itemId,
		productId,
		price,
		quantity,
		barcode: `bar-${price}`,
		sku: `sku-${price}`,
	},
	isAvailable: quantity > 0,
});

const order = (patch: any = {}): CreateSiteOrderDto =>
	({
		buyer: {
			name: 'Ana Lima',
			email: 'ana@x.com',
			phoneNumber: '85999990000',
			address: {
				address1: 'Rua A, 10',
				address2: null,
				district: 'Centro',
				city: 'Fortaleza',
				stateCode: 'CE',
				stateName: 'Ceará',
				zip: '60000-000',
			},
		},
		items: [
			{ productId: P1, quantity: 2 },
			{ productId: P2, quantity: 1 },
		],
		note: 'sem pressa',
		...patch,
	}) as CreateSiteOrderDto;

const NEW_CUSTOMER = new Types.ObjectId().toString();

const build = ({
	sellables = [sellable(P1, I1, 50, 5), sellable(P2, I2, 30, 5)],
	customer = null,
	resolve,
	createManual,
	createCustomer,
	assertAllowed,
	invite,
	checkout,
	discountRules = [],
	promoCodeRules = [],
	shippingRules = [],
	taxRules = [],
}: any = {}) => {
	const findSellables: jest.Mock = jest.fn().mockResolvedValue(sellables);

	const publicService: any = {
		resolvePublishedOrFail:
			resolve ??
			jest.fn().mockResolvedValue({
				site: {
					storeId: STORE,
					userId: OWNER,
					slug: 'atelie',
					productIds: [P1, P2],
					checkout,
				},
				owner: { _id: OWNER },
				store: { _id: STORE, userId: OWNER, addresses: [] },
			}),
		findSellables,
		findDiscountRules: jest.fn().mockResolvedValue(discountRules),
		findPromoCodeRules: jest.fn().mockResolvedValue(promoCodeRules),
		findShippingRules: jest.fn().mockResolvedValue(shippingRules),
		findTaxRules: jest.fn().mockResolvedValue(taxRules),
	};

	const salesService: any = {
		createManual:
			createManual ?? jest.fn().mockResolvedValue({ number: 42, _id: 'sale' }),
	};

	const customersService: any = {
		findByOwnerUserIdAndEmail: jest.fn().mockResolvedValue(customer),
		create:
			createCustomer ??
			jest.fn().mockResolvedValue({ _id: NEW_CUSTOMER, email: 'ana@x.com' }),
		invite: invite ?? jest.fn().mockResolvedValue({}),
	};

	const rateLimiter: any = { assertAllowed: assertAllowed ?? jest.fn() };

	const employeesService: any = {
		findAdminByUserId: jest.fn().mockResolvedValue({ _id: ADMIN }),
	};

	return {
		salesService,
		customersService,
		rateLimiter,
		publicService,
		service: new StoreSiteOrdersService(
			publicService,
			salesService,
			customersService,
			employeesService,
			rateLimiter,
		),
	};
};

/** The invite is not awaited by the order: this lets it run. */
const afterInvite = (): Promise<void> =>
	new Promise((done) => setImmediate(done));

const sentSale = (salesService: any): any =>
	salesService.createManual.mock.calls[0][0];

const unavailable = async (promise: Promise<unknown>): Promise<string[]> => {
	const error: any = await promise.catch((caught: unknown) => caught);

	expect(error).toBeInstanceOf(BadRequestException);
	expect(error.getResponse().code).toBe('SITE_ORDER_ITEMS_UNAVAILABLE');

	return error.getResponse().productIds;
};

describe('StoreSiteOrdersService', () => {
	it('answers with the order number only', async () => {
		const { service } = build();

		await expect(service.create('atelie', '1.1.1.1', order())).resolves.toEqual(
			{
				number: 42,
			},
		);
	});

	it('creates a pending shopping sale, attributed to the owner', async () => {
		const { service, salesService } = build();

		await service.create('atelie', '1.1.1.1', order());

		expect(sentSale(salesService)).toMatchObject({
			type: SalesEnum.Type.SHOPPING,
			status: SalesEnum.Status.PENDING,
			paymentStatus: SalesEnum.PaymentStatus.PENDING,
			payments: [],
			createdByUserId: OWNER,
			createdByEmployeeId: ADMIN,
			note: 'sem pressa',
			isSendCustomerNotifications: false,
		});
		expect(sentSale(salesService).header).toMatchObject({
			deliveryType: SalesEnum.DeliveryType.DELIVERY,
			billing: null,
		});
	});

	it('prices from the database, whatever the browser sends', async () => {
		const { service, salesService } = build();

		await service.create(
			'atelie',
			'1.1.1.1',
			order({
				items: [
					{ productId: P1, quantity: 2, price: 0.01 },
					{ productId: P2, quantity: 1, price: 0.01 },
				],
				totals: { totalFinalAmount: 0.03 },
			}),
		);

		const sale: any = sentSale(salesService);

		expect(sale.stores[0].products).toEqual([
			expect.objectContaining({
				productId: P1,
				productItemId: I1,
				price: 50,
				quantity: 2,
				barcode: 'bar-50',
				sku: 'sku-50',
			}),
			expect.objectContaining({ productId: P2, productItemId: I2, price: 30 }),
		]);
		expect(sale.totals).toEqual({
			subtotalAmount: 130,
			discount: null,
			tax: null,
			shipping: null,
			totalFinalAmount: 130,
		});
		expect(sale.stores[0].totals).toMatchObject({
			subtotalAmount: 130,
			totalFinalAmount: 130,
		});
	});

	it('ships to the address of the checkout and keeps it on the buyer', async () => {
		const { service, salesService } = build();

		await service.create('atelie', '1.1.1.1', order());

		const sale: any = sentSale(salesService);

		expect(sale.header.shipping.address).toMatchObject({
			address1: 'Rua A, 10',
			district: 'Centro',
			city: 'Fortaleza',
			zip: '60000-000',
			state: { code: 'CE', name: 'Ceará' },
			country: { code: 'BR', name: 'Brasil' },
		});
		expect(sale.buyer).toMatchObject({
			name: 'Ana Lima',
			email: 'ana@x.com',
			phoneNumber: { number: '85999990000' },
			address: { address1: 'Rua A, 10' },
			userId: null,
			// A customer cannot be created without one of the known genders.
			gender: PersonEnum.Gender.OTHER,
		});
	});

	it('refuses a product that is not on the site', async () => {
		const { service, salesService } = build();
		const stranger: string = new Types.ObjectId().toString();

		expect(
			await unavailable(
				service.create(
					'atelie',
					'1.1.1.1',
					order({ items: [{ productId: stranger, quantity: 1 }] }),
				),
			),
		).toEqual([stranger]);
		expect(salesService.createManual).not.toHaveBeenCalled();
	});

	it('refuses more than there is in stock', async () => {
		const { service, salesService } = build({
			sellables: [sellable(P1, I1, 50, 1), sellable(P2, I2, 30, 5)],
		});

		expect(
			await unavailable(service.create('atelie', '1.1.1.1', order())),
		).toEqual([P1]);
		expect(salesService.createManual).not.toHaveBeenCalled();
	});

	it('adds up the same product sent twice before checking the stock', async () => {
		const { service, salesService } = build({
			sellables: [sellable(P1, I1, 50, 3)],
		});

		expect(
			await unavailable(
				service.create(
					'atelie',
					'1.1.1.1',
					order({
						items: [
							{ productId: P1, quantity: 2 },
							{ productId: P1, quantity: 2 },
						],
					}),
				),
			),
		).toEqual([P1]);
		expect(salesService.createManual).not.toHaveBeenCalled();
	});

	it('merges the same product sent twice into one line', async () => {
		const { service, salesService } = build();

		await service.create(
			'atelie',
			'1.1.1.1',
			order({
				items: [
					{ productId: P1, quantity: 2 },
					{ productId: P1, quantity: 1 },
				],
			}),
		);

		expect(sentSale(salesService).stores[0].products).toEqual([
			expect.objectContaining({ productId: P1, quantity: 3 }),
		]);
	});

	it('invites a new customer to create an account as soon as the order is sent', async () => {
		const { service, customersService } = build();

		await service.create('atelie', '1.1.1.1', order());
		await afterInvite();

		expect(customersService.invite).toHaveBeenCalledWith(OWNER, NEW_CUSTOMER);
	});

	it('does not invite again a customer that was invited or has an account', async () => {
		const invited = build({
			customer: { _id: 'c1', email: 'ana@x.com', invitedAt: new Date() },
		});

		await invited.service.create('atelie', '1.1.1.1', order());

		const withAccount = build({
			customer: { _id: 'c2', email: 'ana@x.com', userId: 'u1' },
		});

		await withAccount.service.create('atelie', '1.1.1.1', order());
		await afterInvite();

		expect(invited.customersService.invite).not.toHaveBeenCalled();
		expect(withAccount.customersService.invite).not.toHaveBeenCalled();
	});

	it('keeps the order when the invite cannot be sent', async () => {
		const { service } = build({
			invite: jest.fn().mockRejectedValue(new Error('smtp down')),
		});

		await expect(service.create('atelie', '1.1.1.1', order())).resolves.toEqual(
			{ number: 42 },
		);
		await afterInvite();
	});

	it('reuses the customer that already has this email, whatever its case', async () => {
		const customerId: string = new Types.ObjectId().toString();
		const { service, salesService, customersService } = build({
			customer: { _id: customerId },
		});

		await service.create(
			'atelie',
			'1.1.1.1',
			order({ buyer: { ...order().buyer, email: ' Ana@X.com ' } }),
		);

		expect(customersService.findByOwnerUserIdAndEmail).toHaveBeenCalledWith(
			OWNER,
			'ana@x.com',
		);
		expect(sentSale(salesService).stores[0].customerId).toBe(customerId);
		expect(sentSale(salesService).buyer.email).toBe('ana@x.com');
	});

	it('creates a new customer of the store, linked to no account', async () => {
		const { service, salesService, customersService } = build();

		await service.create('atelie', '1.1.1.1', order());

		const [file, customerDto, ownerUserId] =
			customersService.create.mock.calls[0];

		expect(file).toBeNull();
		expect(ownerUserId).toBe(OWNER);
		expect(customerDto).toMatchObject({
			name: 'Ana Lima',
			email: 'ana@x.com',
			// The email was typed by a visitor and proves nothing about who they are.
			userId: null,
			storesIds: [STORE],
			gender: PersonEnum.Gender.OTHER,
		});
		expect(customerDto.phoneNumbers[0]).toMatchObject({
			number: '85999990000',
		});
		expect(customerDto.addresses[0]).toMatchObject({ city: 'Fortaleza' });
		expect(sentSale(salesService).stores[0].customerId).toBe(NEW_CUSTOMER);
		expect(sentSale(salesService).stores[0].storeId).toBe(STORE);
	});

	it('never lets the sale look for an account by the typed email', async () => {
		const { service, salesService } = build();

		await service.create('atelie', '1.1.1.1', order());

		// With a customer on every store, the sale service skips its own lookup.
		expect(
			sentSale(salesService).stores.every((store: any) => !!store.customerId),
		).toBe(true);
		expect(sentSale(salesService).buyer.userId).toBeNull();
	});

	it.each([
		[
			'the customer cannot be created',
			{
				createCustomer: jest.fn().mockRejectedValue(
					Object.assign(
						new Error('Limit of 50 CUSTOMERS reached (currently 50).'),
						{
							response: {
								code: 'FEATURE_LIMIT_REACHED',
								limit: 50,
								current: 50,
							},
						},
					),
				),
			},
		],
		[
			'the sale cannot be created',
			{
				createManual: jest
					.fn()
					.mockRejectedValue(new Error('E11000 duplicate key { secret: 1 }')),
			},
		],
	])(
		'tells the visitor nothing about the inside when %s',
		async (_label, options) => {
			const { service } = build(options);

			const error: any = await service
				.create('atelie', '1.1.1.1', order())
				.catch((caught: unknown) => caught);

			expect(error).toBeInstanceOf(BadRequestException);
			expect(error.getResponse()).toEqual({
				code: 'SITE_ORDER_FAILED',
				message: 'The order could not be sent.',
			});
			expect(JSON.stringify(error.getResponse())).not.toMatch(
				/limit|current|E11000|secret/i,
			);
		},
	);

	it('counts the order against the limits only once it is valid for a live site', async () => {
		const { service, rateLimiter } = build();

		await service.create('atelie', '9.9.9.9', order());

		expect(rateLimiter.assertAllowed).toHaveBeenCalledWith('9.9.9.9', 'atelie');
	});

	it('does not count an order for a site that is not online', async () => {
		const { service, rateLimiter } = build({
			resolve: jest.fn().mockRejectedValue(new NotFoundException()),
		});

		await service.create('atelie', '9.9.9.9', order()).catch(() => undefined);

		expect(rateLimiter.assertAllowed).not.toHaveBeenCalled();
	});

	it('stops before anything is created when the limit refuses', async () => {
		const refused = new Error('429');
		const { service, salesService, customersService } = build({
			assertAllowed: jest.fn(() => {
				throw refused;
			}),
		});

		await expect(service.create('atelie', '1.1.1.1', order())).rejects.toBe(
			refused,
		);
		expect(customersService.create).not.toHaveBeenCalled();
		expect(salesService.createManual).not.toHaveBeenCalled();
	});

	it('refuses a site that is not online', async () => {
		const { service, salesService } = build({
			resolve: jest.fn().mockRejectedValue(new NotFoundException()),
		});

		await expect(
			service.create('atelie', '1.1.1.1', order()),
		).rejects.toBeInstanceOf(NotFoundException);
		expect(salesService.createManual).not.toHaveBeenCalled();
	});

	describe('what the bag of the site asks', () => {
		const fields = (patch: any) => ({
			fields: {
				EMAIL: 'REQUIRED',
				PHONE: 'REQUIRED',
				ADDRESS: 'REQUIRED',
				NOTE: 'OPTIONAL',
				...patch,
			},
		});

		const buyer = (patch: any) => ({
			buyer: { ...order().buyer, ...patch },
		});

		const missing = async (promise: Promise<unknown>): Promise<string[]> => {
			const error: any = await promise.catch((caught: unknown) => caught);

			expect(error).toBeInstanceOf(BadRequestException);
			expect(error.getResponse().code).toBe('SITE_ORDER_FIELDS_MISSING');

			return error.getResponse().fields;
		};

		it('refuses an order without what a site saved before the option needs', async () => {
			const { service, salesService, rateLimiter } = build();

			expect(
				await missing(
					service.create(
						'atelie',
						'1.1.1.1',
						order(buyer({ email: null, phoneNumber: ' ', address: null })),
					),
				),
			).toEqual(['EMAIL', 'PHONE', 'ADDRESS']);
			expect(salesService.createManual).not.toHaveBeenCalled();
			// Not a valid order: it does not use up the site's allowance.
			expect(rateLimiter.assertAllowed).not.toHaveBeenCalled();
		});

		it('refuses an order without a field the owner made required', async () => {
			const { service } = build({ checkout: fields({ NOTE: 'REQUIRED' }) });

			expect(
				await missing(
					service.create('atelie', '1.1.1.1', order({ note: '  ' })),
				),
			).toEqual(['NOTE']);
		});

		it('takes an order without the fields the owner made optional', async () => {
			const { service, salesService, customersService } = build({
				checkout: fields({
					EMAIL: 'OPTIONAL',
					PHONE: 'OPTIONAL',
					ADDRESS: 'OPTIONAL',
				}),
				createCustomer: jest
					.fn()
					.mockResolvedValue({ _id: NEW_CUSTOMER, email: null }),
			});

			await service.create(
				'atelie',
				'1.1.1.1',
				order(buyer({ email: null, phoneNumber: null, address: null })),
			);
			await afterInvite();

			const sale: any = sentSale(salesService);

			expect(sale.buyer.email).toBeNull();
			expect(sale.buyer.phoneNumber).toBeNull();
			expect(sale.buyer.address).toBeNull();
			// Nowhere to deliver to: the store hands it over.
			expect(sale.header.shipping).toBeNull();
			expect(sale.header.deliveryType).toBe(SalesEnum.DeliveryType.PICKUP);

			// No email to know the visitor by: a new customer, and no invite.
			expect(customersService.findByOwnerUserIdAndEmail).not.toHaveBeenCalled();
			expect(customersService.create.mock.calls[0][1]).toMatchObject({
				email: null,
				addresses: [],
				phoneNumbers: [],
			});
			expect(customersService.invite).not.toHaveBeenCalled();
		});

		it('keeps an optional field the visitor filled in', async () => {
			const { service, salesService } = build({
				checkout: fields({ EMAIL: 'OPTIONAL', ADDRESS: 'OPTIONAL' }),
			});

			await service.create('atelie', '1.1.1.1', order());

			const sale: any = sentSale(salesService);

			expect(sale.buyer.email).toBe('ana@x.com');
			expect(sale.header.shipping.address.city).toBe('Fortaleza');
			expect(sale.header.deliveryType).toBe(SalesEnum.DeliveryType.DELIVERY);
		});

		it('drops a field the site does not ask, even if it is sent', async () => {
			const { service, salesService, customersService } = build({
				checkout: fields({
					EMAIL: 'HIDDEN',
					PHONE: 'HIDDEN',
					ADDRESS: 'HIDDEN',
					NOTE: 'HIDDEN',
				}),
				createCustomer: jest
					.fn()
					.mockResolvedValue({ _id: NEW_CUSTOMER, email: null }),
			});

			await service.create('atelie', '1.1.1.1', order());

			const sale: any = sentSale(salesService);

			expect(sale.buyer.name).toBe('Ana Lima');
			expect(sale.buyer.email).toBeNull();
			expect(sale.buyer.phoneNumber).toBeNull();
			expect(sale.buyer.address).toBeNull();
			expect(sale.note).toBeNull();
			expect(customersService.findByOwnerUserIdAndEmail).not.toHaveBeenCalled();
		});
	});

	describe('discounts of the site', () => {
		const tenOffP1 = {
			_id: 'rule-1',
			name: 'Ten off',
			code: null,
			type: 'SIMPLE',
			valueType: 'PERCENTAGE',
			value: 10,
			productIds: [P1],
			minQuantity: null,
			isActive: true,
		};

		it('sends the sale without a discount when the site has no rule', async () => {
			const { service, salesService } = build();

			await service.create('atelie', '1.1.1.1', order());

			const sale: any = sentSale(salesService);

			expect(sale.totals).toMatchObject({
				subtotalAmount: 130,
				discount: null,
				totalFinalAmount: 130,
			});
			expect(sale.stores[0].totals.discount).toBeNull();
			expect(
				sale.stores[0].products.map((product: any) => product.discount),
			).toEqual([null, null]);
		});

		it('takes the rules of the site off the lines and the totals', async () => {
			const { service, salesService } = build({ discountRules: [tenOffP1] });

			await service.create('atelie', '1.1.1.1', order());

			const sale: any = sentSale(salesService);

			expect(
				sale.stores[0].products.map((product: any) => product.discount),
			).toEqual([{ distributedAmount: 10 }, null]);
			expect(sale.totals).toMatchObject({
				subtotalAmount: 130,
				discount: { distributed: { amount: 10, note: 'Ten off' } },
				totalFinalAmount: 120,
			});
			expect(sale.stores[0].totals).toMatchObject({
				subtotalAmount: 130,
				discount: { distributedAmount: 10 },
				totalFinalAmount: 120,
			});
		});
	});

	describe('a promo code typed in the cart', () => {
		const coded = {
			_id: 'rule-2',
			name: 'Summer',
			code: 'VERAO10',
			type: 'SIMPLE',
			valueType: 'PERCENTAGE',
			value: 10,
			productIds: [],
			minQuantity: null,
			isActive: true,
		};

		it('asks for the rules with the code, and takes its discount off', async () => {
			const { service, salesService, publicService } = build({
				promoCodeRules: [coded],
			});

			await service.create(
				'atelie',
				'1.1.1.1',
				order({ promoCode: ' verao10 ' }),
			);

			expect(publicService.findPromoCodeRules.mock.calls[0][2]).toBe('VERAO10');
			expect(sentSale(salesService).totals).toMatchObject({
				discount: { distributed: { amount: 13, note: 'Summer' } },
				totalFinalAmount: 117,
			});
		});

		it('refuses the order when the code is not valid anymore', async () => {
			const { service, salesService } = build();

			const error: any = await service
				.create('atelie', '1.1.1.1', order({ promoCode: 'VERAO10' }))
				.catch((caught: unknown) => caught);

			expect(error).toBeInstanceOf(BadRequestException);
			expect(error.getResponse().code).toBe('SITE_ORDER_PROMO_CODE_INVALID');
			expect(salesService.createManual).not.toHaveBeenCalled();
		});

		it('takes the code off the price the discounts of the products left', async () => {
			const tenOffP1 = {
				...coded,
				_id: 'd1',
				name: 'Ten off',
				code: null,
				productIds: [P1],
			};

			const { service, salesService } = build({
				discountRules: [tenOffP1],
				promoCodeRules: [coded],
			});

			await service.create(
				'atelie',
				'1.1.1.1',
				order({ promoCode: 'VERAO10' }),
			);

			// P1: 100 → 90 → 81; P2: 30 → 27. 10 of discount, 12 of the code.
			expect(sentSale(salesService).totals).toMatchObject({
				subtotalAmount: 130,
				discount: { distributed: { amount: 22, note: 'Ten off, Summer' } },
				totalFinalAmount: 108,
			});
		});
	});

	describe('shipping and tax', () => {
		const charging = { isShippingCharged: true, isTaxCharged: true };

		const shippingRule = (patch: any = {}): any => ({
			_id: 's1',
			name: 'Fortaleza',
			valueType: 'AMOUNT',
			value: 12,
			chargeMode: 'PER_SALE',
			freeFromAmount: null,
			productIds: [],
			storeIds: [],
			channels: [],
			region: {
				stateCodes: [],
				cities: ['Fortaleza'],
				zipStart: null,
				zipEnd: null,
				street: null,
			},
			isActive: true,
			updatedAt: '2026-01-01T00:00:00.000Z',
			...patch,
		});

		const taxRule: any = {
			_id: 't1',
			name: 'ICMS',
			valueType: 'PERCENTAGE',
			value: 10,
			chargeMode: 'PER_SALE',
			productIds: [],
			storeIds: [],
			channels: [],
			isActive: true,
		};

		it('charges neither on a site that has them switched off', async () => {
			const { service, salesService } = build({
				shippingRules: [shippingRule()],
				taxRules: [taxRule],
			});

			await service.create('atelie', '1.1.1.1', order());

			expect(sentSale(salesService).totals).toMatchObject({
				shipping: null,
				tax: null,
				totalFinalAmount: 130,
			});
		});

		it('adds the shipping and the tax of the rules to the sale and its store', async () => {
			const { service, salesService } = build({
				checkout: charging,
				shippingRules: [shippingRule()],
				taxRules: [taxRule],
			});

			// Whatever the browser says it costs is not read at all.
			await service.create(
				'atelie',
				'1.1.1.1',
				order({ shipping: 0, tax: 0, total: 1 } as any),
			);

			const sale: any = sentSale(salesService);

			// 2 x 50 + 30 = 130; shipping 12; tax 10% of 130 = 13.
			expect(sale.totals).toMatchObject({
				subtotalAmount: 130,
				shipping: { amount: 12, note: 'Fortaleza' },
				tax: { amount: 13, note: 'ICMS' },
				totalFinalAmount: 155,
			});
			expect(sale.stores[0].totals).toMatchObject({
				shipping: { amount: 12, note: 'Fortaleza' },
				tax: { amount: 13, note: 'ICMS' },
				totalFinalAmount: 155,
			});
		});

		it('refuses an address the store does not deliver to, and creates nothing', async () => {
			const { service, salesService, customersService } = build({
				checkout: charging,
				shippingRules: [
					shippingRule({
						region: { ...shippingRule().region, cities: ['Sobral'] },
					}),
				],
			});

			const error: any = await service
				.create('atelie', '1.1.1.1', order())
				.catch((caught: unknown) => caught);

			expect(error).toBeInstanceOf(BadRequestException);
			expect(error.getResponse().code).toBe('SITE_ORDER_NOT_DELIVERABLE');
			expect(salesService.createManual).not.toHaveBeenCalled();
			expect(customersService.create).not.toHaveBeenCalled();
		});
	});
});
