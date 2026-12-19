/** What a rule that charges shipping or tax may be: shared by both. */
namespace ChargeRulesEnum {
	/** Where a sale is made. A rule with no channels is for all of them. */
	export enum Channel {
		/** The complete sale and the fast sale. */
		MANUAL = 'MANUAL',
		/** An order made on the store's site. */
		SITE = 'SITE',
	}

	/** How a rule of a fixed amount is charged. */
	export enum ChargeMode {
		PER_SALE = 'PER_SALE',
		PER_UNIT = 'PER_UNIT',
	}

	/** How the shipping is worked out; distance and carriers come later. */
	export enum ShippingMethod {
		FIXED = 'FIXED',
	}

	export enum ShippingValueType {
		AMOUNT = 'AMOUNT',
		/** Of the value of the items the rule covers. */
		PERCENTAGE = 'PERCENTAGE',
		FREE = 'FREE',
	}

	export enum TaxValueType {
		AMOUNT = 'AMOUNT',
		PERCENTAGE = 'PERCENTAGE',
		/** The items it covers pay no tax at all. */
		EXEMPT = 'EXEMPT',
	}

	export const MAX_PERCENTAGE: number = 100;

	export const MAX_NAME_LENGTH: number = 80;
	export const MAX_DESCRIPTION_LENGTH: number = 300;
	export const MAX_STREET_LENGTH: number = 120;
	export const MAX_CITY_LENGTH: number = 80;
	export const MAX_REGION_ITEMS: number = 100;
}

export default ChargeRulesEnum;
