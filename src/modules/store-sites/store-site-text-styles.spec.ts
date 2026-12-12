import StoreSitesEnum from './interfaces/store-sites.enum';
import { siteTextStylesOf } from './store-site-text-styles';

const F = StoreSitesEnum.Font;
const K = StoreSitesEnum.TextKind;

const NONE = { color: null, font: null };

describe('siteTextStylesOf', () => {
	it('leaves every kind to the template for a site saved before the option', () => {
		const expected = {
			[K.HEADING]: NONE,
			[K.PARAGRAPH]: NONE,
			[K.LINK]: NONE,
			[K.BUTTON]: NONE,
			[K.PRICE]: NONE,
			[K.HEADER]: NONE,
			[K.FOOTER]: NONE,
		};

		expect(siteTextStylesOf(undefined)).toEqual(expected);
		expect(siteTextStylesOf(null)).toEqual(expected);
		expect(siteTextStylesOf([])).toEqual(expected);
	});

	it('keeps what the owner chose, and the rest as the template has it', () => {
		const styles = siteTextStylesOf({
			[K.HEADING]: { color: '#112233', font: F.LORA },
			[K.PRICE]: { color: '#AABBCC' },
		});

		expect(styles[K.HEADING]).toEqual({ color: '#112233', font: F.LORA });
		expect(styles[K.PRICE]).toEqual({ color: '#AABBCC', font: null });
		expect(styles[K.LINK]).toEqual(NONE);
	});

	it('drops what is not a plain hex colour or a typeface on offer', () => {
		const styles = siteTextStylesOf({
			[K.BUTTON]: { color: 'red; } body { display: none', font: 'Comic Sans' },
			[K.LINK]: 'blue',
			unknownKind: { color: '#000000' },
		});

		expect(styles[K.BUTTON]).toEqual(NONE);
		expect(styles[K.LINK]).toEqual(NONE);
		expect(styles).not.toHaveProperty('unknownKind');
	});
});
