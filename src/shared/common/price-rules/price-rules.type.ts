import PriceRulesEnum from './price-rules.enum';

/**
 * A rule that gives a discount, as the calculator reads it: a discount of
 * products or a promo code, with nothing about who owns it.
 */
export interface IPriceRule {
	_id: string;
	name: string;
	/** What is typed to get it; null when it is given without asking. */
	code: string | null;
	type: PriceRulesEnum.Type;
	valueType: PriceRulesEnum.ValueType;
	value: number;
	/** Empty when it is of the whole purchase, whatever is in it. */
	productIds: string[];
	/** The stores it is valid in; empty when it is valid in all of them. */
	storeIds: string[];
	minQuantity: number | null;
	isActive: boolean;
}

/** One line of a cart, as far as a rule cares. */
export interface IPriceRuleLine {
	productId: string;
	/** The store the line is sold by; not needed where there is only one. */
	storeId?: string | null;
	price: number;
	quantity: number;
}

/** The best discount a line got, and the rule that gave it. */
export interface IPriceRuleLineResult {
	amount: number;
	ruleId: string | null;
	ruleName: string | null;
}

/** `lines[i]` is the result of the line given at the same position. */
export interface IPriceRulesResult {
	lines: IPriceRuleLineResult[];
	totalAmount: number;
	/** Whether the code that was typed is one of the rules given. */
	isCodeKnown: boolean;
}
