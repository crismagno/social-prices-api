import {
	ArrayNotEmpty,
	IsArray,
	IsEnum,
	IsNotEmpty,
	IsString,
} from 'class-validator';

import SalesEnum from '../sales.enum';

export default class UpdateMultipleSalesPaymentStatusManualDto {
	@IsArray()
	@ArrayNotEmpty()
	@IsString({ each: true })
	saleIds: string[];

	@IsEnum(SalesEnum.PaymentStatus)
	@IsNotEmpty()
	newPaymentStatus: SalesEnum.PaymentStatus;
}
