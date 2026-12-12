import { Response } from 'express';

import {
	BadRequestException,
	Controller,
	Get,
	InternalServerErrorException,
	Param,
	Res,
	UsePipes,
	ValidationPipe,
} from '@nestjs/common';

import { ValidationParamsPipe } from '../../shared/pipes/validation-params-pipe';
import { fileNameOfKey, isSafeFileKey } from './files-keys';
import { FilesService } from './files-service';

@Controller('api/v1/files')
export class FilesController {
	constructor(private _filesService: FilesService) {}

	@Get('/download/:filename')
	@UsePipes(ValidationPipe)
	public async downloadFile(
		@Param('filename', ValidationParamsPipe) filename: string,
		@Res() res: Response,
	): Promise<any> {
		// A key may carry its folder ("products/a.png"): sent encoded, one segment.
		if (!isSafeFileKey(filename)) {
			throw new BadRequestException('Invalid file name.');
		}

		const fileBuffer: Buffer | null =
			await this._filesService.getFileBufferByFilename(filename);

		if (!fileBuffer) {
			throw new InternalServerErrorException(
				'Error when attempt download file',
			);
		}

		res.set({
			'Content-Disposition': `attachment; filename=${fileNameOfKey(filename)}`,
		});

		res.send(fileBuffer);
	}
}
