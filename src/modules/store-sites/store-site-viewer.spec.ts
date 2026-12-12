import StoreSitesEnum from './interfaces/store-sites.enum';
import {
	hasViewerContent,
	isGlbFile,
	siteViewerOf,
} from './store-site-viewer';

describe('siteViewerOf', () => {
	it('starts as an empty card of the usual height', () => {
		expect(siteViewerOf(undefined)).toEqual({
			mode: StoreSitesEnum.ViewerMode.TILT,
			imageUrl: null,
			backImageUrl: null,
			frames: [],
			modelUrl: null,
			isAutoRotate: false,
			height: 420,
			background: null,
		});
	});

	it('keeps what was chosen, trimmed and within its ranges', () => {
		const viewer = siteViewerOf({
			mode: 'SPIN',
			imageUrl: ' a.png ',
			backImageUrl: 'b.png',
			frames: ['1.png', '', 7, ' 2.png '],
			modelUrl: 'm.glb',
			isAutoRotate: true,
			height: 5000,
			background: '#112233',
		});

		expect(viewer).toEqual({
			mode: StoreSitesEnum.ViewerMode.SPIN,
			imageUrl: 'a.png',
			backImageUrl: 'b.png',
			frames: ['1.png', '2.png'],
			modelUrl: 'm.glb',
			isAutoRotate: true,
			height: 900,
			background: '#112233',
		});
	});

	it('drops an unknown mode, a colour that is not one and extra photos', () => {
		const viewer = siteViewerOf({
			mode: 'HOLOGRAM',
			background: 'red; x',
			height: 'tall',
			frames: Array.from({ length: 50 }, (_, index) => `${index}.png`),
		});

		expect(viewer.mode).toBe(StoreSitesEnum.ViewerMode.TILT);
		expect(viewer.background).toBeNull();
		expect(viewer.height).toBe(420);
		expect(viewer.frames).toHaveLength(36);
	});
});

describe('hasViewerContent', () => {
	it('asks of each mode what that mode shows', () => {
		const base = siteViewerOf({ imageUrl: 'a.png' });

		expect(hasViewerContent(null)).toBe(false);
		expect(hasViewerContent(base)).toBe(true);
		expect(
			hasViewerContent({ ...base, mode: StoreSitesEnum.ViewerMode.SPIN }),
		).toBe(false);
		expect(
			hasViewerContent({
				...base,
				mode: StoreSitesEnum.ViewerMode.SPIN,
				frames: ['1.png'],
			}),
		).toBe(true);
		expect(
			hasViewerContent({ ...base, mode: StoreSitesEnum.ViewerMode.MODEL }),
		).toBe(false);
		expect(
			hasViewerContent({
				...base,
				mode: StoreSitesEnum.ViewerMode.MODEL,
				modelUrl: 'm.glb',
			}),
		).toBe(true);
	});
});

describe('isGlbFile', () => {
	it('knows a binary glTF by its first bytes', () => {
		expect(isGlbFile(Buffer.from('glTF\x02\x00\x00\x00rest-of-file'))).toBe(
			true,
		);
		expect(isGlbFile(Buffer.from('<html>not a model</html>'))).toBe(false);
		expect(isGlbFile(Buffer.from('glTF'))).toBe(false);
		expect(isGlbFile(null)).toBe(false);
	});
});
