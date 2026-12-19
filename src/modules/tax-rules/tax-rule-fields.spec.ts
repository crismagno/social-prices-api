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
			region: {
				countryCodes: [],
				stateCodes: [],
				cities: [],
				zipStart: null,
				zipEnd: null,
				street: null,
			},
			startAt: null,
			expireAt: null,
			exemptFromAmount: null,
			isActive: true,
		});
	});

	it('stores from when and until when it is charged', () => {
		const fields = taxRuleFieldsOf(
			dto({
				startAt: '2026-01-01T00:00:00.000Z',
				expireAt: '2026-12-31T23:59:59.000Z',
			}),
		);

		expect(fields.startAt).toEqual(new Date('2026-01-01T00:00:00.000Z'));
		expect(fields.expireAt).toEqual(new Date('2026-12-31T23:59:59.000Z'));
	});

	it('refuses a rule that expires before it starts', () => {
		expect(() =>
			taxRuleFieldsOf(
				dto({
					startAt: '2026-02-01T00:00:00.000Z',
					expireAt: '2026-01-01T00:00:00.000Z',
				}),
			),
		).toThrow(BadRequestException);
	});

	it('stores where it is charged, cleaned up and with no street', () => {
		expect(
			taxRuleFieldsOf(
				dto({
					region: {
						countryCodes: ['br', 'BR'],
						stateCodes: ['sp'],
						cities: [' São  Paulo ', 'sao paulo'],
						zipStart: '01000-000',
						zipEnd: '01999-999',
						street: 'Av. Paulista',
					} as any,
				}),
			).region,
		).toEqual({
			countryCodes: ['BR'],
			stateCodes: ['SP'],
			cities: ['São Paulo'],
			zipStart: '01000000',
			zipEnd: '01999999',
			street: null,
		});
	});

	it('refuses half a range of zip codes', () => {
		expect(() =>
			taxRuleFieldsOf(dto({ region: { zipStart: '01000-000' } })),
		).toThrow(BadRequestException);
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

	it('stores the amount it exempts from, and none for an exemption', () => {
		expect(taxRuleFieldsOf(dto()).exemptFromAmount).toBeNull();
		expect(
			taxRuleFieldsOf(dto({ exemptFromAmount: 300 })).exemptFromAmount,
		).toBe(300);
		expect(
			taxRuleFieldsOf(
				dto({ valueType: TaxValueType.EXEMPT, exemptFromAmount: 300 }),
			).exemptFromAmount,
		).toBeNull();
		expect(() => taxRuleFieldsOf(dto({ exemptFromAmount: -1 }))).toThrow(
			BadRequestException,
		);
	});
});
