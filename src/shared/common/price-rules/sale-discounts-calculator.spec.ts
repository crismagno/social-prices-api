import PriceRulesEnum from './price-rules.enum';
import { IPriceRule, IPriceRuleLine } from './price-rules.type';
import { calculateSaleDiscounts } from './sale-discounts-calculator';

const A = 'product-a';
const B = 'product-b';

const rule = (overrides: Partial<IPriceRule>): IPriceRule => ({
	_id: 'rule',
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

const tenOffA = rule({ _id: 'discount', name: 'Shirts' });

const twentyWithCode = rule({
	_id: 'promo',
	name: 'Summer',
	code: 'VERAO20',
	value: 20,
	productIds: [],
});

const lines: IPriceRuleLine[] = [{ productId: A, price: 100, quantity: 1 }];

describe('calculateSaleDiscounts', () => {
	it('gives only the discount of the product while no code is typed', () => {
		const result = calculateSaleDiscounts({
			discounts: [tenOffA],
			promoCodes: [twentyWithCode],
			lines,
		});

		expect(result).toMatchObject({
			discountAmount: 10,
			promoCodeAmount: 0,
			totalAmount: 10,
			isCodeKnown: false,
			names: ['Shirts'],
		});
	});

	it('takes the promo code off the price the discount left', () => {
		const result = calculateSaleDiscounts({
			discounts: [tenOffA],
			promoCodes: [twentyWithCode],
			lines,
			typedCode: 'verao20',
		});

		// 100 → 90 by the discount → 72 by the code.
		expect(result).toMatchObject({
			discountAmount: 10,
			promoCodeAmount: 18,
			totalAmount: 28,
			isCodeKnown: true,
			names: ['Shirts', 'Summer'],
		});
		expect(result.lines).toEqual([
			{ discountAmount: 10, promoCodeAmount: 18, amount: 28 },
		]);
	});

	it('takes the promo code off the full price of a line with no discount', () => {
		const result = calculateSaleDiscounts({
			discounts: [tenOffA],
			promoCodes: [twentyWithCode],
			lines: [...lines, { productId: B, price: 50, quantity: 2 }],
			typedCode: 'VERAO20',
		});

		expect(result.lines).toEqual([
			{ discountAmount: 10, promoCodeAmount: 18, amount: 28 },
			{ discountAmount: 0, promoCodeAmount: 20, amount: 20 },
		]);
		expect(result.totalAmount).toBe(48);
	});

	it('never gives a promo code that has no code', () => {
		const result = calculateSaleDiscounts({
			discounts: [],
			promoCodes: [rule({ code: null })],
			lines,
		});

		expect(result.totalAmount).toBe(0);
	});

	it('gives a discount of products without asking for a code', () => {
		const result = calculateSaleDiscounts({
			discounts: [rule({ code: 'LEFTOVER' })],
			promoCodes: [],
			lines,
		});

		expect(result.discountAmount).toBe(10);
	});

	it('never takes more than the line is worth', () => {
		const result = calculateSaleDiscounts({
			discounts: [rule({ value: 100 })],
			promoCodes: [twentyWithCode],
			lines,
			typedCode: 'VERAO20',
		});

		expect(result).toMatchObject({
			discountAmount: 100,
			promoCodeAmount: 0,
			totalAmount: 100,
		});
	});
});
