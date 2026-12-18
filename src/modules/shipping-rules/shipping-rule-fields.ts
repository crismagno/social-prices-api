import { BadRequestException } from '@nestjs/common';

import ChargeRulesEnum from '../../shared/common/charge-rules/charge-rules.enum';
import { IShippingRegion } from '../../shared/common/charge-rules/charge-rules.type';
import {
	normalizeText,
	zipDigitsOf,
} from '../../shared/common/charge-rules/shipping-calculator';
import CreateShippingRuleDto, {
	ShippingRegionDto,
} from './interfaces/dto/createShippingRule.dto';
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
	| 'isActive'
> & { productIds: string[]; storeIds: string[] };

const unique = <T>(values: T[] | null | undefined): T[] =>
	Array.from(new Set(values ?? []));

/** Each text once, whatever its accents and case; the first spelling is kept. */
const uniqueTexts = (texts: string[] | null | undefined): string[] => {
	const seen: Set<string> = new Set();

	return (texts ?? [])
		.map((text: string) => `${text ?? ''}`.replace(/\s+/g, ' ').trim())
		.filter((text: string) => {
			const key: string = normalizeText(text);

			if (!key || seen.has(key)) {
				return false;
			}

			seen.add(key);

			return true;
		});
};

const regionOf = (
	region: ShippingRegionDto | null | undefined,
): IShippingRegion => {
	const zipStart: string = zipDigitsOf(region?.zipStart);
	const zipEnd: string = zipDigitsOf(region?.zipEnd);

	if (!!zipStart !== !!zipEnd) {
		throw new BadRequestException('Fill in both ends of the zip code range.');
	}

	if (zipStart && +zipStart > +zipEnd) {
		throw new BadRequestException(
			'The zip code range must start before it ends.',
		);
	}

	return {
		stateCodes: uniqueTexts(region?.stateCodes).map((stateCode: string) =>
			stateCode.toUpperCase(),
		),
		cities: uniqueTexts(region?.cities),
		zipStart: zipStart || null,
		zipEnd: zipEnd || null,
		street: region?.street?.replace(/\s+/g, ' ').trim() || null,
	};
};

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
		region: regionOf(dto.region),
		isActive: !!dto.isActive,
	};
};
