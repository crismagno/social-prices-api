import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export default class CheckSitePromoCodeDto {
	@IsString()
	@IsNotEmpty()
	@MaxLength(30)
	code: string;
}
