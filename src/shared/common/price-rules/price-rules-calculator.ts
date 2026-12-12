import PriceRulesEnum from './price-rules.enum';
import {
	IPriceRuleLine,
	IPriceRuleLineResult,
	IPriceRule,
	IPriceRulesResult,
} from './price-rules.type';

const toCents = (amount: number): number => Math.round(amount * 100) / 100;

/** A code as it is kept and compared: no spaces around it, upper case. */
export const normalizePromoCode = (code: unknown): string =>
	String(code ?? '')
		.trim()
		.toUpperCase();

const quantityByProduct = (lines: IPriceRuleLine[]): Map<string, number> => {
	const quantities: Map<string, number> = new Map();

	for (const line of lines) {
		const productId: string = String(line.productId);

		quantities.set(productId, (quantities.get(productId) ?? 0) + line.quantity);
	}

	return quantities;
};

/** Shares an amount over the lines by what each one is worth. */
const splitByWorth = (amount: number, worths: number[]): number[] => {
	const total: number = worths.reduce(
		(sum: number, worth: number) => sum + worth,
		0,
	);

	if (total <= 0) {
		return worths.map(() => 0);
	}

	const capped: number = Math.min(Math.max(amount, 0), total);

	return worths.map((worth: number) => (capped * worth) / total);
};

/** What the rule takes off each unit of a line, never more than its price. */
const offEachUnit = (rule: IPriceRule, price: number): number => {
	const off: number =
		rule.valueType === PriceRulesEnum.ValueType.PERCENTAGE
			? (price * rule.value) / 100
			: rule.value;

	return Math.min(Math.max(off, 0), price);
};

/** A rule of some products: the same discount on every unit of their lines. */
const amountsOfProducts = (
	rule: IPriceRule,
	lines: IPriceRuleLine[],
	productIds: Set<string>,
): number[] => {
	const quantities: Map<string, number> = quantityByProduct(lines);

	const minQuantity: number =
		rule.type === PriceRulesEnum.Type.QUANTITY ? rule.minQuantity ?? 1 : 1;

	return lines.map((line: IPriceRuleLine) => {
		const productId: string = String(line.productId);

		const isReached: boolean =
			productIds.has(productId) &&
			(quantities.get(productId) ?? 0) >= minQuantity;

		return isReached ? offEachUnit(rule, line.price) * line.quantity : 0;
	});
};

/**
 * A rule with no products is of the whole purchase: a percentage comes off
 * every line, an amount comes off once, and a quantity counts every unit.
 */
const amountsOfPurchase = (
	rule: IPriceRule,
	lines: IPriceRuleLine[],
): number[] => {
	const units: number = lines.reduce(
		(sum: number, line: IPriceRuleLine) => sum + line.quantity,
		0,
	);

	const isReached: boolean =
		rule.type !== PriceRulesEnum.Type.QUANTITY ||
		units >= (rule.minQuantity ?? 1);

	if (!isReached) {
		return lines.map(() => 0);
	}

	const worths: number[] = lines.map(
		(line: IPriceRuleLine) => line.price * line.quantity,
	);

	return rule.valueType === PriceRulesEnum.ValueType.PERCENTAGE
		? worths.map((worth: number) => (worth * rule.value) / 100)
		: splitByWorth(rule.value, worths);
};

/**
 * A combo takes complete sets only: with two of one product and one of the
 * other there is one set, and the second unit pays full price.
 */
const amountsOfCombo = (
	rule: IPriceRule,
	lines: IPriceRuleLine[],
	productIds: Set<string>,
): number[] => {
	const quantities: Map<string, number> = quantityByProduct(lines);

	const sets: number = productIds.size
		? Math.min(
				...Array.from(productIds).map(
					(productId: string) => quantities.get(productId) ?? 0,
				),
		  )
		: 0;

	if (sets <= 0) {
		return lines.map(() => 0);
	}

	// How many units of each product are still to be covered by a set.
	const unitsLeft: Map<string, number> = new Map(
		Array.from(productIds).map((productId: string) => [productId, sets]),
	);

	const coveredWorths: number[] = lines.map((line: IPriceRuleLine) => {
		const productId: string = String(line.productId);
		const left: number = unitsLeft.get(productId) ?? 0;
		const covered: number = Math.min(line.quantity, left);

		if (covered <= 0) {
			return 0;
		}

		unitsLeft.set(productId, left - covered);

		return covered * line.price;
	});

	return rule.valueType === PriceRulesEnum.ValueType.PERCENTAGE
		? coveredWorths.map((worth: number) => (worth * rule.value) / 100)
		: splitByWorth(rule.value * sets, coveredWorths);
};

const amountsOfRule = (rule: IPriceRule, lines: IPriceRuleLine[]): number[] => {
	const productIds: Set<string> = new Set((rule.productIds ?? []).map(String));

	if (rule.type === PriceRulesEnum.Type.COMBO) {
		return amountsOfCombo(rule, lines, productIds);
	}

	return productIds.size
		? amountsOfProducts(rule, lines, productIds)
		: amountsOfPurchase(rule, lines);
};

/**
 * The discount of a cart. A rule with a code counts only when that code was
 * typed; one without counts always. Every line takes the rule that gives it
 * the most, so rules on different products add up and rules on the same one
 * do not.
 */
export const calculatePriceRules = (
	rules: IPriceRule[],
	lines: IPriceRuleLine[],
	typedCode?: string | null,
): IPriceRulesResult => {
	const typed: string = normalizePromoCode(typedCode);

	const results: IPriceRuleLineResult[] = lines.map(() => ({
		amount: 0,
		ruleId: null,
		ruleName: null,
	}));

	let isCodeKnown: boolean = false;

	for (const rule of rules) {
		if (!rule.isActive || !(rule.value > 0)) {
			continue;
		}

		const code: string = normalizePromoCode(rule.code);

		if (code && code !== typed) {
			continue;
		}

		isCodeKnown = isCodeKnown || !!code;

		// A rule of some stores sees only their lines: the others are not there
		// for it, neither to get its discount nor to count for its quantity.
		const storeIds: Set<string> = new Set((rule.storeIds ?? []).map(String));

		const indexes: number[] = lines.reduce(
			(kept: number[], line: IPriceRuleLine, index: number) =>
				!storeIds.size || storeIds.has(String(line.storeId))
					? [...kept, index]
					: kept,
			[],
		);

		const ruleLines: IPriceRuleLine[] = indexes.map(
			(index: number) => lines[index],
		);

		amountsOfRule(rule, ruleLines).forEach((ruleAmount: number, at: number) => {
			const index: number = indexes[at];
			const line: IPriceRuleLine = lines[index];

			const amount: number = toCents(
				Math.min(ruleAmount, line.price * line.quantity),
			);

			if (amount > results[index].amount) {
				results[index] = {
					amount,
					ruleId: String(rule._id),
					ruleName: rule.name,
				};
			}
		});
	}

	return {
		lines: results,
		totalAmount: toCents(
			results.reduce(
				(total: number, result: IPriceRuleLineResult) => total + result.amount,
				0,
			),
		),
		isCodeKnown,
	};
};
