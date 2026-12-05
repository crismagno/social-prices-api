import PriceRulesEnum from './price-rules.enum';

/** What of a rule can be wrong whatever it is: a discount or a promo code. */
export interface IPriceRuleValues {
	type: PriceRulesEnum.Type;
	valueType: PriceRulesEnum.ValueType;
	value: number;
	productIds: string[];
	minQuantity: number | null;
}

/** Why the values of a rule cannot be saved, in words for who sent them. */
export const priceRuleValuesError = (
	values: IPriceRuleValues,
): string | null => {
	if (!(values.value > 0)) {
		return 'The discount value must be greater than zero.';
	}

	if (
		values.valueType === PriceRulesEnum.ValueType.PERCENTAGE &&
		values.value > PriceRulesEnum.MAX_PERCENTAGE
	) {
		return `A percentage discount cannot be over ${PriceRulesEnum.MAX_PERCENTAGE}.`;
	}

	if (
		values.type === PriceRulesEnum.Type.COMBO &&
		values.productIds.length < PriceRulesEnum.MIN_COMBO_PRODUCTS
	) {
		return `A combo needs at least ${PriceRulesEnum.MIN_COMBO_PRODUCTS} products.`;
	}

	if (
		values.type === PriceRulesEnum.Type.QUANTITY &&
		(!Number.isInteger(values.minQuantity) ||
			values.minQuantity < PriceRulesEnum.MIN_QUANTITY)
	) {
		return `The minimum quantity must be a whole number from ${PriceRulesEnum.MIN_QUANTITY}.`;
	}

	return null;
};
