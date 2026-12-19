import ChargeRulesEnum from './charge-rules.enum';
import {
	IChargeAddress,
	IChargeLine,
	IShippingRule,
} from './charge-rules.type';
import { calculateShipping, normalizeText } from './shipping-calculator';

const { Channel, ChargeMode, ShippingValueType } = ChargeRulesEnum;

const rule = (overrides: Partial<IShippingRule> = {}): IShippingRule => ({
	_id: 'r1',
	name: 'General',
	valueType: ShippingValueType.AMOUNT,
	value: 15,
	chargeMode: ChargeMode.PER_SALE,
	freeFromAmount: null,
	productIds: [],
	storeIds: [],
	channels: [],
	isActive: true,
	updatedAt: '2026-01-01T00:00:00.000Z',
	...overrides,
	region: {
		stateCodes: [],
		cities: [],
		zipStart: null,
		zipEnd: null,
		street: null,
		...(overrides.region ?? {}),
	},
});

const line = (overrides: Partial<IChargeLine> = {}): IChargeLine => ({
	productId: 'shirt',
	storeId: 's1',
	price: 50,
	quantity: 1,
	discount: 0,
	...overrides,
});

const campinas: IChargeAddress = {
	stateCode: 'SP',
	city: 'Campinas',
	zip: '13010-000',
	street: 'Rua das Flôres, 120',
};

const shipping = (
	rules: IShippingRule[],
	lines: IChargeLine[] = [line()],
	extra: Partial<Parameters<typeof calculateShipping>[0]> = {},
) =>
	calculateShipping({
		rules,
		lines,
		address: campinas,
		channel: Channel.MANUAL,
		isDelivery: true,
		...extra,
	});

describe('calculateShipping', () => {
	it('charges nothing on a pickup', () => {
		expect(shipping([rule()], [line()], { isDelivery: false })).toEqual({
			amount: 0,
			names: [],
			isDeliverable: true,
		});
	});

	it('cannot deliver without an address', () => {
		expect(shipping([rule()], [line()], { address: null })).toEqual({
			amount: 0,
			names: [],
			isDeliverable: false,
		});
	});

	it('charges a general rule once per sale', () => {
		expect(shipping([rule()], [line({ quantity: 3 })])).toEqual({
			amount: 15,
			names: ['General'],
			isDeliverable: true,
		});
	});

	it('gives a line the rule that names its product', () => {
		const fridge = rule({
			_id: 'r2',
			name: 'Fridge',
			value: 80,
			productIds: ['fridge'],
		});

		expect(shipping([rule(), fridge], [line({ productId: 'fridge' })])).toEqual(
			{ amount: 80, names: ['Fridge'], isDeliverable: true },
		);
	});

	it('adds the rules the lines used, per sale and per unit', () => {
		const fridge = rule({
			_id: 'r2',
			name: 'Fridge',
			value: 80,
			chargeMode: ChargeMode.PER_UNIT,
			productIds: ['fridge'],
		});

		expect(
			shipping(
				[rule(), fridge],
				[line(), line({ productId: 'fridge', quantity: 2 })],
			),
		).toEqual({
			amount: 175,
			names: ['General', 'Fridge'],
			isDeliverable: true,
		});
	});

	it('prefers the narrower region: street, zip, city, state, anywhere', () => {
		const anywhere = rule({ _id: 'a', name: 'Anywhere', value: 50 });
		const state = rule({
			_id: 'b',
			name: 'State',
			value: 40,
			region: { stateCodes: ['SP'] } as any,
		});
		const city = rule({
			_id: 'c',
			name: 'City',
			value: 30,
			region: { cities: ['Campinas'] } as any,
		});
		const zip = rule({
			_id: 'd',
			name: 'Zip',
			value: 20,
			region: { zipStart: '13000000', zipEnd: '13099999' } as any,
		});
		const street = rule({
			_id: 'e',
			name: 'Street',
			value: 10,
			region: { cities: ['Campinas'], street: 'Rua das Flores' } as any,
		});

		expect(shipping([anywhere, state]).names).toEqual(['State']);
		expect(shipping([anywhere, state, city]).names).toEqual(['City']);
		expect(shipping([anywhere, state, city, zip]).names).toEqual(['Zip']);
		expect(shipping([anywhere, state, city, zip, street]).names).toEqual([
			'Street',
		]);
	});

	it('prefers the rule of the store, then the one changed last', () => {
		const ofStore = rule({ _id: 'b', name: 'Store', storeIds: ['s1'] });
		const newer = rule({
			_id: 'c',
			name: 'Newer',
			updatedAt: '2026-06-01T00:00:00.000Z',
		});

		expect(shipping([rule(), ofStore]).names).toEqual(['Store']);
		expect(shipping([rule(), newer]).names).toEqual(['Newer']);
	});

	it('takes a percentage of what the lines cost after the discount', () => {
		const percent = rule({
			valueType: ShippingValueType.PERCENTAGE,
			value: 10,
		});

		expect(
			shipping([percent], [line({ price: 200, discount: 50 })]).amount,
		).toBe(15);
		expect(
			shipping([percent], [line({ price: 200, discount: 200 })]).amount,
		).toBe(0);
		expect(
			shipping([percent], [line({ price: 200, discount: 300 })]).amount,
		).toBe(0);
	});

	it('frees only the lines of a free rule', () => {
		const free = rule({
			_id: 'f',
			name: 'Free shirt',
			valueType: ShippingValueType.FREE,
			value: 0,
			productIds: ['shirt'],
		});
		const fridge = rule({
			_id: 'r2',
			name: 'Fridge',
			value: 80,
			productIds: ['fridge'],
		});

		expect(
			shipping([free, fridge], [line(), line({ productId: 'fridge' })]),
		).toEqual({
			amount: 80,
			names: ['Free shirt', 'Fridge'],
			isDeliverable: true,
		});
	});

	it('goes free once its lines reach the amount set', () => {
		const freeFrom = rule({ freeFromAmount: 100 });

		expect(shipping([freeFrom], [line({ price: 100 })]).amount).toBe(0);
		expect(shipping([freeFrom], [line({ price: 99 })]).amount).toBe(15);
		expect(
			shipping([freeFrom], [line({ price: 120, discount: 30 })]).amount,
		).toBe(15);
	});

	it('ignores rules of another channel, another store or switched off', () => {
		const result = { amount: 0, names: [], isDeliverable: false };

		expect(shipping([rule({ channels: [Channel.SITE] })])).toEqual(result);
		expect(shipping([rule({ storeIds: ['other'] })])).toEqual(result);
		expect(shipping([rule({ isActive: false })])).toEqual(result);
		expect(
			shipping([rule({ channels: [Channel.SITE] })], [line()], {
				channel: Channel.SITE,
			}).amount,
		).toBe(15);
	});

	it('cannot deliver when one line has no rule, and charges nothing', () => {
		const fridge = rule({ productIds: ['fridge'], value: 80 });

		expect(shipping([fridge], [line(), line({ productId: 'fridge' })])).toEqual(
			{
				amount: 0,
				names: [],
				isDeliverable: false,
			},
		);
	});

	it('reads the address whatever its accents, case and spaces', () => {
		const city = rule({ region: { cities: ['São Paulo'] } as any });

		expect(
			shipping([city], [line()], {
				address: { ...campinas, city: '  sao  paulo ' },
			}).isDeliverable,
		).toBe(true);
		expect(normalizeText(' São   PAULO ')).toBe('sao paulo');
	});

	it('reads a zip with or without its dash', () => {
		const zip = rule({
			region: { zipStart: '13000-000', zipEnd: '13099-999' } as any,
		});

		expect(shipping([zip]).isDeliverable).toBe(true);
		expect(
			shipping([zip], [line()], { address: { ...campinas, zip: '13100000' } })
				.isDeliverable,
		).toBe(false);
		expect(
			shipping([zip], [line()], { address: { ...campinas, zip: null } })
				.isDeliverable,
		).toBe(false);
	});

	it('does not match a state rule from another state', () => {
		const state = rule({ region: { stateCodes: ['RJ'] } as any });

		expect(shipping([state]).isDeliverable).toBe(false);
	});

	it('has nothing to deliver in an empty cart', () => {
		expect(shipping([rule()], [])).toEqual({
			amount: 0,
			names: [],
			isDeliverable: true,
		});
	});

	it('delivers only to the countries a rule names', () => {
		const params = (countryCode: string | null): any => ({
			rules: [
				{
					_id: 'br',
					name: 'Brazil',
					valueType: ShippingValueType.AMOUNT,
					value: 10,
					chargeMode: ChargeMode.PER_SALE,
					freeFromAmount: null,
					productIds: [],
					storeIds: [],
					channels: [],
					region: {
						countryCodes: ['BR'],
						stateCodes: [],
						cities: [],
						zipStart: null,
						zipEnd: null,
						street: null,
					},
					isActive: true,
					updatedAt: '2026-01-01T00:00:00.000Z',
				},
			],
			lines: [{ productId: 'p', price: 10, quantity: 1, discount: 0 }],
			address: {
				countryCode,
				stateCode: 'SP',
				city: 'X',
				zip: '1',
				street: 'A',
			},
			channel: Channel.MANUAL,
			isDelivery: true,
		});

		expect(calculateShipping(params('br')).amount).toBe(10);
		expect(calculateShipping(params('US')).isDeliverable).toBe(false);
	});

	describe('by date', () => {
		const now = new Date('2026-06-15T12:00:00.000Z');

		const shipping = (rules: IShippingRule[]) =>
			calculateShipping({
				rules,
				lines: [line()],
				address: campinas,
				channel: Channel.MANUAL,
				isDelivery: true,
				now,
			});

		it('uses a rule with no dates forever', () => {
			expect(shipping([rule({ startAt: null, expireAt: null })]).amount).toBe(
				15,
			);
		});

		it('does not deliver by a rule that has not started or has expired', () => {
			expect(
				shipping([rule({ startAt: '2026-06-15T12:00:01.000Z' })]).isDeliverable,
			).toBe(false);
			expect(
				shipping([rule({ expireAt: '2026-06-15T11:59:59.000Z' })])
					.isDeliverable,
			).toBe(false);
		});

		it('falls back to the rule that is current', () => {
			const promotion = rule({
				_id: 'promo',
				name: 'Free in May',
				valueType: ShippingValueType.FREE,
				value: 0,
				productIds: ['shirt'],
				startAt: '2026-05-01T00:00:00.000Z',
				expireAt: '2026-05-31T23:59:59.000Z',
			});

			expect(shipping([promotion, rule()])).toEqual({
				amount: 15,
				names: ['General'],
				isDeliverable: true,
			});
		});
	});
});
