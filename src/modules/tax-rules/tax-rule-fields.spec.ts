import { BadRequestException } from '@nestjs/common';

import ChargeRulesEnum from '../../shared/common/charge-rules/charge-rules.enum';
import CreateTaxRuleDto from './interfaces/dto/createTaxRule.dto';
import { taxRuleFieldsOf } from './tax-rule-fields';

const { Channel, ChargeMode, TaxValueType } = ChargeRulesEnum;

const dto = (overrides: Partial<CreateTaxRuleDto> = {}): CreateTaxRuleDto => ({
	name: '  ICMS ',
	description: ' ',
	valueType: TaxValueType.PERCENTAGE,
	value: 5,
	chargeMode: ChargeMode.PER_UNIT,
	productIds: [],
	storeIds: [],
	channels: [],
	isActive: true,
	...overrides,
});

describe('taxRuleFieldsOf', () => {
	it('trims the texts and charges a percentage only one way', () => {
		expect(taxRuleFieldsOf(dto())).toEqual({
			name: 'ICMS',
			description: null,
			valueType: TaxValueType.PERCENTAGE,
			value: 5,
			chargeMode: ChargeMode.PER_SALE,
			productIds: [],
			storeIds: [],
			channels: [],
			isActive: true,
		});
	});

	it('refuses a percentage over 100 and a negative value', () => {
		expect(() => taxRuleFieldsOf(dto({ value: 100.5 }))).toThrow(
			BadRequestException,
		);
		expect(() =>
			taxRuleFieldsOf(dto({ valueType: TaxValueType.AMOUNT, value: -1 })),
		).toThrow(BadRequestException);
	});

	it('keeps the way of charging of a fixed amount', () => {
		expect(
			taxRuleFieldsOf(dto({ valueType: TaxValueType.AMOUNT, value: 2 }))
				.chargeMode,
		).toBe(ChargeMode.PER_UNIT);
	});

	it('stores no value for an exemption', () => {
		const fields = taxRuleFieldsOf(
			dto({ valueType: TaxValueType.EXEMPT, value: 500 }),
		);

		expect(fields.value).toBe(0);
		expect(fields.chargeMode).toBe(ChargeMode.PER_SALE);
	});

	it('keeps each product, store and channel once', () => {
		const fields = taxRuleFieldsOf(
			dto({
				productIds: ['p1', 'p1'],
				storeIds: ['s1', 's1'],
				channels: [Channel.MANUAL, Channel.MANUAL],
			}),
		);

		expect(fields.productIds).toEqual(['p1']);
		expect(fields.storeIds).toEqual(['s1']);
		expect(fields.channels).toEqual([Channel.MANUAL]);
	});
});
