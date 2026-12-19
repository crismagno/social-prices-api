import { ITaxRule } from '../../shared/common/charge-rules/charge-rules.type';
import { ITaxRuleEntity } from './interfaces/tax-rules.interface';

/** A stored tax rule as the calculator reads it. */
export const toTaxRule = (rule: ITaxRuleEntity): ITaxRule => ({
	_id: String(rule._id),
	name: rule.name,
	valueType: rule.valueType,
	value: rule.value,
	chargeMode: rule.chargeMode,
	productIds: (rule.productIds ?? []).map(String),
	storeIds: (rule.storeIds ?? []).map(String),
	channels: rule.channels ?? [],
	region: {
		countryCodes: rule.region?.countryCodes ?? [],
		stateCodes: rule.region?.stateCodes ?? [],
		cities: rule.region?.cities ?? [],
		zipStart: rule.region?.zipStart ?? null,
		zipEnd: rule.region?.zipEnd ?? null,
		street: null,
	},
	exemptFromAmount: rule.exemptFromAmount ?? null,
	startAt: rule.startAt ?? null,
	expireAt: rule.expireAt ?? null,
	isActive: rule.isActive,
});
