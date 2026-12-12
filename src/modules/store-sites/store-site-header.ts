import {
	IStoreSiteBlockButton,
	IStoreSiteHeader,
	IStoreSiteHeaderBorder,
	IStoreSiteHeaderHome,
	IStoreSiteHeaderSubmenu,
} from './interfaces/store-site.interface';
import StoreSitesEnum from './interfaces/store-sites.enum';
import { siteSearchOf } from './store-site-search';
import { buttonOf } from './store-site-blocks';

const PARTS: StoreSitesEnum.HeaderPart[] = Object.values(
	StoreSitesEnum.HeaderPart,
);

export const HEADER_HEIGHT_RANGE: [number, number] = [40, 200];
export const HEADER_WIDTH_RANGE: [number, number] = [160, 480];

/** Whole pixels within a range a page can take, or nothing. */
const pixelsOf = (
	value: unknown,
	[min, max]: [number, number],
): number | null =>
	typeof value === 'number' && Number.isFinite(value)
		? Math.min(max, Math.max(min, Math.round(value)))
		: null;

/**
 * How clean the background is, 0 to 100. A header saved when this was only on
 * or off is fully clean when it was on.
 */
const transparencyOf = (source: Record<string, unknown>): number => {
	const value: unknown = source.transparency;

	if (typeof value === 'number' && Number.isFinite(value)) {
		return Math.min(100, Math.max(0, Math.round(value)));
	}

	return source.isTransparent === true ? 100 : 0;
};

/** How strong the shadow is, 0 to 100; anything else leaves the usual one. */
const shadowOf = (value: unknown): number | null =>
	typeof value === 'number' && Number.isFinite(value)
		? Math.min(100, Math.max(0, Math.round(value)))
		: null;

/**
 * The buttons of the header one by one, in the order given: the sign-in, the
 * cart and each of the owner's own, every one once. An order kept when the
 * owner's buttons went together has them where that group was; anything else
 * is the usual order, the owner's first.
 */
export const actionsOrderOf = (
	order: unknown,
	buttonCount: number,
): string[] => {
	const own: string[] = Array.from(
		{ length: buttonCount },
		(_, index: number) => `${StoreSitesEnum.HEADER_BUTTON_PREFIX}${index}`,
	);

	const all: string[] = [
		...own,
		StoreSitesEnum.HeaderAction.SIGN_IN,
		StoreSitesEnum.HeaderAction.CART,
		StoreSitesEnum.HeaderAction.SEARCH,
	];

	const given: string[] = (Array.isArray(order) ? order : []).flatMap(
		(each: unknown) =>
			each === StoreSitesEnum.HeaderAction.BUTTONS ? own : [String(each)],
	);

	const kept: string[] = [
		...new Set(given.filter((each: string) => all.includes(each))),
	];

	// What the order does not say (a button added since) goes last.
	return [...kept, ...all.filter((each: string) => !kept.includes(each))];
};

/** Where each part sits: only the parts and the sides that exist. */
const alignsOf = (
	aligns: unknown,
): Partial<Record<StoreSitesEnum.HeaderPart, StoreSitesEnum.HeaderAlign>> => {
	const source: Record<string, unknown> =
		aligns && typeof aligns === 'object' && !Array.isArray(aligns)
			? (aligns as Record<string, unknown>)
			: {};

	return PARTS.reduce(
		(
			kept: Partial<
				Record<StoreSitesEnum.HeaderPart, StoreSitesEnum.HeaderAlign>
			>,
			part: StoreSitesEnum.HeaderPart,
		) =>
			Object.values(StoreSitesEnum.HeaderAlign).includes(
				source[part] as StoreSitesEnum.HeaderAlign,
			)
				? { ...kept, [part]: source[part] as StoreSitesEnum.HeaderAlign }
				: kept,
		{},
	);
};

/**
 * The border the owner chose: a known line, a width within the range and a
 * plain colour. Without a known line there is none chosen, and the usual
 * thin one stays.
 */
const borderOf = (value: unknown): IStoreSiteHeaderBorder | null => {
	const source: Record<string, unknown> =
		value && typeof value === 'object'
			? (value as Record<string, unknown>)
			: {};

	if (
		!Object.values(StoreSitesEnum.BorderStyle).includes(
			source.style as StoreSitesEnum.BorderStyle,
		)
	) {
		return null;
	}

	return {
		style: source.style as StoreSitesEnum.BorderStyle,
		width:
			pixelsOf(source.width, StoreSitesEnum.HEADER_BORDER_WIDTH_RANGE) ?? 1,
		color: hexOf(source.color),
	};
};

export const MAX_HOME_LABEL: number = 40;

/** The "home" of the menu: there unless the owner hid it, under its own name. */
const homeOf = (value: unknown): IStoreSiteHeaderHome => {
	const source: Record<string, unknown> =
		value && typeof value === 'object'
			? (value as Record<string, unknown>)
			: {};

	return {
		isInMenu: source.isInMenu !== false,
		label:
			typeof source.label === 'string' && source.label.trim()
				? source.label.trim().slice(0, MAX_HOME_LABEL)
				: null,
		position:
			typeof source.position === 'number' && Number.isFinite(source.position)
				? Math.min(
						StoreSitesEnum.MAX_PAGES,
						Math.max(0, Math.round(source.position)),
				  )
				: 0,
	};
};

const hexOf = (value: unknown): string | null =>
	typeof value === 'string' && StoreSitesEnum.HEX_COLOR_REGEX.test(value)
		? value
		: null;

/** Every one of them, each once, in the order given; anything else is the usual order. */
const permutationOf = <T extends string>(order: unknown, all: T[]): T[] => {
	const given: unknown[] = Array.isArray(order) ? order : [];

	const isComplete: boolean =
		given.length === all.length && all.every((each: T) => given.includes(each));

	return isComplete ? (given as T[]) : [...all];
};

const MAX_PARENT_KEY = 40;

/**
 * The submenus of the menu, whatever was stored or sent: one per item of the
 * menu, each with its links and buttons checked; an empty one is left out.
 */
const submenusOf = (submenus: unknown): IStoreSiteHeaderSubmenu[] => {
	const taken: Set<string> = new Set();

	return (Array.isArray(submenus) ? submenus : [])
		.map((raw: unknown): IStoreSiteHeaderSubmenu => {
			const source: Record<string, unknown> =
				raw && typeof raw === 'object' && !Array.isArray(raw)
					? (raw as Record<string, unknown>)
					: {};

			return {
				parentKey:
					typeof source.parentKey === 'string'
						? source.parentKey.trim().slice(0, MAX_PARENT_KEY)
						: '',
				items: (Array.isArray(source.items) ? source.items : [])
					.slice(0, StoreSitesEnum.MAX_SUBMENU_ITEMS)
					.map((item: unknown) => {
						const entry: Record<string, unknown> =
							item && typeof item === 'object' && !Array.isArray(item)
								? (item as Record<string, unknown>)
								: {};

						return {
							isButton: entry.isButton === true,
							button: buttonOf(entry.button),
						};
					}),
			};
		})
		.filter((submenu: IStoreSiteHeaderSubmenu) => {
			if (
				!submenu.parentKey ||
				!submenu.items.length ||
				taken.has(submenu.parentKey)
			) {
				return false;
			}

			taken.add(submenu.parentKey);

			return true;
		})
		.slice(0, StoreSitesEnum.MAX_PAGES + 1);
};

/**
 * The header of the site, whatever was stored or sent: at the top unless the
 * owner chose another side, going with the page unless the owner chose to
 * keep it on screen, its parts in the usual order and with its background
 * unless the owner chose otherwise.
 */
export const siteHeaderOf = (header: unknown): IStoreSiteHeader => {
	const source: Record<string, unknown> =
		header && typeof header === 'object' && !Array.isArray(header)
			? (header as Record<string, unknown>)
			: {};

	const buttons: IStoreSiteBlockButton[] = (
		Array.isArray(source.buttons) ? source.buttons : []
	)
		.slice(0, StoreSitesEnum.MAX_HEADER_BUTTONS)
		.map(buttonOf);

	return {
		isFixed: source.isFixed === true,
		position: Object.values(StoreSitesEnum.HeaderPosition).includes(
			source.position as StoreSitesEnum.HeaderPosition,
		)
			? (source.position as StoreSitesEnum.HeaderPosition)
			: StoreSitesEnum.HeaderPosition.TOP,
		style: Object.values(StoreSitesEnum.HeaderStyle).includes(
			source.style as StoreSitesEnum.HeaderStyle,
		)
			? (source.style as StoreSitesEnum.HeaderStyle)
			: StoreSitesEnum.HeaderStyle.CLASSIC,
		order: permutationOf(source.order, PARTS),
		transparency: transparencyOf(source),
		shadow: shadowOf(source.shadow),
		border: borderOf(source.border),
		logoBorder: borderOf(source.logoBorder),
		logoShadow: shadowOf(source.logoShadow),
		// Off until the owner turns it on: then an icon that opens the field.
		search: source.search
			? siteSearchOf(source.search, StoreSitesEnum.SearchMode.ICON)
			: null,
		color: hexOf(source.color),
		background: hexOf(source.background),
		height: pixelsOf(source.height, HEADER_HEIGHT_RANGE),
		width: pixelsOf(source.width, HEADER_WIDTH_RANGE),
		buttons,
		actionsOrder: actionsOrderOf(source.actionsOrder, buttons.length),
		buttonSize: Object.values(StoreSitesEnum.CartButtonSize).includes(
			source.buttonSize as StoreSitesEnum.CartButtonSize,
		)
			? (source.buttonSize as StoreSitesEnum.CartButtonSize)
			: StoreSitesEnum.CartButtonSize.MEDIUM,
		aligns: alignsOf(source.aligns),
		home: homeOf(source.home),
		submenus: submenusOf(source.submenus),
	};
};
