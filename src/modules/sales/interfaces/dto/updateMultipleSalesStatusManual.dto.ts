import {
	ArrayNotEmpty,
	IsArray,
	IsEnum,
	IsNotEmpty,
	IsString,
} from 'class-validator';

import SalesEnum from '../sales.enum';

export default class UpdateMultipleSalesStatusManualDto {
	@IsArray()
	@ArrayNotEmpty()
	@IsString({ each: true })
	saleIds: string[];

	@IsEnum(SalesEnum.Status)
	@IsNotEmpty()
	newStatus: SalesEnum.Status;
}
