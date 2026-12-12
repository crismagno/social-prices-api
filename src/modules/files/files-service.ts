import * as AWS from 'aws-sdk';

// file: aws-s3 > src > app.service.ts
import { Injectable, Logger } from '@nestjs/common';

import { AmazonFilesService } from './amazon-files-service';
import { compressImage } from './image-compression';
import { IFilesServiceFactory } from './interfaces/files-service-factory.interface';
import FilesEnum from './interfaces/files.enum';
import { LocalFilesService } from './local-files-service';

@Injectable()
export class FilesService {
	//#region Private properties

	private readonly _logger: Logger;

	private readonly _filesServiceFactory: IFilesServiceFactory;

	//#endregion

	//#region Constructor

	constructor() {
		this._logger = new Logger(FilesService.name);

		const useLocalFiles: boolean = Boolean(
			process.env?.USE_LOCAL_FILES === 'true',
		);

		if (useLocalFiles) {
			this._filesServiceFactory = new LocalFilesService();
		} else {
			this._filesServiceFactory = new AmazonFilesService();
		}
	}

	//#endregion

	//#region Public methods

	/**
	 * Stores a file in the folder of the part of the platform it belongs to;
	 * one that belongs to none goes to the folder of the others.
	 */
	public async uploadFile(
		file: Express.Multer.File,
		folder: FilesEnum.Folder = FilesEnum.Folder.OTHER,
	): Promise<AWS.S3.ManagedUpload.SendData> {
		// Pictures are stored lighter, in the format they came in.
		const fileToStore: Express.Multer.File = await compressImage(file);

		return this._filesServiceFactory.uploadFile(fileToStore, folder);
	}

	public async uploadFiles(
		files: Express.Multer.File[],
		folder: FilesEnum.Folder = FilesEnum.Folder.OTHER,
	): Promise<AWS.S3.ManagedUpload.SendData[]> {
		const result: AWS.S3.ManagedUpload.SendData[] = [];

		for await (const file of files) {
			const responseUploadFile: AWS.S3.ManagedUpload.SendData =
				await this.uploadFile(file, folder);
			result.push(responseUploadFile);
		}

		return result;
	}

	public async getUploadFilesUrl(
		files: Express.Multer.File[],
		folder: FilesEnum.Folder = FilesEnum.Folder.OTHER,
	): Promise<string[]> {
		if (!files?.length) {
			return [];
		}

		const result: AWS.S3.ManagedUpload.SendData[] = await this.uploadFiles(
			files,
			folder,
		);

		return result.map(
			(responseFile: AWS.S3.ManagedUpload.SendData) => responseFile.Key,
		);
	}

	public async deleteFile(filename: string): Promise<any> {
		return this._filesServiceFactory.deleteFile(filename);
	}

	public async deleteFiles(
		filenames: string[],
	): Promise<AWS.S3.DeleteObjectOutput[]> {
		const result: AWS.S3.DeleteObjectOutput[] = [];

		for await (const filename of filenames) {
			const responseDeleteFile: AWS.S3.DeleteObjectOutput =
				await this.deleteFile(filename);
			result.push(responseDeleteFile);
		}

		return result;
	}

	public getFilenameByFilename(filename: string): string {
		return `${this._filesServiceFactory.filesFolderPath}${filename}`;
	}

	public async getFileBufferByFilename(
		filename: string,
	): Promise<Buffer | null> {
		return this._filesServiceFactory.getFileBufferByFilename(filename);
	}

	//#endregion
}
