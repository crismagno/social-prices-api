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
});
