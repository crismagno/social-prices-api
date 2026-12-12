import DynamicFieldEnum from '../../shared/common/dynamic-field/dynamic-field.enum';
import {
	dynamicFieldsCellOf,
	dynamicFieldsCellText,
	productExtrasCellsOf,
	productUploadExtrasOf,
	productYearFilterOf,
} from './product-upload-extras';

describe('dynamicFieldsCellOf', () => {
	it('reads "Name|TYPE|Value" entries separated by ";"', () => {
		expect(
			dynamicFieldsCellOf(
				'Material|string|Wood; Warranty|INT|12; Waterproof|BOOLEAN|true',
			),
		).toEqual([
			{ name: 'Material', type: DynamicFieldEnum.Type.STRING, value: 'Wood' },
			{ name: 'Warranty', type: DynamicFieldEnum.Type.INT, value: 12 },
			{ name: 'Waterproof', type: DynamicFieldEnum.Type.BOOLEAN, value: true },
		]);
	});

	it('keeps a "|" inside a value', () => {
		expect(dynamicFieldsCellOf('Note|STRING|a|b')[0].value).toBe('a|b');
	});

	it('reads the JSON list the forms send', () => {
		expect(
			dynamicFieldsCellOf('[{"name":"Size","type":"DECIMAL","value":"1.5"}]'),
		).toEqual([
			{ name: 'Size', type: DynamicFieldEnum.Type.DECIMAL, value: 1.5 },
		]);
	});
});

describe('productUploadExtrasOf', () => {
	it('gives nothing for empty columns', () => {
		expect(productUploadExtrasOf({})).toEqual({
			extras: { location: null, pricing: null, dynamicFields: [] },
			errors: [],
		});
	});

	it('reads the location, the pricing and the dynamic fields', () => {
		const { extras, errors } = productUploadExtrasOf({
			location: ' Shelf A3 ',
			cost: '10.5',
			profitPercentage: '30',
			dynamicFields: 'Material|STRING|Wood',
		});

		expect(errors).toEqual([]);
		expect(extras).toEqual({
			location: 'Shelf A3',
			pricing: {
				cost: 10.5,
				variableExpensesPercentage: null,
				fixedExpensesPercentage: null,
				profitPercentage: 30,
			},
			dynamicFields: [
				{ name: 'Material', type: DynamicFieldEnum.Type.STRING, value: 'Wood' },
			],
		});
	});

	it('says what is wrong instead of throwing', () => {
		const { errors } = productUploadExtrasOf({
			cost: 'abc',
			profitPercentage: '150',
			dynamicFields: 'Material|COLOR|Wood',
		});

		expect(errors.map((error) => error.property)).toEqual([
			'pricing',
			'dynamicFields',
		]);
	});

	it('says a broken JSON list is a bad format', () => {
		expect(
			productUploadExtrasOf({ dynamicFields: '[{"name":' }).errors[0].message,
		).toBe('Dynamic Fields invalid format!');
	});
});

describe('download cells', () => {
	it('writes the dynamic fields the way the upload reads them back', () => {
		const fields = [
			{ name: 'Material', type: DynamicFieldEnum.Type.STRING, value: 'Wood' },
			{ name: 'Warranty', type: DynamicFieldEnum.Type.INT, value: 12 },
		];

		const text = dynamicFieldsCellText(fields);

		expect(text).toBe('Material|STRING|Wood; Warranty|INT|12');
		expect(dynamicFieldsCellOf(text)).toEqual(fields);
	});

	it('leaves empty what was not informed', () => {
		expect(productExtrasCellsOf({})).toEqual({
			location: '',
			cost: '',
			variableExpensesPercentage: '',
			fixedExpensesPercentage: '',
			profitPercentage: '',
			dynamicFields: '',
		});
	});
});

describe('productYearFilterOf', () => {
	it('finds the products whose years hold the year asked', () => {
		expect(productYearFilterOf('2020')).toEqual({
			yearRange: { $ne: null },
			$and: [
				{
					$or: [
						{ 'yearRange.from': null },
						{ 'yearRange.from': { $lte: 2020 } },
					],
				},
				{
					$or: [{ 'yearRange.to': null }, { 'yearRange.to': { $gte: 2020 } }],
				},
			],
		});
	});

	it('asks nothing for an empty or broken year', () => {
		expect(productYearFilterOf('')).toBeNull();
		expect(productYearFilterOf(null)).toBeNull();
		expect(productYearFilterOf('20.5')).toBeNull();
	});
});
