import {
	calculatePriceRules,
	normalizePromoCode,
} from './price-rules-calculator';
import {
	IPriceRule,
	IPriceRuleLine,
	IPriceRuleLineResult,
	IPriceRulesResult,
} from './price-rules.type';

export interface ISaleDiscountsParams {
	/** The discounts of the products: given without asking. */
	discounts: IPriceRule[];
	/** The promo codes: given only for the code that was typed. */
	promoCodes: IPriceRule[];
	lines: IPriceRuleLine[];
	typedCode?: string | null;
}

export interface ISaleDiscountsLine {
	discountAmount: number;
	promoCodeAmount: number;
	/** Both together: what comes off the line. */
	amount: number;
}

export interface ISaleDiscountsResult {
	/** `lines[i]` is the result of the line given at the same position. */
	lines: ISaleDiscountsLine[];
	discountAmount: number;
	promoCodeAmount: number;
	totalAmount: number;
	isCodeKnown: boolean;
	/** The rules that gave something: the discounts first, then the code. */
	names: string[];
}

const toCents = (amount: number): number => Math.round(amount * 100) / 100;

const namesOf = (result: IPriceRulesResult): string[] =>
	result.lines
		.filter((line: IPriceRuleLineResult) => line.amount > 0 && !!line.ruleName)
		.map((line: IPriceRuleLineResult) => line.ruleName ?? '');

/**
 * Everything that comes off a purchase. The discounts of the products come
 * first, the best one of each line; the promo code that was typed then comes
 * off the price they left, as the buyer sees it: 100 with 10% off is 90, and
 * a code of 20% takes 18 of it.
 */
export const calculateSaleDiscounts = ({
	discounts,
	promoCodes,
	lines,
	typedCode,
}: ISaleDiscountsParams): ISaleDiscountsResult => {
	const ofProducts: IPriceRulesResult = calculatePriceRules(
		// A discount of products is never waited for: it has no code to type.
		discounts.map((rule: IPriceRule) => ({ ...rule, code: null })),
		lines,
	);

	const discountedLines: IPriceRuleLine[] = lines.map(
		(line: IPriceRuleLine, index: number) => ({
			...line,
			price:
				line.quantity > 0
					? Math.max(
							line.price - ofProducts.lines[index].amount / line.quantity,
							0,
					  )
					: line.price,
		}),
	);

	const ofCode: IPriceRulesResult = calculatePriceRules(
		// A promo code is only ever given for its code.
		promoCodes.filter((rule: IPriceRule) => !!normalizePromoCode(rule.code)),
		discountedLines,
		typedCode,
	);

	return {
		lines: lines.map((_line: IPriceRuleLine, index: number) => ({
			discountAmount: ofProducts.lines[index].amount,
			promoCodeAmount: ofCode.lines[index].amount,
			amount: toCents(
				ofProducts.lines[index].amount + ofCode.lines[index].amount,
			),
		})),
		discountAmount: ofProducts.totalAmount,
		promoCodeAmount: ofCode.totalAmount,
		totalAmount: toCents(ofProducts.totalAmount + ofCode.totalAmount),
		isCodeKnown: ofCode.isCodeKnown,
		names: Array.from(new Set([...namesOf(ofProducts), ...namesOf(ofCode)])),
	};
};
