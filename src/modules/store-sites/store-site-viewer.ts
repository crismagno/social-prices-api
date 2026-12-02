import StoreSitesEnum from './interfaces/store-sites.enum';

/**
 * A 3D showcase: one thing shown so the visitor can turn it. A card that
 * tilts and flips (one image, or two), a spin through photos taken around it,
 * or a real 3D model. The same as a section and on a free canvas. Mirrors the
 * web (store-site-viewer.ts): change both together.
 */
export interface IStoreSiteViewer {
	mode: StoreSitesEnum.ViewerMode;
	/** A card: the image on its front. */
	imageUrl: string | null;
	/** A card: the image on its back; empty, the front again. */
	backImageUrl: string | null;
	/** A spin: the photos taken around the thing, in the order of the turn. */
	frames: string[];
	/** A model: the file of a .glb model. */
	modelUrl: string | null;
	/** Whether it turns by itself until the visitor takes it. */
	isAutoRotate: boolean;
	/** Its height in pixels as a section; a canvas element has its own. */
	height: number;
	/** What is behind it, as #rrggbb; empty, nothing. */
	background: string | null;
}

export const VIEWER_LIMITS = {
	frames: 36,
	fileKey: 600,
	height: { min: 160, max: 900, initial: 420 },
} as const;

type TRecord = Record<string, unknown>;

const recordOf = (value: unknown): TRecord =>
	value && typeof value === 'object' && !Array.isArray(value)
		? (value as TRecord)
		: {};

const keyOf = (value: unknown): string | null =>
	typeof value === 'string' && value.trim()
		? value.trim().slice(0, VIEWER_LIMITS.fileKey)
		: null;

/**
 * A showcase, whatever was stored or sent: a known mode, file keys cut to
 * their room, no more photos than a spin takes and a height within its range.
 */
export const siteViewerOf = (raw: unknown): IStoreSiteViewer => {
	const source: TRecord = recordOf(raw);

	const height: unknown = source.height;

	return {
		mode: Object.values(StoreSitesEnum.ViewerMode).includes(
			source.mode as StoreSitesEnum.ViewerMode,
		)
			? (source.mode as StoreSitesEnum.ViewerMode)
			: StoreSitesEnum.ViewerMode.TILT,
		imageUrl: keyOf(source.imageUrl),
		backImageUrl: keyOf(source.backImageUrl),
		frames: (Array.isArray(source.frames) ? source.frames : [])
			.map(keyOf)
			.filter((key: string | null): key is string => !!key)
			.slice(0, VIEWER_LIMITS.frames),
		modelUrl: keyOf(source.modelUrl),
		isAutoRotate: source.isAutoRotate === true,
		height:
			typeof height === 'number' && Number.isFinite(height)
				? Math.min(
						VIEWER_LIMITS.height.max,
						Math.max(VIEWER_LIMITS.height.min, Math.round(height)),
				  )
				: VIEWER_LIMITS.height.initial,
		background:
			typeof source.background === 'string' &&
			StoreSitesEnum.HEX_COLOR_REGEX.test(source.background)
				? source.background
				: null,
	};
};

/** Whether a showcase has what its mode shows. */
export const hasViewerContent = (
	viewer: IStoreSiteViewer | null | undefined,
): boolean => {
	if (!viewer) {
		return false;
	}

	switch (viewer.mode) {
		case StoreSitesEnum.ViewerMode.SPIN:
			return viewer.frames.length > 0;
		case StoreSitesEnum.ViewerMode.MODEL:
			return !!viewer.modelUrl;
		default:
			return !!viewer.imageUrl;
	}
};

/** The first bytes of a binary glTF file: what a .glb always starts with. */
export const isGlbFile = (buffer: Buffer | null | undefined): boolean =>
	!!buffer && buffer.length > 12 && buffer.toString('ascii', 0, 4) === 'glTF';
