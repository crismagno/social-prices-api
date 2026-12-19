import { BadRequestException } from '@nestjs/common';

import ChargeRulesEnum from '../../shared/common/charge-rules/charge-rules.enum';
import CreateShippingRuleDto from './interfaces/dto/createShippingRule.dto';
import { shippingRuleFieldsOf } from './shipping-rule-fields';

const { Channel, ChargeMode, ShippingValueType } = ChargeRulesEnum;

const dto = (
	overrides: Partial<CreateShippingRuleDto> = {},
): CreateShippingRuleDto => ({
	name: '  Campinas  ',
	description: '  ',
	valueType: ShippingValueType.AMOUNT,
	value: 15,
	chargeMode: ChargeMode.PER_SALE,
	freeFromAmount: null,
	productIds: [],
	storeIds: [],
	channels: [],
	isActive: true,
	...overrides,
	region: {
		stateCodes: [],
		cities: [],
		zipStart: null,
		zipEnd: null,
		street: null,
		...(overrides.region ?? {}),
	},
});

describe('shippingRuleFieldsOf', () => {
	it('trims the texts and keeps the rule as given', () => {
		expect(shippingRuleFieldsOf(dto())).toEqual({
			name: 'Campinas',
			description: null,
			method: ChargeRulesEnum.ShippingMethod.FIXED,
			valueType: ShippingValueType.AMOUNT,
			value: 15,
			chargeMode: ChargeMode.PER_SALE,
			freeFromAmount: null,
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
			isActive: true,
		});
	});

	it('refuses a percentage over 100 and a negative value', () => {
		expect(() =>
			shippingRuleFieldsOf(
				dto({ valueType: ShippingValueType.PERCENTAGE, value: 101 }),
			),
		).toThrow(BadRequestException);
		expect(() => shippingRuleFieldsOf(dto({ value: -1 }))).toThrow(
			BadRequestException,
		);
		expect(() => shippingRuleFieldsOf(dto({ freeFromAmount: -1 }))).toThrow(
			BadRequestException,
		);
	});

	it('stores no value and no way of charging for a free rule', () => {
		const fields = shippingRuleFieldsOf(
			dto({
				valueType: ShippingValueType.FREE,
				value: 30,
				chargeMode: ChargeMode.PER_UNIT,
				freeFromAmount: 100,
			}),
		);

		expect(fields.value).toBe(0);
		expect(fields.chargeMode).toBe(ChargeMode.PER_SALE);
		expect(fields.freeFromAmount).toBeNull();
	});

	it('charges a percentage only one way', () => {
		expect(
			shippingRuleFieldsOf(
				dto({
					valueType: ShippingValueType.PERCENTAGE,
					value: 10,
					chargeMode: ChargeMode.PER_UNIT,
				}),
			).chargeMode,
		).toBe(ChargeMode.PER_SALE);
	});

	it('asks both ends of a zip range, in order, and keeps their digits', () => {
		expect(() =>
			shippingRuleFieldsOf(dto({ region: { zipStart: '13000-000' } as any })),
		).toThrow(BadRequestException);
		expect(() =>
			shippingRuleFieldsOf(
				dto({ region: { zipStart: '13099-999', zipEnd: '13000-000' } as any }),
			),
		).toThrow(BadRequestException);
		expect(
			shippingRuleFieldsOf(
				dto({ region: { zipStart: '13000-000', zipEnd: '13099 999' } as any }),
			).region,
		).toMatchObject({ zipStart: '13000000', zipEnd: '13099999' });
	});

	it('cleans the region: trimmed, without repeats, states in capitals', () => {
		expect(
			shippingRuleFieldsOf(
				dto({
					region: {
						stateCodes: [' sp', 'SP', ''],
						cities: [' Campinas ', 'campinas', 'Valinhos', ' '],
						street: '  Rua das Flores ',
					} as any,
				}),
			).region,
		).toEqual({
			countryCodes: [],
			stateCodes: ['SP'],
			cities: ['Campinas', 'Valinhos'],
			zipStart: null,
			zipEnd: null,
			street: 'Rua das Flores',
		});
	});

	it('keeps each product, store and channel once', () => {
		const fields = shippingRuleFieldsOf(
			dto({
				productIds: ['p1', 'p1'],
				storeIds: ['s1', 's1'],
				channels: [Channel.SITE, Channel.SITE],
			}),
		);

		expect(fields.productIds).toEqual(['p1']);
		expect(fields.storeIds).toEqual(['s1']);
		expect(fields.channels).toEqual([Channel.SITE]);
	});

	it('stores its dates and refuses one that expires before it starts', () => {
		const fields = shippingRuleFieldsOf(
			dto({
				startAt: '2026-01-01T00:00:00.000Z',
				expireAt: '2026-12-31T23:59:59.000Z',
			}),
		);

		expect(fields.startAt).toEqual(new Date('2026-01-01T00:00:00.000Z'));
		expect(fields.expireAt).toEqual(new Date('2026-12-31T23:59:59.000Z'));

		expect(() =>
			shippingRuleFieldsOf(
				dto({
					startAt: '2026-02-01T00:00:00.000Z',
					expireAt: '2026-01-01T00:00:00.000Z',
				}),
			),
		).toThrow(BadRequestException);
	});
});
