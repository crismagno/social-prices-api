import { AmazonFilesService } from './amazon-files-service';
import FilesEnum from './interfaces/files.enum';

const upload = jest.fn();
const getObject = jest.fn();
const deleteObject = jest.fn();

jest.mock('aws-sdk', () => ({
	S3: jest.fn().mockImplementation(() => ({ upload, getObject, deleteObject })),
}));

const file: any = {
	originalname: 'foto.png',
	buffer: Buffer.from('abc'),
	mimetype: 'image/png',
};

describe('AmazonFilesService', () => {
	const env = { ...process.env };

	afterEach(() => {
		process.env = { ...env };
	});

	beforeEach(() => {
		jest.clearAllMocks();

		process.env.APP_ENV = 'development';
		process.env.AWS_S3_REGION = 'us-east-1';

		upload.mockImplementation((params: any) => ({
			promise: async () => ({ Key: params.Key, Bucket: params.Bucket }),
		}));
		getObject.mockReturnValue({
			promise: async () => ({ Body: Buffer.from('abc') }),
		});
		deleteObject.mockImplementation((_params: any, done: any) =>
			done(null, {}),
		);
	});

	it('by default writes at the root of the bucket, readable by address, as before', async () => {
		const service = new AmazonFilesService();

		const stored = await service.uploadFile(file);
		const params = upload.mock.calls[0][0];

		expect(params.Key).toBe(stored.Key);
		expect(params.Key).toMatch(/^foto-.+\.png$/);
		expect(params.ACL).toBe('public-read');
	});

	it('uses the bucket of its environment', async () => {
		process.env.APP_ENV = 'production';

		const service = new AmazonFilesService();

		await service.uploadFile(file);

		expect(upload.mock.calls[0][0].Bucket).toBe('social-prices-production');
		expect(service.filesFolderPath).toBe(
			'https://social-prices-production.s3.us-east-1.amazonaws.com/',
		);
	});

	it('with a folder, keeps the file inside it and private, and names it without the folder', async () => {
		const service = new AmazonFilesService({
			folder: 'chat/',
			isPublic: false,
		});

		const stored = await service.uploadFile(file);
		const params = upload.mock.calls[0][0];

		expect(params.Key).toBe(`chat/${stored.Key}`);
		expect(stored.Key).not.toContain('/');
		expect('ACL' in params).toBe(false);
	});

	it('reads and removes inside its folder', async () => {
		const service = new AmazonFilesService({ folder: 'chat/' });

		await service.getFileBufferByFilename('a.png');
		await service.deleteFile('a.png');

		expect(getObject.mock.calls[0][0].Key).toBe('chat/a.png');
		expect(deleteObject.mock.calls[0][0].Key).toBe('chat/a.png');
	});

	it("puts a part's file in its folder, and keeps the folder in the key", async () => {
		const service = new AmazonFilesService();

		const stored = await service.uploadFile(file, FilesEnum.Folder.PRODUCTS);
		const params = upload.mock.calls[0][0];

		expect(stored.Key).toMatch(/^products\/foto-.+\.png$/);
		expect(params.Key).toBe(stored.Key);
		expect(params.ACL).toBe('public-read');
	});

	it('reads and removes a key with its folder, and an old one without', async () => {
		const service = new AmazonFilesService();

		await service.getFileBufferByFilename('products/a.png');
		await service.deleteFile('old.png');

		expect(getObject.mock.calls[0][0].Key).toBe('products/a.png');
		expect(deleteObject.mock.calls[0][0].Key).toBe('old.png');
	});

	it('never lets a sent name make a path', async () => {
		const service = new AmazonFilesService();

		const stored = await service.uploadFile(
			{ ...file, originalname: '../../etc/foto.png' },
			FilesEnum.Folder.USERS,
		);

		expect(stored.Key.startsWith('users/')).toBe(true);
		expect(stored.Key.split('/')).toHaveLength(2);
	});
});
