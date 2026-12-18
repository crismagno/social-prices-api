import { getFilesBucketName, getFilesBucketUrl } from './files-bucket';

describe('files bucket', () => {
	const env = { ...process.env };

	afterEach(() => {
		process.env = { ...env };
	});

	it('names the bucket after the environment', () => {
		process.env.APP_ENV = 'production';
		expect(getFilesBucketName()).toBe('social-prices-production');

		process.env.APP_ENV = 'development';
		expect(getFilesBucketName()).toBe('social-prices-development');
	});

	it('gives the public address of the bucket in its region', () => {
		process.env.APP_ENV = 'production';
		process.env.AWS_S3_REGION = 'us-east-1';

		expect(getFilesBucketUrl()).toBe(
			'https://social-prices-production.s3.us-east-1.amazonaws.com/',
		);
	});

	it('does not depend on NODE_ENV', () => {
		process.env.NODE_ENV = 'production';
		process.env.APP_ENV = 'development';

		expect(getFilesBucketName()).toBe('social-prices-development');
	});

	it('accepts the environment whatever its case or spacing', () => {
		process.env.APP_ENV = ' Production ';

		expect(getFilesBucketName()).toBe('social-prices-production');
	});

	it('fails when the environment is missing or unknown', () => {
		delete process.env.APP_ENV;
		expect(() => getFilesBucketName()).toThrow(/APP_ENV/);

		process.env.APP_ENV = 'staging';
		expect(() => getFilesBucketName()).toThrow(/APP_ENV/);
	});
});
