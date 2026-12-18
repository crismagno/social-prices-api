// Mirrored by social-prices/src/shared/business/charge-rules/tax-calculator.ts:
// the sale screens and the cart of the site must reach the number the API does.
import ChargeRulesEnum from './charge-rules.enum';
import { IChargeLine, ITaxResult, ITaxRule } from './charge-rules.type';
import { lineValueOf } from './shipping-calculator';

export interface ITaxParams {
	rules: ITaxRule[];
	lines: IChargeLine[];
	channel: ChargeRulesEnum.Channel;
}

const toCents = (amount: number): number => Math.round(amount * 100) / 100;

const isRuleOfLine = (
	rule: ITaxRule,
	line: IChargeLine,
	channel: ChargeRulesEnum.Channel,
): boolean =>
	rule.isActive &&
	(!rule.channels.length || rule.channels.includes(channel)) &&
	(!rule.storeIds.length ||
		(!!line.storeId && rule.storeIds.includes(line.storeId))) &&
	(!rule.productIds.length || rule.productIds.includes(line.productId));

/** What one rule charges for the lines it fits. */
const chargeOf = (rule: ITaxRule, lines: IChargeLine[]): number => {
	if (rule.valueType === ChargeRulesEnum.TaxValueType.PERCENTAGE) {
		return lines.reduce(
			(total: number, line: IChargeLine) =>
				total + (lineValueOf(line) * rule.value) / 100,
			0,
		);
	}

	if (rule.chargeMode === ChargeRulesEnum.ChargeMode.PER_UNIT) {
		return (
			rule.value *
			lines.reduce(
				(total: number, line: IChargeLine) => total + line.quantity,
				0,
			)
		);
	}

	return rule.value;
};

/**
 * The tax of a purchase. A line an exemption fits pays nothing at all; every
 * other rule that fits a line is charged, and they add up. A percentage is
 * taken of what the line costs after its discounts.
 */
export const calculateTax = ({
	rules,
	lines,
	channel,
}: ITaxParams): ITaxResult => {
	const fitting = (rule: ITaxRule, of: IChargeLine[]): IChargeLine[] =>
		of.filter((line: IChargeLine) => isRuleOfLine(rule, line, channel));

	const exemptions: ITaxRule[] = rules.filter(
		(rule: ITaxRule) => rule.valueType === ChargeRulesEnum.TaxValueType.EXEMPT,
	);

	const taxedLines: IChargeLine[] = lines.filter(
		(line: IChargeLine) =>
			!exemptions.some((rule: ITaxRule) => isRuleOfLine(rule, line, channel)),
	);

	const names: string[] = [];
	let amount: number = 0;

	for (const rule of rules) {
		if (rule.valueType === ChargeRulesEnum.TaxValueType.EXEMPT) {
			continue;
		}

		const ruleLines: IChargeLine[] = fitting(rule, taxedLines);

		if (!ruleLines.length) {
			continue;
		}

		const charge: number = chargeOf(rule, ruleLines);

		if (charge > 0) {
			amount += charge;
			names.push(rule.name);
		}
	}

	return { amount: toCents(amount), names };
};
