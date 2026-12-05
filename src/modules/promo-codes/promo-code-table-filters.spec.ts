import { promoCodeTableFiltersOf } from './promo-code-table-filters';

const NOW = new Date('2026-12-04T12:00:00.000Z');

describe('promoCodeTableFiltersOf', () => {
	it('asks nothing when no filter is on', () => {
		expect(promoCodeTableFiltersOf(undefined, NOW)).toEqual([]);
		expect(
			promoCodeTableFiltersOf(
				{ type: null, storeIds: [], isActive: null },
				NOW,
			),
		).toEqual([]);
	});

	it('filters by the kind of rule', () => {
		expect(promoCodeTableFiltersOf({ type: ['COMBO', 'SIMPLE'] }, NOW)).toEqual(
			[{ type: { $in: ['COMBO', 'SIMPLE'] } }],
		);
	});

	it('filters by chosen stores', () => {
		expect(promoCodeTableFiltersOf({ storeIds: ['s1', 's2'] }, NOW)).toEqual([
			{ storeIds: { $in: ['s1', 's2'] } },
		]);
	});

	it('takes the codes of every store only when asked for', () => {
		expect(promoCodeTableFiltersOf({ storeIds: ['ALL_STORES'] }, NOW)).toEqual([
			{ storeIds: { $size: 0 } },
		]);

		expect(
			promoCodeTableFiltersOf({ storeIds: ['s1', 'ALL_STORES'] }, NOW),
		).toEqual([
			{ $or: [{ storeIds: { $in: ['s1'] } }, { storeIds: { $size: 0 } }] },
		]);
	});

	it('tells the codes of the whole purchase from the ones of products', () => {
		expect(
			promoCodeTableFiltersOf({ productIds: ['ANY_PRODUCT'] }, NOW),
		).toEqual([{ productIds: { $size: 0 } }]);

		expect(
			promoCodeTableFiltersOf({ productIds: ['SOME_PRODUCTS'] }, NOW),
		).toEqual([{ 'productIds.0': { $exists: true } }]);
	});

	it('filters by whether it expires and whether it did', () => {
		expect(promoCodeTableFiltersOf({ expiresAt: ['NONE'] }, NOW)).toEqual([
			{ expiresAt: null },
		]);

		expect(
			promoCodeTableFiltersOf({ expiresAt: ['VALID', 'EXPIRED'] }, NOW),
		).toEqual([
			{
				$or: [
					{ expiresAt: { $gt: NOW } },
					{ expiresAt: { $ne: null, $lte: NOW } },
				],
			},
		]);
	});

	it('filters by yes or no, and ignores both chosen', () => {
		expect(
			promoCodeTableFiltersOf({ useOnSite: [true], isActive: [false] }, NOW),
		).toEqual([{ useOnSite: true }, { isActive: false }]);

		expect(promoCodeTableFiltersOf({ isActive: [true, false] }, NOW)).toEqual(
			[],
		);
	});
});
