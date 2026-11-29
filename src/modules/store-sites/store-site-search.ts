import StoreSitesEnum from './interfaces/store-sites.enum';

/** What a search looks in: each kind of thing the owner lets it find. */
export interface IStoreSiteSearchScope {
	products: boolean;
	pages: boolean;
	sections: boolean;
}

/**
 * A search over the whole site, as the owner styled it. The same in the
 * header, as a section and on a free canvas. Mirrors the web
 * (store-site-search.ts): change both together.
 */
export interface IStoreSiteSearch {
	mode: StoreSitesEnum.SearchMode;
	/** What the empty field says; empty, the site's own words. */
	placeholder: string | null;
	scope: IStoreSiteSearchScope;
	size: StoreSitesEnum.SearchSize;
	/** The field's width in pixels; empty, as wide as its place lets it. */
	width: number | null;
	/** How round its corners are, in pixels; empty, a pill. */
	radius: number | null;
	/** Its icon; empty, a magnifying glass. */
	icon: StoreSitesEnum.FeatureIcon | null;
	isIconVisible: boolean;
	iconPosition: StoreSitesEnum.SearchIconPosition;
	/** Its colours, as #rrggbb; an empty one is the site's. */
	background: string | null;
	textColor: string | null;
	iconColor: string | null;
	borderColor: string | null;
	resultsBackground: string | null;
	borderWidth: number;
	shadow: StoreSitesEnum.SearchShadow;
}

export const SEARCH_LIMITS = {
	placeholder: 60,
	width: { min: 120, max: 900 },
	radius: { min: 0, max: 40 },
	borderWidth: { min: 0, max: 6 },
} as const;

type TRecord = Record<string, unknown>;

const recordOf = (value: unknown): TRecord =>
	value && typeof value === 'object' && !Array.isArray(value)
		? (value as TRecord)
		: {};

const hexOf = (value: unknown): string | null =>
	typeof value === 'string' && StoreSitesEnum.HEX_COLOR_REGEX.test(value)
		? value
		: null;

const oneOf = <T extends string>(
	value: unknown,
	options: T[],
	fallback: T,
): T => (options.includes(value as T) ? (value as T) : fallback);

const pixelsOf = (
	value: unknown,
	{ min, max }: { readonly min: number; readonly max: number },
): number | null =>
	typeof value === 'number' && Number.isFinite(value)
		? Math.min(max, Math.max(min, Math.round(value)))
		: null;

/**
 * A search, whatever was stored or sent: known choices, plain colours and
 * sizes within their ranges. One that looks in nothing looks in everything.
 */
export const siteSearchOf = (
	raw: unknown,
	mode: StoreSitesEnum.SearchMode = StoreSitesEnum.SearchMode.FIELD,
): IStoreSiteSearch => {
	const source: TRecord = recordOf(raw);
	const scope: TRecord = recordOf(source.scope);

	const products: boolean = scope.products !== false;
	const pages: boolean = scope.pages !== false;
	const sections: boolean = scope.sections !== false;
	const isNone: boolean = !products && !pages && !sections;

	return {
		mode: oneOf(source.mode, Object.values(StoreSitesEnum.SearchMode), mode),
		placeholder:
			typeof source.placeholder === 'string' && source.placeholder.trim()
				? source.placeholder.trim().slice(0, SEARCH_LIMITS.placeholder)
				: null,
		scope: isNone
			? { products: true, pages: true, sections: true }
			: { products, pages, sections },
		size: oneOf(
			source.size,
			Object.values(StoreSitesEnum.SearchSize),
			StoreSitesEnum.SearchSize.MEDIUM,
		),
		width: pixelsOf(source.width, SEARCH_LIMITS.width),
		radius: pixelsOf(source.radius, SEARCH_LIMITS.radius),
		icon: Object.values(StoreSitesEnum.FeatureIcon).includes(
			source.icon as StoreSitesEnum.FeatureIcon,
		)
			? (source.icon as StoreSitesEnum.FeatureIcon)
			: null,
		isIconVisible: source.isIconVisible !== false,
		iconPosition: oneOf(
			source.iconPosition,
			Object.values(StoreSitesEnum.SearchIconPosition),
			StoreSitesEnum.SearchIconPosition.START,
		),
		background: hexOf(source.background),
		textColor: hexOf(source.textColor),
		iconColor: hexOf(source.iconColor),
		borderColor: hexOf(source.borderColor),
		resultsBackground: hexOf(source.resultsBackground),
		borderWidth: pixelsOf(source.borderWidth, SEARCH_LIMITS.borderWidth) ?? 1,
		shadow: oneOf(
			source.shadow,
			Object.values(StoreSitesEnum.SearchShadow),
			StoreSitesEnum.SearchShadow.NONE,
		),
	};
};
