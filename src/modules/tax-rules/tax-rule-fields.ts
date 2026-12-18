import { BadRequestException } from '@nestjs/common';

import ChargeRulesEnum from '../../shared/common/charge-rules/charge-rules.enum';
import CreateTaxRuleDto from './interfaces/dto/createTaxRule.dto';
import { ITaxRuleEntity } from './interfaces/tax-rules.interface';

/** What of a tax rule is stored: the same for a new one and a changed one. */
export type TTaxRuleFields = Pick<
	ITaxRuleEntity,
	| 'name'
	| 'description'
	| 'valueType'
	| 'value'
	| 'chargeMode'
	| 'channels'
	| 'isActive'
> & { productIds: string[]; storeIds: string[] };

const unique = <T>(values: T[] | null | undefined): T[] =>
	Array.from(new Set(values ?? []));

/** The rule as it is stored, or why it cannot be. Owners are checked apart. */
export const taxRuleFieldsOf = (dto: CreateTaxRuleDto): TTaxRuleFields => {
	const { TaxValueType, ChargeMode } = ChargeRulesEnum;

	const isExempt: boolean = dto.valueType === TaxValueType.EXEMPT;

	if (!(dto.value >= 0)) {
		throw new BadRequestException('The value cannot be negative.');
	}

	if (
		dto.valueType === TaxValueType.PERCENTAGE &&
		dto.value > ChargeRulesEnum.MAX_PERCENTAGE
	) {
		throw new BadRequestException('A percentage goes up to 100.');
	}

	return {
		name: dto.name.trim(),
		description: dto.description?.trim() || null,
		valueType: dto.valueType,
		value: isExempt ? 0 : dto.value,
		// Only a fixed amount can be charged per unit.
		chargeMode:
			dto.valueType === TaxValueType.AMOUNT
				? dto.chargeMode
				: ChargeMode.PER_SALE,
		productIds: unique((dto.productIds ?? []).map(String)),
		storeIds: unique((dto.storeIds ?? []).map(String)),
		channels: unique(dto.channels),
		isActive: !!dto.isActive,
	};
};
