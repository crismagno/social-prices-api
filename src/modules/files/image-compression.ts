import type sharpModule from 'sharp';
import type { Metadata, Sharp } from 'sharp';

import { Logger } from '@nestjs/common';

// sharp is a CommonJS function; without esModuleInterop only `require` loads
// it as one, and the type-only imports above give it its types.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const sharp: typeof sharpModule = require('sharp');

/** The longest side a stored picture keeps; larger ones are scaled down to it. */
export const IMAGE_MAX_DIMENSION: number = 1600;

/** Quality of the lossy formats: no visible loss, a fraction of the size. */
export const IMAGE_QUALITY: number = 80;

/** The formats that are compressed, by the type the file says it is. */
const FORMAT_BY_MIMETYPE: Record<string, 'jpeg' | 'png' | 'webp'> = {
	'image/jpeg': 'jpeg',
	'image/jpg': 'jpeg',
	'image/png': 'png',
	'image/webp': 'webp',
};

const logger: Logger = new Logger('ImageCompression');

/**
 * Makes a picture lighter before it is stored, in the format it came in: it
 * is scaled down to `IMAGE_MAX_DIMENSION`, written again with less weight, and
 * loses its metadata (the rotation it asked for is applied first).
 *
 * Anything else is given back as it came: files that are not JPEG, PNG or
 * WebP, animations, files whose content is not what their type says, and
 * pictures that would not get smaller. A picture that cannot be read is also
 * given back untouched: compression never fails an upload.
 */
export const compressImage = async (
	file: Express.Multer.File,
): Promise<Express.Multer.File> => {
	const format = FORMAT_BY_MIMETYPE[file?.mimetype?.toLowerCase()];

	if (!format || !Buffer.isBuffer(file.buffer) || !file.buffer.length) {
		return file;
	}

	try {
		const metadata: Metadata = await sharp(file.buffer).metadata();

		const isAnimated: boolean = (metadata.pages ?? 1) > 1;

		if (metadata.format !== format || isAnimated) {
			return file;
		}

		const image: Sharp = sharp(file.buffer).rotate().resize({
			width: IMAGE_MAX_DIMENSION,
			height: IMAGE_MAX_DIMENSION,
			fit: 'inside',
			withoutEnlargement: true,
		});

		const buffer: Buffer = await _encode(image, format).toBuffer();

		if (buffer.length >= file.buffer.length) {
			return file;
		}

		return { ...file, buffer, size: buffer.length };
	} catch (error) {
		logger.warn(`Could not compress an image: ${String(error)}`);

		return file;
	}
};

const _encode = (image: Sharp, format: 'jpeg' | 'png' | 'webp'): Sharp => {
	switch (format) {
		case 'jpeg':
			return image.jpeg({ quality: IMAGE_QUALITY, mozjpeg: true });
		case 'webp':
			return image.webp({ quality: IMAGE_QUALITY });
		default:
			// Lossless: a PNG keeps every pixel, it is only packed tighter.
			return image.png({ compressionLevel: 9 });
	}
};
