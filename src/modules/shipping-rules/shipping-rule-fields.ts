import { BadRequestException } from '@nestjs/common';

import ChargeRulesEnum from '../../shared/common/charge-rules/charge-rules.enum';
import { chargeRegionOf } from '../../shared/common/charge-rules/charge-region-fields';
import CreateShippingRuleDto from './interfaces/dto/createShippingRule.dto';
import { IShippingRuleEntity } from './interfaces/shipping-rules.interface';

/** What of a shipping rule is stored: the same for a new one and a changed one. */
export type TShippingRuleFields = Pick<
	IShippingRuleEntity,
	| 'name'
	| 'description'
	| 'method'
	| 'valueType'
	| 'value'
	| 'chargeMode'
	| 'freeFromAmount'
	| 'channels'
	| 'region'
	| 'startAt'
	| 'expireAt'
	| 'isActive'
> & { productIds: string[]; storeIds: string[] };

const unique = <T>(values: T[] | null | undefined): T[] =>
	Array.from(new Set(values ?? []));

/** The rule as it is stored, or why it cannot be. Owners are checked apart. */
export const shippingRuleFieldsOf = (
	dto: CreateShippingRuleDto,
): TShippingRuleFields => {
	const { ShippingValueType, ChargeMode } = ChargeRulesEnum;

	const isFree: boolean = dto.valueType === ShippingValueType.FREE;
	const isAmount: boolean = dto.valueType === ShippingValueType.AMOUNT;

	if (!(dto.value >= 0)) {
		throw new BadRequestException('The value cannot be negative.');
	}

	if (
		dto.valueType === ShippingValueType.PERCENTAGE &&
		dto.value > ChargeRulesEnum.MAX_PERCENTAGE
	) {
		throw new BadRequestException('A percentage goes up to 100.');
	}

	if (
		dto.freeFromAmount !== null &&
		dto.freeFromAmount !== undefined &&
		!(dto.freeFromAmount >= 0)
	) {
		throw new BadRequestException(
			'The free shipping amount cannot be negative.',
		);
	}

	const startAt: Date | null = dto.startAt ? new Date(dto.startAt) : null;
	const expireAt: Date | null = dto.expireAt ? new Date(dto.expireAt) : null;

	if (startAt && expireAt && startAt.getTime() > expireAt.getTime()) {
		throw new BadRequestException('The rule must start before it expires.');
	}

	return {
		name: dto.name.trim(),
		description: dto.description?.trim() || null,
		method: ChargeRulesEnum.ShippingMethod.FIXED,
		valueType: dto.valueType,
		value: isFree ? 0 : dto.value,
		// Only a fixed amount can be charged per unit.
		chargeMode: isAmount ? dto.chargeMode : ChargeMode.PER_SALE,
		freeFromAmount: isFree ? null : dto.freeFromAmount ?? null,
		productIds: unique((dto.productIds ?? []).map(String)),
		storeIds: unique((dto.storeIds ?? []).map(String)),
		channels: unique(dto.channels),
		region: chargeRegionOf(dto.region),
		startAt,
		expireAt,
		isActive: !!dto.isActive,
	};
};
