import { getFilesBucketUrl } from '../files/files-bucket';

export const getImageLocalUrl = (filename: string): string =>
	`${process.env.SOCIAL_PRICES_API_URL}uploads/${filename}`;

export const getImageAwsUrl = (filename: string): string =>
	`${getFilesBucketUrl()}${filename}`;

export const getImageUrl = (filename: string): string => {
	if (!filename?.trim()) {
		return '';
	}

	if (filename.startsWith('http://') || filename.startsWith('https://')) {
		return filename;
	}

	const useLocalFiles: boolean = Boolean(
		process.env?.USE_LOCAL_FILES === 'true',
	);

	if (useLocalFiles) {
		return getImageLocalUrl(filename);
	}

	return getImageAwsUrl(filename);
};

export const apiAssetImageUrl = (): string =>
	`${process.env.SOCIAL_PRICES_API_URL}api/v1/assets/images`;

export const getImageAvatarDefault = (): string =>
	`${apiAssetImageUrl()}/avatar-default.png`;

export const getLogo1 = (): string => `${apiAssetImageUrl()}/logo1.png`;

export const getPadlockBgImage = (): string =>
	`${apiAssetImageUrl()}/padlock-bg.png`;

export const getCartBgImage = (): string =>
	`${apiAssetImageUrl()}/cart-bg.png`;

export const getMessageBgImage = (): string =>
	`${apiAssetImageUrl()}/message-bg.png`;
