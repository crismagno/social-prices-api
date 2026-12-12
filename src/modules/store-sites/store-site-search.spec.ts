import StoreSitesEnum from './interfaces/store-sites.enum';
import { siteSearchOf } from './store-site-search';

describe('siteSearchOf', () => {
	it('is a field that looks everywhere for a search saved before it existed', () => {
		expect(siteSearchOf(undefined)).toEqual({
			mode: StoreSitesEnum.SearchMode.FIELD,
			placeholder: null,
			scope: { products: true, pages: true, sections: true },
			size: StoreSitesEnum.SearchSize.MEDIUM,
			width: null,
			radius: null,
			icon: null,
			isIconVisible: true,
			iconPosition: StoreSitesEnum.SearchIconPosition.START,
			background: null,
			textColor: null,
			iconColor: null,
			borderColor: null,
			resultsBackground: null,
			borderWidth: 1,
			shadow: StoreSitesEnum.SearchShadow.NONE,
		});
	});

	it('starts as the mode it is asked for, unless one was chosen', () => {
		expect(siteSearchOf(null, StoreSitesEnum.SearchMode.ICON).mode).toBe(
			StoreSitesEnum.SearchMode.ICON,
		);
		expect(
			siteSearchOf({ mode: 'FIELD' }, StoreSitesEnum.SearchMode.ICON).mode,
		).toBe(StoreSitesEnum.SearchMode.FIELD);
	});

	it('keeps what the owner chose, cut to its ranges', () => {
		const search = siteSearchOf({
			mode: 'ICON',
			placeholder: `  ${'x'.repeat(90)}  `,
			scope: { products: true, pages: false, sections: false },
			size: 'LARGE',
			width: 5000,
			radius: -4,
			icon: 'HEART',
			isIconVisible: false,
			iconPosition: 'END',
			background: '#112233',
			textColor: 'red',
			borderWidth: 99,
			shadow: 'STRONG',
		});

		expect(search).toMatchObject({
			mode: StoreSitesEnum.SearchMode.ICON,
			scope: { products: true, pages: false, sections: false },
			size: StoreSitesEnum.SearchSize.LARGE,
			width: 900,
			radius: 0,
			icon: StoreSitesEnum.FeatureIcon.HEART,
			isIconVisible: false,
			iconPosition: StoreSitesEnum.SearchIconPosition.END,
			background: '#112233',
			textColor: null,
			borderWidth: 6,
			shadow: StoreSitesEnum.SearchShadow.STRONG,
		});
		expect(search.placeholder).toHaveLength(60);
	});

	it('looks everywhere when it was told to look nowhere', () => {
		expect(
			siteSearchOf({
				scope: { products: false, pages: false, sections: false },
			}).scope,
		).toEqual({ products: true, pages: true, sections: true });
	});

	it('falls back for unknown choices', () => {
		const search = siteSearchOf({
			mode: 'FLOAT',
			size: 'HUGE',
			icon: 'UNICORN',
			shadow: 'NEON',
		});

		expect(search.mode).toBe(StoreSitesEnum.SearchMode.FIELD);
		expect(search.size).toBe(StoreSitesEnum.SearchSize.MEDIUM);
		expect(search.icon).toBeNull();
		expect(search.shadow).toBe(StoreSitesEnum.SearchShadow.NONE);
	});
});
