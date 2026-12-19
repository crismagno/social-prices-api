import { IShippingRule } from '../../shared/common/charge-rules/charge-rules.type';
import { IShippingRuleEntity } from './interfaces/shipping-rules.interface';

/** A stored shipping rule as the calculator reads it. */
export const toShippingRule = (rule: IShippingRuleEntity): IShippingRule => ({
	_id: String(rule._id),
	name: rule.name,
	valueType: rule.valueType,
	value: rule.value,
	chargeMode: rule.chargeMode,
	freeFromAmount: rule.freeFromAmount ?? null,
	productIds: (rule.productIds ?? []).map(String),
	storeIds: (rule.storeIds ?? []).map(String),
	channels: rule.channels ?? [],
	region: {
		countryCodes: rule.region?.countryCodes ?? [],
		stateCodes: rule.region?.stateCodes ?? [],
		cities: rule.region?.cities ?? [],
		zipStart: rule.region?.zipStart ?? null,
		zipEnd: rule.region?.zipEnd ?? null,
		street: rule.region?.street ?? null,
	},
	startAt: rule.startAt ?? null,
	expireAt: rule.expireAt ?? null,
	isActive: rule.isActive,
	updatedAt: rule.updatedAt,
});
