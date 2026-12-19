import { BadRequestException } from '@nestjs/common';

import { chargeRegionOf } from '../../shared/common/charge-rules/charge-region-fields';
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
	| 'region'
	| 'exemptFromAmount'
	| 'startAt'
	| 'expireAt'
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

	if (
		dto.exemptFromAmount !== null &&
		dto.exemptFromAmount !== undefined &&
		!(dto.exemptFromAmount >= 0)
	) {
		throw new BadRequestException('The exemption amount cannot be negative.');
	}

	const startAt: Date | null = dto.startAt ? new Date(dto.startAt) : null;
	const expireAt: Date | null = dto.expireAt ? new Date(dto.expireAt) : null;

	if (startAt && expireAt && startAt.getTime() > expireAt.getTime()) {
		throw new BadRequestException('The rule must start before it expires.');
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
		// A tax has no street: whatever is sent as one is dropped.
		region: chargeRegionOf({ ...dto.region, street: null }),
		startAt,
		expireAt,
		// An exemption already charges nothing.
		exemptFromAmount: isExempt ? null : dto.exemptFromAmount ?? null,
		isActive: !!dto.isActive,
	};
};
