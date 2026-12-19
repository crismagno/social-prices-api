import ChargeRulesEnum from './charge-rules.enum';

/** One line of a cart, as far as shipping and tax care. */
export interface IChargeLine {
	productId: string;
	/** The store the line is sold by; not needed where there is only one. */
	storeId?: string | null;
	price: number;
	quantity: number;
	/** What the discounts took off the whole line. */
	discount: number;
}

/** An address, as far as a rule of shipping or of tax cares. */
export interface IChargeAddress {
	countryCode?: string | null;
	stateCode: string | null;
	city: string | null;
	zip: string | null;
	/** The street as it was typed, number and all. */
	street: string | null;
}

/** Where a rule is valid. Whatever is empty fits anywhere. */
export interface IChargeRegion {
	/** Missing in a rule saved before countries: any country. */
	countryCodes?: string[];
	stateCodes: string[];
	cities: string[];
	/** A range of zip codes, both ends in it. Both or neither. */
	zipStart: string | null;
	zipEnd: string | null;
	street: string | null;
}

export type IShippingRegion = IChargeRegion;

/** A shipping rule as the calculator reads it, with nothing about its owner. */
export interface IShippingRule {
	_id: string;
	name: string;
	valueType: ChargeRulesEnum.ShippingValueType;
	/** Money for an amount, 0 to 100 for a percentage. */
	value: number;
	chargeMode: ChargeRulesEnum.ChargeMode;
	/** Its items go free once their value reaches it; null, never. */
	freeFromAmount: number | null;
	/** Empty when it is of any product. */
	productIds: string[];
	/** Empty when it is valid in every store. */
	storeIds: string[];
	/** Empty when it is for every channel. */
	channels: ChargeRulesEnum.Channel[];
	region: IShippingRegion;
	/** From when it is used; empty, since always. */
	startAt?: string | Date | null;
	/** Until when it is used, that moment in it; empty, forever. */
	expireAt?: string | Date | null;
	isActive: boolean;
	updatedAt: string | Date;
}

export interface IShippingResult {
	amount: number;
	/** The rules that were used, in the order the lines used them. */
	names: string[];
	/** False when something of the cart has no rule to this address. */
	isDeliverable: boolean;
}

/** A tax rule as the calculator reads it. */
export interface ITaxRule {
	_id: string;
	name: string;
	valueType: ChargeRulesEnum.TaxValueType;
	value: number;
	chargeMode: ChargeRulesEnum.ChargeMode;
	/** Empty when it is of every product: a general rule. */
	productIds: string[];
	storeIds: string[];
	channels: ChargeRulesEnum.Channel[];
	/**
	 * Where it is charged: where the sale is delivered, or the store when it is
	 * picked up. Missing in a rule saved before regions: anywhere.
	 */
	region?: IChargeRegion | null;
	/** Its products pay none of it once their value reaches it; empty, never. */
	exemptFromAmount?: number | null;
	/** From when it is charged; empty, since always. */
	startAt?: string | Date | null;
	/** Until when it is charged, that moment in it; empty, forever. */
	expireAt?: string | Date | null;
	isActive: boolean;
}

export interface ITaxResult {
	amount: number;
	/** The rules that charged something. */
	names: string[];
}
