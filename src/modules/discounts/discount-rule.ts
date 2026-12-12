import { IPriceRule } from '../../shared/common/price-rules/price-rules.type';
import { IDiscount } from './interfaces/discounts.interface';

/** A stored discount as the calculator reads it: it has no code to type. */
export const toDiscountRule = (discount: IDiscount): IPriceRule => ({
	_id: String(discount._id),
	name: discount.name,
	code: null,
	type: discount.type,
	valueType: discount.valueType,
	value: discount.value,
	productIds: (discount.productIds ?? []).map(String),
	storeIds: (discount.storeIds ?? []).map(String),
	minQuantity: discount.minQuantity ?? null,
	isActive: discount.isActive,
});
