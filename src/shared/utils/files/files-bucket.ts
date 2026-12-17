import AppEnum from '../../common/global/app.enum';

/** Every environment has its own bucket: `social-prices-<environment>`. */
const BUCKET_PREFIX: string = 'social-prices';

/** The environments that have a bucket, as `APP_ENV` names them. */
const BUCKET_ENVIRONMENTS: string[] = [
	AppEnum.Environment.DEVELOPMENT,
	AppEnum.Environment.PRODUCTION,
];

/**
 * The environment whose bucket is used, from `APP_ENV`. It is not `NODE_ENV`:
 * the deployed image always runs with `NODE_ENV=production`, whichever
 * environment it is deployed to.
 *
 * Fails when `APP_ENV` is missing or unknown, so files are never written to
 * the bucket of another environment by default.
 */
const _bucketEnvironment = (): string => {
	const environment: string = process.env.APP_ENV?.trim().toLowerCase();

	if (!BUCKET_ENVIRONMENTS.includes(environment)) {
		throw new Error(
			`APP_ENV must be one of: ${BUCKET_ENVIRONMENTS.join(
				', ',
			)}. It names the files bucket (${BUCKET_PREFIX}-<APP_ENV>).`,
		);
	}

	return environment;
};

/** The bucket of this environment, e.g. `social-prices-production`. */
export const getFilesBucketName = (): string =>
	`${BUCKET_PREFIX}-${_bucketEnvironment()}`;

/** The public address of the bucket, with the trailing slash. */
export const getFilesBucketUrl = (): string =>
	`https://${getFilesBucketName()}.s3.${
		process.env.AWS_S3_REGION
	}.amazonaws.com/`;
