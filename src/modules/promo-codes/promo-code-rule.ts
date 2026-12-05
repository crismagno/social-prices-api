import { IPriceRule } from '../../shared/common/price-rules/price-rules.type';
import { IPromoCode } from './interfaces/promo-codes.interface';

/** A stored promo code as the calculator reads it. */
export const toPromoCodeRule = (promoCode: IPromoCode): IPriceRule => ({
	_id: String(promoCode._id),
	name: promoCode.name,
	code: promoCode.code ?? null,
	type: promoCode.type,
	valueType: promoCode.valueType,
	value: promoCode.value,
	productIds: (promoCode.productIds ?? []).map(String),
	storeIds: (promoCode.storeIds ?? []).map(String),
	minQuantity: promoCode.minQuantity ?? null,
	isActive: promoCode.isActive,
});
