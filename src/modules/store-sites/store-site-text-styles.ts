import {
	IStoreSiteTextStyle,
	TStoreSiteTextStyles,
} from './interfaces/store-site.interface';
import StoreSitesEnum from './interfaces/store-sites.enum';

const FONTS: string[] = Object.values(StoreSitesEnum.Font);

/** The kinds of text of a site that take a colour and a typeface of their own. */
export const SITE_TEXT_KINDS: StoreSitesEnum.TextKind[] = Object.values(
	StoreSitesEnum.TextKind,
);

const colorOf = (value: unknown): string | null =>
	typeof value === 'string' && StoreSitesEnum.HEX_COLOR_REGEX.test(value)
		? value
		: null;

const fontOf = (value: unknown): StoreSitesEnum.Font | null =>
	typeof value === 'string' && FONTS.includes(value)
		? (value as StoreSitesEnum.Font)
		: null;

const styleOf = (value: unknown): IStoreSiteTextStyle => {
	const source: Record<string, unknown> =
		value && typeof value === 'object' && !Array.isArray(value)
			? (value as Record<string, unknown>)
			: {};

	return { color: colorOf(source.color), font: fontOf(source.font) };
};

/**
 * The colour and the typeface of each kind of text, whatever was stored or
 * sent: every kind is there, and one the owner did not set (or set to
 * something that is not a plain hex colour or a typeface on offer) is left to
 * the template.
 */
export const siteTextStylesOf = (textStyles: unknown): TStoreSiteTextStyles => {
	const source: Record<string, unknown> =
		textStyles && typeof textStyles === 'object' && !Array.isArray(textStyles)
			? (textStyles as Record<string, unknown>)
			: {};

	return SITE_TEXT_KINDS.reduce(
		(styles, kind) => ({ ...styles, [kind]: styleOf(source[kind]) }),
		{} as TStoreSiteTextStyles,
	);
};
