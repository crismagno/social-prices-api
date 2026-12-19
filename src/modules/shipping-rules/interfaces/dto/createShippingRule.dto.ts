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

export class ShippingRegionDto {
	@IsOptional()
	@IsArray()
	@ArrayMaxSize(ChargeRulesEnum.MAX_REGION_ITEMS)
	@IsString({ each: true })
	@MaxLength(10, { each: true })
	countryCodes?: string[];

	@IsArray()
	@ArrayMaxSize(ChargeRulesEnum.MAX_REGION_ITEMS)
	@IsString({ each: true })
	@MaxLength(10, { each: true })
	stateCodes: string[];

	@IsArray()
	@ArrayMaxSize(ChargeRulesEnum.MAX_REGION_ITEMS)
	@IsString({ each: true })
	@MaxLength(ChargeRulesEnum.MAX_CITY_LENGTH, { each: true })
	cities: string[];

	@IsOptional()
	@IsString()
	@MaxLength(20)
	zipStart: string | null;

	@IsOptional()
	@IsString()
	@MaxLength(20)
	zipEnd: string | null;

	@IsOptional()
	@IsString()
	@MaxLength(ChargeRulesEnum.MAX_STREET_LENGTH)
	street: string | null;
}

export default class CreateShippingRuleDto {
	@IsString()
	@IsNotEmpty()
	@MaxLength(ChargeRulesEnum.MAX_NAME_LENGTH)
	name: string;

	@IsOptional()
	@IsString()
	@MaxLength(ChargeRulesEnum.MAX_DESCRIPTION_LENGTH)
	description: string | null;

	@IsEnum(ChargeRulesEnum.ShippingValueType)
	valueType: ChargeRulesEnum.ShippingValueType;

	@IsNumber()
	@Min(0)
	value: number;

	@IsEnum(ChargeRulesEnum.ChargeMode)
	chargeMode: ChargeRulesEnum.ChargeMode;

	@IsOptional()
	@IsNumber()
	@Min(0)
	freeFromAmount: number | null;

	@IsArray()
	@IsMongoId({ each: true })
	productIds: string[];

	@IsArray()
	@IsMongoId({ each: true })
	storeIds: string[];

	@IsArray()
	@IsEnum(ChargeRulesEnum.Channel, { each: true })
	channels: ChargeRulesEnum.Channel[];

	@ValidateNested()
	@Type(() => ShippingRegionDto)
	region: ShippingRegionDto;

	// Empty, the rule is used since always.
	@IsOptional()
	@IsDateString()
	startAt?: string | null;

	// Empty, the rule is used forever.
	@IsOptional()
	@IsDateString()
	expireAt?: string | null;

	@IsBoolean()
	isActive: boolean;
}
