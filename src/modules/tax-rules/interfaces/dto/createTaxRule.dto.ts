import {
	IsArray,
	IsBoolean,
	IsEnum,
	IsMongoId,
	IsNotEmpty,
	IsNumber,
	IsOptional,
	IsString,
	MaxLength,
	Min,
} from 'class-validator';

import ChargeRulesEnum from '../../../../shared/common/charge-rules/charge-rules.enum';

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

	@IsBoolean()
	isActive: boolean;
}
