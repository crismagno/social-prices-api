// Mirrored by social-prices/src/shared/business/charge-rules/shipping-calculator.ts:
// the sale screens and the cart of the site must reach the number the API does.
import ChargeRulesEnum from './charge-rules.enum';
import {
	IChargeAddress,
	IChargeLine,
	IShippingRegion,
	IShippingResult,
	IShippingRule,
} from './charge-rules.type';

export interface IShippingParams {
	rules: IShippingRule[];
	lines: IChargeLine[];
	/** Where it is delivered; null when it is not known yet. */
	address: IChargeAddress | null;
	channel: ChargeRulesEnum.Channel;
	/** False for a pickup, which never pays shipping. */
	isDelivery: boolean;
}

const toCents = (amount: number): number => Math.round(amount * 100) / 100;

/** A text as it is compared: no accents, lower case, single spaces. */
export const normalizeText = (text: string | null | undefined): string =>
	(text ?? '')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/\s+/g, ' ')
		.trim();

/** Only the digits of a zip code, so a dash or a space changes nothing. */
export const zipDigitsOf = (zip: string | null | undefined): string =>
	(zip ?? '').replace(/\D/g, '');

/** What a line costs after its discounts; never below zero. */
export const lineValueOf = (line: IChargeLine): number =>
	Math.max(line.price * line.quantity - (line.discount ?? 0), 0);

const STREET: number = 4;
const ZIP: number = 3;
const CITY: number = 2;
const STATE: number = 1;
const ANYWHERE: number = 0;

/** How narrow the region of a rule is: the narrowest part it sets. */
const regionRankOf = (region: IShippingRegion): number => {
	if (normalizeText(region.street)) {
		return STREET;
	}

	if (zipDigitsOf(region.zipStart) && zipDigitsOf(region.zipEnd)) {
		return ZIP;
	}

	if (region.cities.length) {
		return CITY;
	}

	return region.stateCodes.length ? STATE : ANYWHERE;
};

/** Every part the region sets must fit the address. */
const isRegionOf = (
	region: IShippingRegion,
	address: IChargeAddress,
): boolean => {
	if (
		region.stateCodes.length &&
		!region.stateCodes
			.map(normalizeText)
			.includes(normalizeText(address.stateCode))
	) {
		return false;
	}

	if (
		region.cities.length &&
		!region.cities.map(normalizeText).includes(normalizeText(address.city))
	) {
		return false;
	}

	const zipStart: string = zipDigitsOf(region.zipStart);
	const zipEnd: string = zipDigitsOf(region.zipEnd);

	if (zipStart && zipEnd) {
		const zip: string = zipDigitsOf(address.zip);

		if (!zip || +zip < +zipStart || +zip > +zipEnd) {
			return false;
		}
	}

	const street: string = normalizeText(region.street);

	if (street && !normalizeText(address.street).includes(street)) {
		return false;
	}

	return true;
};

const isRuleOfLine = (
	rule: IShippingRule,
	line: IChargeLine,
	address: IChargeAddress,
	channel: ChargeRulesEnum.Channel,
): boolean =>
	rule.isActive &&
	(!rule.channels.length || rule.channels.includes(channel)) &&
	(!rule.storeIds.length ||
		(!!line.storeId && rule.storeIds.includes(line.storeId))) &&
	(!rule.productIds.length || rule.productIds.includes(line.productId)) &&
	isRegionOf(rule.region, address);

/**
 * The rule a line uses among the ones that fit it: the one naming its product
 * first, then the narrower region, then the one naming its store, then the one
 * changed last.
 */
const bestRuleOf = (rules: IShippingRule[]): IShippingRule | null => {
	const rankOf = (rule: IShippingRule): number[] => [
		rule.productIds.length ? 1 : 0,
		regionRankOf(rule.region),
		rule.storeIds.length ? 1 : 0,
		new Date(rule.updatedAt).getTime() || 0,
	];

	return rules.reduce((best: IShippingRule | null, rule: IShippingRule) => {
		if (!best) {
			return rule;
		}

		const bestRank: number[] = rankOf(best);
		const rank: number[] = rankOf(rule);

		for (let index: number = 0; index < rank.length; index++) {
			if (rank[index] !== bestRank[index]) {
				return rank[index] > bestRank[index] ? rule : best;
			}
		}

		return best;
	}, null);
};

/** What one rule charges for the lines that use it. */
const chargeOf = (rule: IShippingRule, lines: IChargeLine[]): number => {
	const value: number = lines.reduce(
		(total: number, line: IChargeLine) => total + lineValueOf(line),
		0,
	);

	if (
		rule.valueType === ChargeRulesEnum.ShippingValueType.FREE ||
		(rule.freeFromAmount !== null &&
			rule.freeFromAmount !== undefined &&
			toCents(value) >= rule.freeFromAmount)
	) {
		return 0;
	}

	if (rule.valueType === ChargeRulesEnum.ShippingValueType.PERCENTAGE) {
		return (value * rule.value) / 100;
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
 * The shipping of a purchase. Each line uses the rule that fits it best, and
 * every rule used is charged for its own lines: once, per unit or as a
 * percentage of them. A line no rule delivers makes the whole purchase one
 * that cannot be delivered, and nothing is charged.
 */
export const calculateShipping = ({
	rules,
	lines,
	address,
	channel,
	isDelivery,
}: IShippingParams): IShippingResult => {
	if (!isDelivery || !lines.length) {
		return { amount: 0, names: [], isDeliverable: true };
	}

	if (!address) {
		return { amount: 0, names: [], isDeliverable: false };
	}

	const used: { rule: IShippingRule; lines: IChargeLine[] }[] = [];

	for (const line of lines) {
		const rule: IShippingRule | null = bestRuleOf(
			rules.filter((candidate: IShippingRule) =>
				isRuleOfLine(candidate, line, address, channel),
			),
		);

		if (!rule) {
			return { amount: 0, names: [], isDeliverable: false };
		}

		const entry = used.find((item) => item.rule._id === rule._id);

		if (entry) {
			entry.lines.push(line);
		} else {
			used.push({ rule, lines: [line] });
		}
	}

	return {
		amount: toCents(
			used.reduce(
				(total: number, item) => total + chargeOf(item.rule, item.lines),
				0,
			),
		),
		names: used.map((item) => item.rule.name),
		isDeliverable: true,
	};
};
