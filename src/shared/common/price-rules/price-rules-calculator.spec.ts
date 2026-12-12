import { calculatePriceRules } from './price-rules-calculator';
import PriceRulesEnum from './price-rules.enum';
import { IPriceRuleLine, IPriceRule } from './price-rules.type';

const A = 'product-a';
const B = 'product-b';

const rule = (overrides: Partial<IPriceRule>): IPriceRule => ({
	_id: 'rule-1',
	name: 'Rule',
	code: null,
	type: PriceRulesEnum.Type.SIMPLE,
	valueType: PriceRulesEnum.ValueType.PERCENTAGE,
	value: 10,
	productIds: [A],
	storeIds: [],
	minQuantity: null,
	isActive: true,
	...overrides,
});

const line = (
	productId: string,
	price: number,
	quantity: number,
): IPriceRuleLine => ({ productId, price, quantity });

const amounts = (rules: IPriceRule[], lines: IPriceRuleLine[]): number[] =>
	calculatePriceRules(rules, lines).lines.map((result) => result.amount);

describe('calculatePriceRules', () => {
	it('gives nothing when there are no rules', () => {
		const result = calculatePriceRules([], [line(A, 100, 2)]);

		expect(result.lines).toEqual([{ amount: 0, ruleId: null, ruleName: null }]);
		expect(result.totalAmount).toBe(0);
		expect(result.isCodeKnown).toBe(false);
	});

	describe('simple', () => {
		it('takes the percentage off every unit', () => {
			expect(amounts([rule({})], [line(A, 100, 2)])).toEqual([20]);
		});

		it('takes the amount off every unit', () => {
			const byAmount = rule({
				valueType: PriceRulesEnum.ValueType.AMOUNT,
				value: 15,
			});

			expect(amounts([byAmount], [line(A, 100, 2)])).toEqual([30]);
		});

		it('never takes more than the line is worth', () => {
			const tooBig = rule({
				valueType: PriceRulesEnum.ValueType.AMOUNT,
				value: 150,
			});

			expect(amounts([tooBig], [line(A, 100, 2)])).toEqual([200]);
		});
	});

	describe('quantity', () => {
		const fromThree = rule({
			type: PriceRulesEnum.Type.QUANTITY,
			minQuantity: 3,
		});

		it('waits for the quantity to be reached', () => {
			expect(amounts([fromThree], [line(A, 100, 2)])).toEqual([0]);
			expect(amounts([fromThree], [line(A, 100, 3)])).toEqual([30]);
		});

		it('adds up the lines of the same product', () => {
			expect(amounts([fromThree], [line(A, 100, 2), line(A, 50, 1)])).toEqual([
				20, 5,
			]);
		});
	});

	describe('combo', () => {
		const together = rule({
			type: PriceRulesEnum.Type.COMBO,
			productIds: [A, B],
		});

		it('discounts only the complete sets', () => {
			expect(amounts([together], [line(A, 100, 2), line(B, 50, 1)])).toEqual([
				10, 5,
			]);
		});

		it('gives nothing when a product of it is missing', () => {
			expect(amounts([together], [line(A, 100, 2)])).toEqual([0]);
		});

		it('splits an amount over the lines by what each is worth', () => {
			const byAmount = rule({
				type: PriceRulesEnum.Type.COMBO,
				productIds: [A, B],
				valueType: PriceRulesEnum.ValueType.AMOUNT,
				value: 30,
			});

			expect(amounts([byAmount], [line(A, 100, 1), line(B, 50, 1)])).toEqual([
				20, 10,
			]);
		});
	});

	describe('best rule of each line', () => {
		const combo = rule({
			_id: 'combo',
			name: 'Combo',
			type: PriceRulesEnum.Type.COMBO,
			productIds: [A, B],
		});

		const lines: IPriceRuleLine[] = [line(A, 100, 1), line(B, 50, 1)];

		it('keeps the combo when it gives more', () => {
			const small = rule({ _id: 'small', value: 5 });

			const result = calculatePriceRules([small, combo], lines);

			expect(result.lines).toEqual([
				{ amount: 10, ruleId: 'combo', ruleName: 'Combo' },
				{ amount: 5, ruleId: 'combo', ruleName: 'Combo' },
			]);
			expect(result.totalAmount).toBe(15);
		});

		it('lets one line take another rule while the other keeps the combo', () => {
			const big = rule({ _id: 'big', name: 'Big', value: 20 });

			const result = calculatePriceRules([combo, big], lines);

			expect(result.lines).toEqual([
				{ amount: 20, ruleId: 'big', ruleName: 'Big' },
				{ amount: 5, ruleId: 'combo', ruleName: 'Combo' },
			]);
			expect(result.totalAmount).toBe(25);
		});
	});

	it('ignores a rule that is off', () => {
		expect(amounts([rule({ isActive: false })], [line(A, 100, 1)])).toEqual([
			0,
		]);
	});

	it('ignores a rule of a product that is not in the cart', () => {
		expect(
			amounts([rule({ productIds: ['gone'] })], [line(A, 100, 1)]),
		).toEqual([0]);
	});

	it('rounds to cents', () => {
		const third = rule({ value: 33.333 });

		const result = calculatePriceRules(
			[third],
			[line(A, 10, 1), line(A, 10, 1)],
		);

		expect(result.lines.map((each) => each.amount)).toEqual([3.33, 3.33]);
		expect(result.totalAmount).toBe(6.66);
	});

	describe('a code that must be typed', () => {
		const coded = rule({ code: 'VERAO10' });

		it('gives nothing until the code is typed', () => {
			const result = calculatePriceRules([coded], [line(A, 100, 1)]);

			expect(result.totalAmount).toBe(0);
			expect(result.isCodeKnown).toBe(false);
		});

		it('gives the discount when the code is typed, in any case', () => {
			const result = calculatePriceRules(
				[coded],
				[line(A, 100, 1)],
				' verao10 ',
			);

			expect(result.totalAmount).toBe(10);
			expect(result.isCodeKnown).toBe(true);
		});

		it('says a wrong code is not known, and keeps the automatic rules', () => {
			const automatic = rule({ _id: 'auto', value: 5 });

			const result = calculatePriceRules(
				[coded, automatic],
				[line(A, 100, 1)],
				'OUTRO',
			);

			expect(result.totalAmount).toBe(5);
			expect(result.isCodeKnown).toBe(false);
		});

		it('does not know the code of a rule that is off', () => {
			const result = calculatePriceRules(
				[rule({ code: 'VERAO10', isActive: false })],
				[line(A, 100, 1)],
				'VERAO10',
			);

			expect(result.isCodeKnown).toBe(false);
		});
	});

	describe('without products: the whole purchase', () => {
		const lines: IPriceRuleLine[] = [line(A, 100, 1), line(B, 50, 2)];

		it('takes the percentage off every line', () => {
			expect(amounts([rule({ productIds: [] })], lines)).toEqual([10, 10]);
		});

		it('takes the amount once, split by what each line is worth', () => {
			const twentyOff = rule({
				productIds: [],
				valueType: PriceRulesEnum.ValueType.AMOUNT,
				value: 20,
			});

			expect(amounts([twentyOff], lines)).toEqual([10, 10]);
		});

		it('never takes more than the purchase is worth', () => {
			const tooBig = rule({
				productIds: [],
				valueType: PriceRulesEnum.ValueType.AMOUNT,
				value: 500,
			});

			expect(calculatePriceRules([tooBig], lines).totalAmount).toBe(200);
		});

		it('counts every unit of the purchase for a quantity rule', () => {
			const fromThree = rule({
				productIds: [],
				type: PriceRulesEnum.Type.QUANTITY,
				minQuantity: 3,
			});

			expect(amounts([fromThree], [line(A, 100, 1), line(B, 50, 1)])).toEqual([
				0, 0,
			]);
			expect(amounts([fromThree], lines)).toEqual([10, 10]);
		});

		it('is not a combo: a combo needs its products', () => {
			const combo = rule({ productIds: [], type: PriceRulesEnum.Type.COMBO });

			expect(amounts([combo], lines)).toEqual([0, 0]);
		});
	});

	describe('of some stores', () => {
		const inStore = (
			storeId: string,
			productId: string,
			price: number,
			quantity: number,
		): IPriceRuleLine => ({ ...line(productId, price, quantity), storeId });

		const lines: IPriceRuleLine[] = [
			inStore('store-1', A, 100, 1),
			inStore('store-2', A, 100, 1),
		];

		it('gives the discount only on the lines of its stores', () => {
			expect(amounts([rule({ storeIds: ['store-1'] })], lines)).toEqual([
				10, 0,
			]);
		});

		it('is valid everywhere when it has no stores', () => {
			expect(amounts([rule({})], lines)).toEqual([10, 10]);
		});

		it('counts only the units of its stores for a quantity', () => {
			const fromTwo = rule({
				storeIds: ['store-1'],
				type: PriceRulesEnum.Type.QUANTITY,
				minQuantity: 2,
			});

			expect(amounts([fromTwo], lines)).toEqual([0, 0]);
		});

		it('shares an amount of the purchase among its stores only', () => {
			const twentyOff = rule({
				storeIds: ['store-2'],
				productIds: [],
				valueType: PriceRulesEnum.ValueType.AMOUNT,
				value: 20,
			});

			expect(amounts([twentyOff], lines)).toEqual([0, 20]);
		});

		it('knows its code even with no line of its stores', () => {
			const result = calculatePriceRules(
				[rule({ code: 'LOJA1', storeIds: ['other'] })],
				lines,
				'LOJA1',
			);

			expect(result.totalAmount).toBe(0);
			expect(result.isCodeKnown).toBe(true);
		});
	});
});
