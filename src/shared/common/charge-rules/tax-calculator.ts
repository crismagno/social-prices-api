// Mirrored by social-prices/src/shared/business/charge-rules/tax-calculator.ts:
// the sale screens and the cart of the site must reach the number the API does.
import ChargeRulesEnum from './charge-rules.enum';
import {
	IChargeAddress,
	IChargeLine,
	ITaxResult,
	ITaxRule,
} from './charge-rules.type';
import { isRegionOf, isRuleCurrent, lineValueOf } from './shipping-calculator';

export interface ITaxParams {
	rules: ITaxRule[];
	lines: IChargeLine[];
	channel: ChargeRulesEnum.Channel;
	/** Where it is delivered; null or missing when it is picked up. */
	address?: IChargeAddress | null;
	/** Where each store is, by its id: what a pickup is taxed by. */
	storeAddresses?: Record<string, IChargeAddress | null | undefined> | null;
	/** When the purchase is made; now, when not given. */
	now?: Date;
}

/** Whether the rule is charged at that moment: between its dates, if any. */
export const isTaxRuleCurrent = isRuleCurrent;

const toCents = (amount: number): number => Math.round(amount * 100) / 100;

const isRuleOfLine = (
	rule: ITaxRule,
	line: IChargeLine,
	channel: ChargeRulesEnum.Channel,
	address: IChargeAddress | null,
	now: Date,
): boolean =>
	rule.isActive &&
	isTaxRuleCurrent(rule, now) &&
	(!rule.channels.length || rule.channels.includes(channel)) &&
	(!rule.storeIds.length ||
		(!!line.storeId && rule.storeIds.includes(line.storeId))) &&
	(!rule.productIds.length || rule.productIds.includes(line.productId)) &&
	isRegionOf(rule.region, address);

/** What one rule charges for the lines it fits. */
const chargeOf = (rule: ITaxRule, lines: IChargeLine[]): number => {
	if (
		rule.exemptFromAmount !== null &&
		rule.exemptFromAmount !== undefined &&
		toCents(
			lines.reduce(
				(total: number, line: IChargeLine) => total + lineValueOf(line),
				0,
			),
		) >= rule.exemptFromAmount
	) {
		return 0;
	}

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
 * taken of what the line costs after its discounts. A rule of a region is
 * charged where the sale is delivered, or where the store is when it is picked
 * up; with no address known, only the rules of anywhere are charged. A rule
 * with dates is charged only between them, and one that exempts from an
 * amount charges nothing once the lines it fits reach it.
 */
export const calculateTax = ({
	rules,
	lines,
	channel,
	address,
	storeAddresses,
	now = new Date(),
}: ITaxParams): ITaxResult => {
	const fits = (rule: ITaxRule, line: IChargeLine): boolean =>
		isRuleOfLine(
			rule,
			line,
			channel,
			address ?? (line.storeId ? storeAddresses?.[line.storeId] : null) ?? null,
			now,
		);

	const fitting = (rule: ITaxRule, of: IChargeLine[]): IChargeLine[] =>
		of.filter((line: IChargeLine) => fits(rule, line));

	const exemptions: ITaxRule[] = rules.filter(
		(rule: ITaxRule) => rule.valueType === ChargeRulesEnum.TaxValueType.EXEMPT,
	);

	const taxedLines: IChargeLine[] = lines.filter(
		(line: IChargeLine) =>
			!exemptions.some((rule: ITaxRule) => fits(rule, line)),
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
