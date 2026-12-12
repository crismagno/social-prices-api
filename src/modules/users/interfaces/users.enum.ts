namespace UsersEnum {
	export enum Provider {
		GOOGLE = 'GOOGLE',
		SOCIAL_PRICES = 'SOCIAL_PRICES',
	}

	export enum Status {
		PENDING = 'PENDING',
		ACTIVE = 'ACTIVE',
		STOPPED = 'STOPPED',
		INACTIVE = 'INACTIVE',
	}

	export enum Type {
		COMPANY = 'COMPANY',
		/** Someone who buys from stores: sees only the sales made for them. */
		CUSTOMER = 'CUSTOMER',
	}

	/** The date range the sales chart opens with. */
	export enum SalesChartDateRange {
		LAST_7_DAYS = 'LAST_7_DAYS',
		LAST_30_DAYS = 'LAST_30_DAYS',
		LAST_3_MONTHS = 'LAST_3_MONTHS',
		LAST_6_MONTHS = 'LAST_6_MONTHS',
		LAST_12_MONTHS = 'LAST_12_MONTHS',
		THIS_MONTH = 'THIS_MONTH',
		THIS_YEAR = 'THIS_YEAR',
	}
}

export default UsersEnum;
