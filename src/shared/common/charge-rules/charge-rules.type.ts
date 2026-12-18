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

/** Where a sale is delivered, as far as a shipping rule cares. */
export interface IChargeAddress {
	stateCode: string | null;
	city: string | null;
	zip: string | null;
	/** The street as it was typed, number and all. */
	street: string | null;
}

/** Where a shipping rule is valid. Whatever is empty fits anywhere. */
export interface IShippingRegion {
	stateCodes: string[];
	cities: string[];
	/** A range of zip codes, both ends in it. Both or neither. */
	zipStart: string | null;
	zipEnd: string | null;
	street: string | null;
}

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
	isActive: boolean;
}

export interface ITaxResult {
	amount: number;
	/** The rules that charged something. */
	names: string[];
}
