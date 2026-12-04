import { IsEnum, IsMongoId, IsOptional } from 'class-validator';

import UsersEnum from '../users.enum';

/** Each value is nullable: null goes back to the system's default. */
export default class UpdateUserSettingsDto {
	@IsOptional()
	@IsEnum(UsersEnum.SalesChartDateRange)
	salesChartDateRange: UsersEnum.SalesChartDateRange | null;

	@IsOptional()
	@IsMongoId()
	defaultSaleCustomerId: string | null;
}
