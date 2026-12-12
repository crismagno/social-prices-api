import { fileNameOfKey, isSafeFileKey, storedNameOf } from './files-keys';

describe('isSafeFileKey', () => {
	it('takes a file name, as files were kept before folders', () => {
		expect(isSafeFileKey('foto-123.png')).toBe(true);
	});

	it('takes a file name in a folder', () => {
		expect(isSafeFileKey('products/foto-123.png')).toBe(true);
		expect(isSafeFileKey('product-items/a.xlsx')).toBe(true);
	});

	it('refuses anything that climbs out of a folder or is not a key', () => {
		for (const key of [
			'',
			'..',
			'../a.png',
			'products/..',
			'a/b/c.png',
			'Products/a.png',
			'products\\a.png',
			'/a.png',
			null,
			42,
		]) {
			expect(isSafeFileKey(key)).toBe(false);
		}
	});
});

describe('storedNameOf', () => {
	it('turns slashes of a sent name into hyphens and drops leading dots', () => {
		expect(storedNameOf('../../etc/passwd.png')).toBe('-..-etc-passwd.png');
		expect(storedNameOf('.env')).toBe('env');
		expect(storedNameOf('foto.png')).toBe('foto.png');
	});
});

describe('fileNameOfKey', () => {
	it('gives the name without the folder', () => {
		expect(fileNameOfKey('sales/a.xlsx')).toBe('a.xlsx');
		expect(fileNameOfKey('a.xlsx')).toBe('a.xlsx');
	});
});
