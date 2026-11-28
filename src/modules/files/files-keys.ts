/**
 * Keys of stored files: a file name, or "<folder>/<file name>" for the files
 * stored since each part of the platform got a folder of its own. Files
 * stored before have no folder, and are read and removed by their name as
 * always.
 */

/** A name a file can be stored under: never a path of the visitor's choosing. */
export const storedNameOf = (originalname: string): string =>
	(originalname ?? '').replace(/[\\/]/g, '-').replace(/^\.+/, '');

/**
 * Whether a key is one this platform makes: an optional folder of lowercase
 * letters and hyphens, then a file name. Nothing that climbs out of a folder.
 */
export const isSafeFileKey = (key: unknown): key is string => {
	if (typeof key !== 'string' || !key || key.length > 500) {
		return false;
	}

	if (key.includes('\\') || key.includes('\0')) {
		return false;
	}

	const parts: string[] = key.split('/');

	if (parts.length > 2) {
		return false;
	}

	const [folderOrName, name] = parts;

	if (parts.length === 2 && !/^[a-z-]+$/.test(folderOrName)) {
		return false;
	}

	const fileName: string = name ?? folderOrName;

	return !!fileName && fileName !== '.' && fileName !== '..';
};

/** The file name of a key, without its folder. */
export const fileNameOfKey = (key: string): string =>
	key.split('/').pop() ?? key;
