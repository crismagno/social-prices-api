import { Type } from 'class-transformer';
import {
	ArrayMaxSize,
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
	Min,
	ValidateNested,
} from 'class-validator';

import ChargeRulesEnum from '../../../../shared/common/charge-rules/charge-rules.enum';

/** Where the tax is charged. Checked when saved: see chargeRegionOf. */
export class TaxRegionDto {
	@IsOptional()
	@IsArray()
	@ArrayMaxSize(ChargeRulesEnum.MAX_REGION_ITEMS)
	@IsString({ each: true })
	@MaxLength(10, { each: true })
	countryCodes?: string[];

	@IsOptional()
	@IsArray()
	@ArrayMaxSize(ChargeRulesEnum.MAX_REGION_ITEMS)
	@IsString({ each: true })
	@MaxLength(10, { each: true })
	stateCodes?: string[];

	@IsOptional()
	@IsArray()
	@ArrayMaxSize(ChargeRulesEnum.MAX_REGION_ITEMS)
	@IsString({ each: true })
	@MaxLength(ChargeRulesEnum.MAX_CITY_LENGTH, { each: true })
	cities?: string[];

	@IsOptional()
	@IsString()
	@MaxLength(20)
	zipStart?: string | null;

	@IsOptional()
	@IsString()
	@MaxLength(20)
	zipEnd?: string | null;
}

export default class CreateTaxRuleDto {
	@IsString()
	@IsNotEmpty()
	@MaxLength(ChargeRulesEnum.MAX_NAME_LENGTH)
	name: string;

	@IsOptional()
	@IsString()
	@MaxLength(ChargeRulesEnum.MAX_DESCRIPTION_LENGTH)
	description: string | null;

	@IsEnum(ChargeRulesEnum.TaxValueType)
	valueType: ChargeRulesEnum.TaxValueType;

	@IsNumber()
	@Min(0)
	value: number;

	@IsEnum(ChargeRulesEnum.ChargeMode)
	chargeMode: ChargeRulesEnum.ChargeMode;

	@IsArray()
	@IsMongoId({ each: true })
	productIds: string[];

	@IsArray()
	@IsMongoId({ each: true })
	storeIds: string[];

	@IsArray()
	@IsEnum(ChargeRulesEnum.Channel, { each: true })
	channels: ChargeRulesEnum.Channel[];

	// Missing from a client that knows no regions: anywhere.
	@IsOptional()
	@ValidateNested()
	@Type(() => TaxRegionDto)
	region?: TaxRegionDto | null;

	// Empty, the rule never exempts by amount.
	@IsOptional()
	@IsNumber()
	exemptFromAmount?: number | null;

	// Empty, the rule is charged since always.
	@IsOptional()
	@IsDateString()
	startAt?: string | null;

	// Empty, the rule is charged forever.
	@IsOptional()
	@IsDateString()
	expireAt?: string | null;

	@IsBoolean()
	isActive: boolean;
}
