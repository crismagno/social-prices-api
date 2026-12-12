/** What a rule that gives a discount may be: shared by discounts and promo codes. */
namespace PriceRulesEnum {
	export enum Type {
		/** Always on the product. */
		SIMPLE = 'SIMPLE',
		/** When the cart has at least a number of units of the product. */
		QUANTITY = 'QUANTITY',
		/** When every product of the rule is in the cart. */
		COMBO = 'COMBO',
	}

	export const TypeLabels = {
		[Type.SIMPLE]: 'Simple',
		[Type.QUANTITY]: 'Quantity',
		[Type.COMBO]: 'Combo',
	};

	export enum ValueType {
		AMOUNT = 'AMOUNT',
		PERCENTAGE = 'PERCENTAGE',
	}

	export const ValueTypeLabels = {
		[ValueType.AMOUNT]: 'Amount',
		[ValueType.PERCENTAGE]: 'Percentage',
	};

	export const MAX_PERCENTAGE: number = 100;

	/** Below two units a quantity rule is a simple one. */
	export const MIN_QUANTITY: number = 2;

	export const MIN_COMBO_PRODUCTS: number = 2;
}

export default PriceRulesEnum;
