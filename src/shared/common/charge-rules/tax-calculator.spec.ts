import ChargeRulesEnum from './charge-rules.enum';
import { IChargeLine, ITaxRule } from './charge-rules.type';
import { calculateTax } from './tax-calculator';

const { Channel, ChargeMode, TaxValueType } = ChargeRulesEnum;

const rule = (overrides: Partial<ITaxRule> = {}): ITaxRule => ({
	_id: 'general',
	name: 'General',
	valueType: TaxValueType.PERCENTAGE,
	value: 5,
	chargeMode: ChargeMode.PER_SALE,
	productIds: [],
	storeIds: [],
	channels: [],
	isActive: true,
	...overrides,
});

const line = (overrides: Partial<IChargeLine> = {}): IChargeLine => ({
	productId: 'drink',
	storeId: 's1',
	price: 100,
	quantity: 1,
	discount: 0,
	...overrides,
});

const tax = (
	rules: ITaxRule[],
	lines: IChargeLine[] = [line()],
	channel: ChargeRulesEnum.Channel = Channel.MANUAL,
) => calculateTax({ rules, lines, channel });

describe('calculateTax', () => {
	it('adds up every rule that fits a line', () => {
		const ofDrinks = rule({
			_id: 'drinks',
			name: 'Drinks',
			value: 10,
			productIds: ['drink'],
		});

		expect(tax([rule(), ofDrinks])).toEqual({
			amount: 15,
			names: ['General', 'Drinks'],
		});
	});

	it('takes a percentage of the price after the discount', () => {
		expect(tax([rule({ value: 10 })], [line({ discount: 20 })]).amount).toBe(8);
		expect(tax([rule({ value: 10 })], [line({ discount: 100 })])).toEqual({
			amount: 0,
			names: [],
		});
		expect(tax([rule({ value: 10 })], [line({ discount: 150 })]).amount).toBe(
			0,
		);
	});

	it('charges nothing on a line that is exempt, and still charges the others', () => {
		const exempt = rule({
			_id: 'exempt',
			name: 'Exempt',
			valueType: TaxValueType.EXEMPT,
			value: 0,
			productIds: ['book'],
		});

		expect(
			tax(
				[rule({ value: 10 }), exempt],
				[line({ productId: 'book' }), line({ price: 50 })],
			),
		).toEqual({ amount: 5, names: ['General'] });
	});

	it('charges a fixed amount per unit', () => {
		const perUnit = rule({
			valueType: TaxValueType.AMOUNT,
			value: 2,
			chargeMode: ChargeMode.PER_UNIT,
		});

		expect(tax([perUnit], [line({ quantity: 3 })]).amount).toBe(6);
	});

	it('charges a fixed amount per sale once, however many lines it fits', () => {
		const perSale = rule({ valueType: TaxValueType.AMOUNT, value: 7 });

		expect(
			tax([perSale], [line({ quantity: 3 }), line({ productId: 'other' })])
				.amount,
		).toBe(7);
	});

	it('does not charge a per sale amount when every line it fits is exempt', () => {
		const perSale = rule({ valueType: TaxValueType.AMOUNT, value: 7 });
		const exempt = rule({
			_id: 'exempt',
			valueType: TaxValueType.EXEMPT,
			value: 0,
		});

		expect(tax([perSale, exempt])).toEqual({ amount: 0, names: [] });
	});

	it('ignores rules of another channel, another store or switched off', () => {
		const nothing = { amount: 0, names: [] };

		expect(tax([rule({ channels: [Channel.SITE] })])).toEqual(nothing);
		expect(tax([rule({ storeIds: ['other'] })])).toEqual(nothing);
		expect(tax([rule({ isActive: false })])).toEqual(nothing);
		expect(tax([rule({ productIds: ['other'] })])).toEqual(nothing);
		expect(
			tax([rule({ channels: [Channel.SITE] })], [line()], Channel.SITE).amount,
		).toBe(5);
	});

	it('charges nothing with no rules or no lines', () => {
		expect(tax([])).toEqual({ amount: 0, names: [] });
		expect(tax([rule()], [])).toEqual({ amount: 0, names: [] });
	});

	it('rounds the total to cents', () => {
		expect(tax([rule({ value: 7.5 })], [line({ price: 9.99 })]).amount).toBe(
			0.75,
		);
	});

	describe('by address', () => {
		const region = (overrides: any = {}): any => ({
			countryCodes: [],
			stateCodes: [],
			cities: [],
			zipStart: null,
			zipEnd: null,
			street: null,
			...overrides,
		});

		const address = (overrides: any = {}): any => ({
			countryCode: 'BR',
			stateCode: 'SP',
			city: 'São Paulo',
			zip: '01310-100',
			street: 'Av. Paulista, 1000',
			...overrides,
		});

		const ofSp = rule({
			_id: 'sp',
			name: 'ICMS SP',
			value: 18,
			region: region({ stateCodes: ['SP'] }),
		});

		const ofCe = rule({
			_id: 'ce',
			name: 'ICMS CE',
			value: 12,
			region: region({ stateCodes: ['CE'] }),
		});

		const taxAt = (rules: ITaxRule[], params: any = {}) =>
			calculateTax({
				rules,
				lines: [line()],
				channel: Channel.MANUAL,
				...params,
			});

		it('charges only the rules of where the sale is delivered', () => {
			expect(taxAt([ofSp, ofCe], { address: address() })).toEqual({
				amount: 18,
				names: ['ICMS SP'],
			});
		});

		it('adds a rule of anywhere to the one of the address', () => {
			expect(taxAt([rule(), ofSp], { address: address() }).amount).toBe(23);
		});

		it('fits a country, a city whatever its accents, and a range of zip codes', () => {
			const rules = [
				rule({ _id: 'a', value: 1, region: region({ countryCodes: ['BR'] }) }),
				rule({ _id: 'b', value: 2, region: region({ cities: ['sao paulo'] }) }),
				rule({
					_id: 'c',
					value: 4,
					region: region({ zipStart: '01000000', zipEnd: '01999999' }),
				}),
				rule({ _id: 'd', value: 8, region: region({ countryCodes: ['US'] }) }),
				rule({ _id: 'e', value: 16, region: region({ cities: ['Campinas'] }) }),
				rule({
					_id: 'f',
					value: 32,
					region: region({ zipStart: '02000000', zipEnd: '02999999' }),
				}),
			];

			expect(taxAt(rules, { address: address() }).amount).toBe(7);
		});

		it('charges a pickup by the address of the store of each line', () => {
			expect(
				taxAt([ofSp, ofCe], {
					address: null,
					storeAddresses: { s1: address({ stateCode: 'CE' }) },
				}),
			).toEqual({ amount: 12, names: ['ICMS CE'] });
		});

		it('charges a delivery by where it goes, not by the store', () => {
			expect(
				taxAt([ofSp, ofCe], {
					address: address(),
					storeAddresses: { s1: address({ stateCode: 'CE' }) },
				}).names,
			).toEqual(['ICMS SP']);
		});

		it('leaves out the rules of an address when none is known', () => {
			expect(taxAt([rule(), ofSp])).toEqual({ amount: 5, names: ['General'] });
		});

		it('exempts a product only where its exemption is valid', () => {
			const exemptInCe = rule({
				_id: 'x',
				valueType: TaxValueType.EXEMPT,
				value: 0,
				region: region({ stateCodes: ['CE'] }),
			});

			expect(taxAt([rule(), exemptInCe], { address: address() }).amount).toBe(
				5,
			);
			expect(
				taxAt([rule(), exemptInCe], {
					address: address({ stateCode: 'CE' }),
				}).amount,
			).toBe(0);
		});

		it('reads a rule saved before regions as one of anywhere', () => {
			expect(
				taxAt([rule({ region: undefined })], { address: address() }).amount,
			).toBe(5);
		});
	});

	describe('by date', () => {
		const now = new Date('2026-06-15T12:00:00.000Z');

		const at = (overrides: Partial<ITaxRule>) =>
			calculateTax({
				rules: [rule(overrides)],
				lines: [line()],
				channel: Channel.MANUAL,
				now,
			}).amount;

		it('charges a rule with no dates forever', () => {
			expect(at({})).toBe(5);
			expect(at({ startAt: null, expireAt: null })).toBe(5);
		});

		it('charges a rule only from when it starts', () => {
			expect(at({ startAt: '2026-06-15T12:00:00.000Z' })).toBe(5);
			expect(at({ startAt: '2026-06-15T12:00:01.000Z' })).toBe(0);
		});

		it('charges a rule only until it expires', () => {
			expect(at({ expireAt: '2026-06-15T12:00:00.000Z' })).toBe(5);
			expect(at({ expireAt: '2026-06-15T11:59:59.000Z' })).toBe(0);
		});

		it('exempts only while the exemption is valid', () => {
			const exemption = rule({
				_id: 'x',
				valueType: TaxValueType.EXEMPT,
				value: 0,
				expireAt: '2026-01-01T00:00:00.000Z',
			});

			expect(
				calculateTax({
					rules: [rule(), exemption],
					lines: [line()],
					channel: Channel.MANUAL,
					now,
				}).amount,
			).toBe(5);
		});
	});

	describe('exempt from an amount', () => {
		it('charges nothing once the products of the rule reach the amount', () => {
			const capped = rule({ exemptFromAmount: 200 });

			expect(tax([capped], [line({ price: 199.99 })]).amount).toBe(10);
			expect(tax([capped], [line({ price: 200 })])).toEqual({
				amount: 0,
				names: [],
			});
		});

		it('counts only the products of the rule, after their discounts', () => {
			const ofDrinks = rule({ productIds: ['drink'], exemptFromAmount: 200 });

			// 150 of drinks and 100 of something else: the drinks do not reach 200.
			expect(
				tax(
					[ofDrinks],
					[line({ price: 150 }), line({ productId: 'food', price: 100 })],
				).amount,
			).toBe(7.5);

			// 220 of drinks with 30 off: 190, still under.
			expect(tax([ofDrinks], [line({ price: 220, discount: 30 })]).amount).toBe(
				9.5,
			);
		});

		it('leaves the other rules charging', () => {
			expect(
				tax(
					[
						rule({ _id: 'a', name: 'A', exemptFromAmount: 100 }),
						rule({ _id: 'b', name: 'B', value: 2 }),
					],
					[line()],
				),
			).toEqual({ amount: 2, names: ['B'] });
		});

		it('never exempts with no amount set', () => {
			expect(
				tax([rule({ exemptFromAmount: null })], [line({ price: 9999 })]).amount,
			).toBeGreaterThan(0);
		});
	});
});
