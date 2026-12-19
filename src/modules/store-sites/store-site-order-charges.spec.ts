import { BadRequestException } from '@nestjs/common';

import ChargeRulesEnum from '../../shared/common/charge-rules/charge-rules.enum';
import {
	IShippingRule,
	ITaxRule,
} from '../../shared/common/charge-rules/charge-rules.type';
import { siteOrderChargesOf } from './store-site-order-charges';

const { ChargeMode, ShippingValueType, TaxValueType } = ChargeRulesEnum;

const shippingRule = (
	overrides: Partial<IShippingRule> = {},
): IShippingRule => ({
	_id: 's1',
	name: 'Campinas',
	valueType: ShippingValueType.AMOUNT,
	value: 20,
	chargeMode: ChargeMode.PER_SALE,
	freeFromAmount: null,
	productIds: [],
	storeIds: [],
	channels: [],
	region: {
		stateCodes: [],
		cities: ['Campinas'],
		zipStart: null,
		zipEnd: null,
		street: null,
	},
	isActive: true,
	updatedAt: '2026-01-01T00:00:00.000Z',
	...overrides,
});

const taxRule = (overrides: Partial<ITaxRule> = {}): ITaxRule => ({
	_id: 't1',
	name: 'ICMS',
	valueType: TaxValueType.PERCENTAGE,
	value: 10,
	chargeMode: ChargeMode.PER_SALE,
	productIds: [],
	storeIds: [],
	channels: [],
	isActive: true,
	...overrides,
});

const address = (city: string = 'Campinas'): any => ({
	address1: 'Rua das Flores, 120',
	city,
	state: { code: 'SP', name: 'São Paulo' },
	zip: '13010-000',
});

const lines = [
	{ productId: 'p1', storeId: 'store', price: 100, quantity: 1, discount: 20 },
];

const charges = (overrides: any = {}) =>
	siteOrderChargesOf({
		checkout: { isShippingCharged: true, isTaxCharged: true },
		shippingRules: [shippingRule()],
		taxRules: [taxRule()],
		lines,
		address: address(),
		...overrides,
	});

describe('siteOrderChargesOf', () => {
	it('charges the shipping and the tax of the rules, named in their notes', () => {
		expect(charges()).toEqual({
			shipping: { amount: 20, note: 'Campinas' },
			tax: { amount: 8, note: 'ICMS' },
		});
	});

	it('charges neither on a site that has them switched off', () => {
		expect(
			charges({ checkout: { isShippingCharged: false, isTaxCharged: false } }),
		).toEqual({ shipping: null, tax: null });
	});

	it('refuses an address no rule delivers to', () => {
		expect.assertions(2);

		try {
			charges({ address: address('Manaus') });
		} catch (error: any) {
			expect(error).toBeInstanceOf(BadRequestException);
			expect(error.getResponse().code).toBe('SITE_ORDER_NOT_DELIVERABLE');
		}
	});

	it('delivers anywhere when shipping is not charged', () => {
		expect(
			charges({
				checkout: { isShippingCharged: false, isTaxCharged: true },
				address: address('Manaus'),
			}),
		).toEqual({ shipping: null, tax: { amount: 8, note: 'ICMS' } });
	});

	it('charges no shipping on an order with no address: it is picked up', () => {
		expect(charges({ address: null }).shipping).toBeNull();
	});

	it('keeps a free shipping as a shipping of zero, with its rule', () => {
		expect(
			charges({
				shippingRules: [
					shippingRule({ valueType: ShippingValueType.FREE, value: 0 }),
				],
			}).shipping,
		).toEqual({ amount: 0, note: 'Campinas' });
	});

	it('stores no tax when no rule charges any', () => {
		expect(charges({ taxRules: [] }).tax).toBeNull();
	});

	describe('tax by address', () => {
		const inRegion = (stateCode: string, value: number): ITaxRule =>
			taxRule({
				_id: stateCode,
				name: `ICMS ${stateCode}`,
				value,
				region: {
					countryCodes: ['BR'],
					stateCodes: [stateCode],
					cities: [],
					zipStart: null,
					zipEnd: null,
					street: null,
				},
			});

		const rules = [inRegion('SP', 10), inRegion('CE', 20)];

		const storeAddress: any = {
			...address('Fortaleza'),
			state: { code: 'CE', name: 'Ceará' },
			country: { code: 'BR', name: 'Brasil' },
		};

		it('taxes a delivery by where it goes', () => {
			expect(
				charges({
					taxRules: rules,
					address: { ...address(), country: { code: 'BR', name: 'Brasil' } },
					storeAddress,
				}).tax,
			).toEqual({ amount: 8, note: 'ICMS SP' });
		});

		it('taxes an order that is picked up by where the store is', () => {
			expect(
				charges({ taxRules: rules, address: null, storeAddress }).tax,
			).toEqual({ amount: 16, note: 'ICMS CE' });
		});

		it('charges only the rules of anywhere when no address is known', () => {
			expect(
				charges({ taxRules: [...rules, taxRule()], address: null }).tax,
			).toEqual({ amount: 8, note: 'ICMS' });
		});
	});
});
