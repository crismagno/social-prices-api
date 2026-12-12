import PriceRulesEnum from '../../../../shared/common/price-rules/price-rules.enum';
import {
	IsArray,
	IsBoolean,
	IsDateString,
	IsEnum,
	IsMongoId,
	IsNotEmpty,
	IsNumber,
	IsOptional,
	IsString,
	MaxLength,
} from 'class-validator';

export default class CreatePromoCodeDto {
	@IsString()
	@IsNotEmpty()
	@MaxLength(200)
	name: string;

	@IsString()
	@IsNotEmpty()
	@MaxLength(30)
	code: string;

	@IsString()
	@IsOptional()
	description: string | null;

	@IsEnum(PriceRulesEnum.Type)
	type: PriceRulesEnum.Type;

	@IsEnum(PriceRulesEnum.ValueType)
	valueType: PriceRulesEnum.ValueType;

	@IsNumber()
	value: number;

	@IsArray()
	@IsMongoId({ each: true })
	productIds: string[];

	@IsArray()
	@IsOptional()
	@IsMongoId({ each: true })
	storeIds: string[];

	@IsNumber()
	@IsOptional()
	minQuantity: number | null;

	@IsBoolean()
	useOnSite: boolean;

	@IsBoolean()
	isActive: boolean;

	/** An ISO date; empty for a rule that never expires. */
	@IsOptional()
	@IsDateString()
	expiresAt: string | null;
}
