import FilesEnum from './files.enum';

export interface IFilesServiceFactory {
	/**
	 * Stores the file, in a folder when one is given; its key (what is kept
	 * and asked for later) carries that folder.
	 */
	uploadFile: (
		file: Express.Multer.File,
		folder?: FilesEnum.Folder,
	) => Promise<AWS.S3.ManagedUpload.SendData>;

	deleteFile: (filename: string) => Promise<any>;
	filesFolderPath: string;
	getFileBufferByFilename: (filename: string) => Promise<Buffer | null>;
}
