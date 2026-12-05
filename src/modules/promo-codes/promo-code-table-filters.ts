import { FilterQuery } from 'mongoose';

import { IPromoCode } from './interfaces/promo-codes.interface';

/** The values the list sends for what is not a stored value. */
export const PromoCodeTableFilter = {
	/** In the stores filter: the codes valid in every store. */
	ALL_STORES: 'ALL_STORES',
	/** In the products filter: the codes of the whole purchase. */
	ANY_PRODUCT: 'ANY_PRODUCT',
	/** In the products filter: the codes of chosen products. */
	SOME_PRODUCTS: 'SOME_PRODUCTS',
	NO_EXPIRY: 'NONE',
	NOT_EXPIRED: 'VALID',
	EXPIRED: 'EXPIRED',
} as const;

const valuesOf = (filters: Record<string, unknown>, key: string): unknown[] => {
	const values: unknown = filters?.[key];

	return Array.isArray(values) ? values : [];
};

/**
 * What the filters of the columns of the list ask of a promo code, as
 * conditions that must all hold. Within a filter any chosen value is enough.
 * A filter left out or empty adds nothing.
 */
export const promoCodeTableFiltersOf = (
	filters: Record<string, unknown> | null | undefined,
	now: Date = new Date(),
): FilterQuery<IPromoCode>[] => {
	const conditions: FilterQuery<IPromoCode>[] = [];

	const anyOf = (options: FilterQuery<IPromoCode>[]): void => {
		if (options.length) {
			conditions.push(options.length === 1 ? options[0] : { $or: options });
		}
	};

	const types: unknown[] = valuesOf(filters, 'type');

	if (types.length) {
		conditions.push({ type: { $in: types } });
	}

	const stores: unknown[] = valuesOf(filters, 'storeIds');
	const storeIds: unknown[] = stores.filter(
		(value: unknown) => value !== PromoCodeTableFilter.ALL_STORES,
	);

	anyOf([
		...(storeIds.length ? [{ storeIds: { $in: storeIds } }] : []),
		...(storeIds.length !== stores.length ? [{ storeIds: { $size: 0 } }] : []),
	]);

	const products: unknown[] = valuesOf(filters, 'productIds');

	anyOf([
		...(products.includes(PromoCodeTableFilter.ANY_PRODUCT)
			? [{ productIds: { $size: 0 } }]
			: []),
		...(products.includes(PromoCodeTableFilter.SOME_PRODUCTS)
			? [{ 'productIds.0': { $exists: true } }]
			: []),
	]);

	const expiries: unknown[] = valuesOf(filters, 'expiresAt');

	anyOf([
		...(expiries.includes(PromoCodeTableFilter.NO_EXPIRY)
			? [{ expiresAt: null }]
			: []),
		...(expiries.includes(PromoCodeTableFilter.NOT_EXPIRED)
			? [{ expiresAt: { $gt: now } }]
			: []),
		...(expiries.includes(PromoCodeTableFilter.EXPIRED)
			? [{ expiresAt: { $ne: null, $lte: now } }]
			: []),
	]);

	for (const key of ['useOnSite', 'isActive']) {
		const values: unknown[] = valuesOf(filters, key);

		// Both yes and no chosen is the same as none.
		if (values.length === 1) {
			conditions.push({ [key]: !!values[0] });
		}
	}

	return conditions;
};
