import StoreSitesEnum from './interfaces/store-sites.enum';
import { siteHeaderOf } from './store-site-header';

describe('siteHeaderOf', () => {
	it('puts the header of a site saved before the option at the top, going with the page', () => {
		expect(siteHeaderOf(undefined)).toEqual({
			isFixed: false,
			position: StoreSitesEnum.HeaderPosition.TOP,
			style: 'CLASSIC',
			order: ['BRAND', 'MENU', 'ACTIONS'],
			transparency: 0,
			shadow: null,
			border: null,
			logoBorder: null,
			logoShadow: null,
			search: null,
			color: null,
			background: null,
			height: null,
			width: null,
			buttons: [],
			actionsOrder: ['SIGN_IN', 'CART', 'SEARCH'],
			buttonSize: 'MEDIUM',
			aligns: {},
			home: { isInMenu: true, label: null, position: 0 },
			submenus: [],
		});
	});

	it('keeps the icon and the colour of a button, when they are good ones', () => {
		const [good, bad] = siteHeaderOf({
			buttons: [
				{ label: 'Hi', icon: 'HEART', color: '#FF0055' },
				{ label: 'Hi', icon: 'nope', color: 'red; x: url(evil)' },
			],
		}).buttons;

		expect(good).toMatchObject({ icon: 'HEART', color: '#ff0055' });
		expect(bad).toMatchObject({ icon: null, color: null });
	});

	it('keeps a border with a known line, a width in range and a plain colour', () => {
		expect(
			siteHeaderOf({ border: { style: 'DASHED', width: 99, color: '#AA0000' } })
				.border,
		).toEqual({ style: 'DASHED', width: 12, color: '#AA0000' });
		expect(
			siteHeaderOf({ border: { style: 'NONE', color: 'red; x: url(evil)' } })
				.border,
		).toEqual({ style: 'NONE', width: 1, color: null });
		expect(siteHeaderOf({ border: { style: 'wavy' } }).border).toBeNull();
		expect(siteHeaderOf({ border: 'solid' }).border).toBeNull();
	});

	it('keeps the home of the menu hidden or renamed, as the owner left it', () => {
		expect(
			siteHeaderOf({ home: { isInMenu: false, label: '  Start  ' } }).home,
		).toEqual({ isInMenu: false, label: 'Start', position: 0 });
		expect(siteHeaderOf({ home: { label: '   ' } }).home).toEqual({
			isInMenu: true,
			label: null,
			position: 0,
		});
		expect(siteHeaderOf({ home: { position: 3.4 } }).home.position).toBe(3);
		expect(siteHeaderOf({ home: { position: -2 } }).home.position).toBe(0);
		expect(siteHeaderOf({ home: { position: 999 } }).home.position).toBe(
			StoreSitesEnum.MAX_PAGES,
		);
		expect(
			siteHeaderOf({ home: { label: 'x'.repeat(90) } }).home.label,
		).toHaveLength(40);
	});

	it('keeps the submenu of an item of the menu: links and buttons, checked', () => {
		const { submenus } = siteHeaderOf({
			submenus: [
				{
					parentKey: ' p1 ',
					items: [
						{ button: { label: 'Blog', target: 'URL', value: 'blog.com' } },
						{ isButton: true, button: { label: 'Fale', target: 'WHATSAPP' } },
					],
				},
				// The same item twice: the first one is its submenu.
				{ parentKey: 'p1', items: [{ button: { label: 'X' } }] },
				// Nothing in it, or under no item: left out.
				{ parentKey: 'p2', items: [] },
				{ items: [{ button: { label: 'Y' } }] },
				'x',
			],
		});

		expect(submenus).toHaveLength(1);
		expect(submenus[0].parentKey).toBe('p1');
		expect(submenus[0].items).toHaveLength(2);
		expect(submenus[0].items[0]).toMatchObject({
			isButton: false,
			button: { label: 'Blog', target: 'URL', value: 'blog.com' },
		});
		expect(submenus[0].items[1].isButton).toBe(true);
	});

	it('keeps a submenu within its number of items', () => {
		const { submenus } = siteHeaderOf({
			submenus: [
				{
					parentKey: StoreSitesEnum.MENU_HOME_KEY,
					items: Array.from({ length: 30 }, () => ({
						button: { label: 'A' },
					})),
				},
			],
		});

		expect(submenus[0].items).toHaveLength(StoreSitesEnum.MAX_SUBMENU_ITEMS);
	});

	it('keeps a ready look, and takes an unknown one for the classic', () => {
		expect(siteHeaderOf({ style: 'GLASS' }).style).toBe('GLASS');
		expect(siteHeaderOf({ style: 'neon' }).style).toBe('CLASSIC');
	});

	it('keeps a shadow strength within 0 and 100, or the usual one', () => {
		expect(siteHeaderOf({ shadow: 40.4 }).shadow).toBe(40);
		expect(siteHeaderOf({ shadow: 500 }).shadow).toBe(100);
		expect(siteHeaderOf({ shadow: -3 }).shadow).toBe(0);
		expect(siteHeaderOf({ shadow: 0 }).shadow).toBe(0);
		expect(siteHeaderOf({ shadow: 'strong' }).shadow).toBeNull();
	});

	it('keeps a border and a shadow on the logo, checked like the header ones', () => {
		expect(
			siteHeaderOf({
				logoBorder: { style: 'SOLID', width: 3, color: '#112233' },
			}).logoBorder,
		).toEqual({ style: 'SOLID', width: 3, color: '#112233' });
		expect(
			siteHeaderOf({ logoBorder: { style: 'wavy' } }).logoBorder,
		).toBeNull();
		expect(siteHeaderOf({ logoShadow: 62.6 }).logoShadow).toBe(63);
		expect(siteHeaderOf({ logoShadow: 900 }).logoShadow).toBe(100);
		expect(siteHeaderOf({ logoShadow: 'big' }).logoShadow).toBeNull();
	});

	it('has a search only once the owner turns it on, an icon to start with', () => {
		expect(siteHeaderOf({}).search).toBeNull();
		expect(siteHeaderOf({ search: {} }).search?.mode).toBe('ICON');
		expect(siteHeaderOf({ search: { mode: 'FIELD' } }).search?.mode).toBe(
			'FIELD',
		);
	});

	it.each(Object.values(StoreSitesEnum.HeaderPosition))(
		'keeps the side the owner chose: %s',
		(position) => {
			expect(siteHeaderOf({ position }).position).toBe(position);
		},
	);

	it('takes a side it does not know for the top', () => {
		expect(siteHeaderOf({ position: 'MIDDLE' }).position).toBe(
			StoreSitesEnum.HeaderPosition.TOP,
		);
	});

	it('keeps it on screen only when the owner said so', () => {
		expect(siteHeaderOf({ isFixed: true }).isFixed).toBe(true);
		expect(siteHeaderOf({ isFixed: 'yes' }).isFixed).toBe(false);
	});

	it('keeps the order of its parts when each is there once', () => {
		expect(siteHeaderOf({ order: ['MENU', 'BRAND', 'ACTIONS'] }).order).toEqual(
			['MENU', 'BRAND', 'ACTIONS'],
		);
	});

	it.each([
		['a part twice', ['MENU', 'MENU', 'ACTIONS']],
		['a part missing', ['MENU', 'BRAND']],
		['a part it does not know', ['MENU', 'BRAND', 'OTHER']],
		['nothing', null],
	])('takes an order with %s for the usual one', (_label, order) => {
		expect(siteHeaderOf({ order }).order).toEqual(['BRAND', 'MENU', 'ACTIONS']);
	});

	it('keeps a clean background and a colour of its own, only a valid one', () => {
		expect(
			siteHeaderOf({ transparency: 40.4, color: '#ffffff' }),
		).toMatchObject({ transparency: 40, color: '#ffffff' });
		expect(siteHeaderOf({ transparency: 500 }).transparency).toBe(100);
		expect(siteHeaderOf({ transparency: -3 }).transparency).toBe(0);
		// Saved when it was only on or off.
		expect(siteHeaderOf({ isTransparent: true }).transparency).toBe(100);
		expect(siteHeaderOf({ color: 'white' }).color).toBeNull();
		expect(siteHeaderOf({ background: '#101010' }).background).toBe('#101010');
		expect(siteHeaderOf({ background: 'black' }).background).toBeNull();
	});

	it('keeps its sizes within what a page can take', () => {
		expect(siteHeaderOf({ height: 72.4, width: 300 })).toMatchObject({
			height: 72,
			width: 300,
		});
		expect(siteHeaderOf({ height: 5, width: 9000 })).toMatchObject({
			height: 40,
			width: 480,
		});
		expect(siteHeaderOf({ height: '80' }).height).toBeNull();
	});

	it('keeps the buttons the owner added, checked, at most four', () => {
		const { buttons } = siteHeaderOf({
			buttons: [
				{ label: ' Fale conosco ', target: 'WHATSAPP', value: '5511999990000' },
				...Array.from({ length: 6 }, () => ({ label: 'x' })),
			],
		});

		expect(buttons).toHaveLength(4);
		expect(buttons[0]).toMatchObject({
			label: 'Fale conosco',
			target: 'WHATSAPP',
			value: '5511999990000',
		});
	});

	it("orders its buttons one by one, the owner's own among the sign-in and the cart", () => {
		const buttons = [{ label: 'a' }, { label: 'b' }];

		expect(
			siteHeaderOf({
				buttons,
				actionsOrder: ['BUTTON_1', 'CART', 'BUTTON_0', 'SIGN_IN'],
			}).actionsOrder,
		).toEqual(['BUTTON_1', 'CART', 'BUTTON_0', 'SIGN_IN', 'SEARCH']);
	});

	it("puts the owner's buttons where their group was, in an order kept before", () => {
		expect(
			siteHeaderOf({
				buttons: [{ label: 'a' }, { label: 'b' }],
				actionsOrder: ['CART', 'BUTTONS', 'SIGN_IN'],
			}).actionsOrder,
		).toEqual(['CART', 'BUTTON_0', 'BUTTON_1', 'SIGN_IN', 'SEARCH']);
	});

	it('drops what is not there and puts last what the order does not say', () => {
		expect(
			siteHeaderOf({
				buttons: [{ label: 'a' }],
				actionsOrder: ['BUTTON_3', 'CART', 'CART', 'OTHER'],
			}).actionsOrder,
		).toEqual(['CART', 'BUTTON_0', 'SIGN_IN', 'SEARCH']);
	});

	it('keeps the size of its buttons, a known one', () => {
		expect(siteHeaderOf({ buttonSize: 'LARGE' }).buttonSize).toBe('LARGE');
		expect(siteHeaderOf({ buttonSize: 'HUGE' }).buttonSize).toBe('MEDIUM');
	});

	it('keeps where each part sits, only for parts and sides that exist', () => {
		expect(
			siteHeaderOf({
				aligns: { MENU: 'RIGHT', BRAND: 'MIDDLE', OTHER: 'LEFT' },
			}).aligns,
		).toEqual({ MENU: 'RIGHT' });
	});
});
