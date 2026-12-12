import type sharpModule from 'sharp';
import type { Sharp } from 'sharp';

import { compressImage, IMAGE_MAX_DIMENSION } from './image-compression';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const sharp: typeof sharpModule = require('sharp');

/** A picture with enough detail not to compress to nothing. */
const noisePicture = (width: number, height: number): Sharp =>
	sharp({
		create: {
			width,
			height,
			channels: 3,
			background: { r: 120, g: 80, b: 40 },
			noise: { type: 'gaussian', mean: 128, sigma: 40 },
		},
	});

const fileOf = (
	buffer: Buffer,
	mimetype: string,
	originalname: string,
): Express.Multer.File =>
	({ buffer, mimetype, originalname, size: buffer.length }) as any;

describe('compressImage', () => {
	it('scales a large JPEG down and keeps it a JPEG', async () => {
		const original: Buffer = await noisePicture(3000, 2000)
			.jpeg({ quality: 100 })
			.toBuffer();

		const stored = await compressImage(
			fileOf(original, 'image/jpeg', 'foto.jpg'),
		);
		const metadata = await sharp(stored.buffer).metadata();

		expect(metadata.format).toBe('jpeg');
		expect(metadata.width).toBe(IMAGE_MAX_DIMENSION);
		expect(metadata.height).toBe(1067);
		expect(stored.buffer.length).toBeLessThan(original.length);
		expect(stored.size).toBe(stored.buffer.length);
		expect(stored.mimetype).toBe('image/jpeg');
		expect(stored.originalname).toBe('foto.jpg');
	});

	it('keeps a PNG a PNG and a WebP a WebP', async () => {
		const png: Buffer = await noisePicture(1800, 1800)
			.png({ compressionLevel: 0 })
			.toBuffer();
		const webp: Buffer = await noisePicture(1800, 1800)
			.webp({ quality: 100 })
			.toBuffer();

		const storedPng = await compressImage(fileOf(png, 'image/png', 'a.png'));
		const storedWebp = await compressImage(
			fileOf(webp, 'image/webp', 'a.webp'),
		);

		expect((await sharp(storedPng.buffer).metadata()).format).toBe('png');
		expect((await sharp(storedWebp.buffer).metadata()).format).toBe('webp');
		expect(storedPng.buffer.length).toBeLessThan(png.length);
		expect(storedWebp.buffer.length).toBeLessThan(webp.length);
	});

	it('does not enlarge a small picture', async () => {
		const original: Buffer = await noisePicture(400, 300)
			.jpeg({ quality: 100 })
			.toBuffer();

		const stored = await compressImage(
			fileOf(original, 'image/jpeg', 'small.jpg'),
		);
		const metadata = await sharp(stored.buffer).metadata();

		expect(metadata.width).toBe(400);
		expect(metadata.height).toBe(300);
	});

	it('applies the rotation the picture asked for and drops its metadata', async () => {
		const original: Buffer = await noisePicture(800, 400)
			.withMetadata({ orientation: 6 })
			.jpeg({ quality: 100 })
			.toBuffer();

		const stored = await compressImage(
			fileOf(original, 'image/jpeg', 'rotated.jpg'),
		);
		const metadata = await sharp(stored.buffer).metadata();

		expect(metadata.width).toBe(400);
		expect(metadata.height).toBe(800);
		expect(metadata.orientation).toBeUndefined();
		expect(metadata.exif).toBeUndefined();
	});

	it('gives back the original when compressing would not make it smaller', async () => {
		const original: Buffer = await noisePicture(200, 200)
			.jpeg({ quality: 20, mozjpeg: true })
			.toBuffer();
		const file = fileOf(original, 'image/jpeg', 'light.jpg');

		expect(await compressImage(file)).toBe(file);
	});

	it('leaves files that are not pictures alone', async () => {
		const file = fileOf(Buffer.from('%PDF-1.4'), 'application/pdf', 'a.pdf');

		expect(await compressImage(file)).toBe(file);
	});

	it('leaves GIF and SVG alone', async () => {
		const gif: Buffer = await noisePicture(64, 64).gif().toBuffer();
		const gifFile = fileOf(gif, 'image/gif', 'a.gif');
		const svgFile = fileOf(
			Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
			'image/svg+xml',
			'a.svg',
		);

		expect(await compressImage(gifFile)).toBe(gifFile);
		expect(await compressImage(svgFile)).toBe(svgFile);
	});

	it('leaves a file alone when its content is not what its type says', async () => {
		const png: Buffer = await noisePicture(600, 600).png().toBuffer();
		const file = fileOf(png, 'image/jpeg', 'really-a-png.jpg');

		expect(await compressImage(file)).toBe(file);
	});

	it('leaves an animation alone', async () => {
		const frames: Buffer = await noisePicture(200, 400).raw().toBuffer();
		const animated: Buffer = await sharp(frames, {
			raw: { width: 200, height: 400, channels: 3, pageHeight: 200 },
		})
			.webp({ loop: 0, delay: [100, 100] })
			.toBuffer();
		const file = fileOf(animated, 'image/webp', 'animated.webp');

		expect((await sharp(animated).metadata()).pages).toBe(2);
		expect(await compressImage(file)).toBe(file);
	});

	it('gives back the original when the picture cannot be read', async () => {
		const file = fileOf(Buffer.from('not a picture'), 'image/png', 'bad.png');

		expect(await compressImage(file)).toBe(file);
	});

	it('gives back a file that has no content as it came', async () => {
		const file: any = { mimetype: 'image/png', originalname: 'a.png' };

		expect(await compressImage(file)).toBe(file);
	});
});
