import { IDynamicField } from '../../shared/common/dynamic-field/dynamic-field.interface';
import { parseDynamicFields } from '../../shared/common/dynamic-field/dynamic-field.utils';
import { IPricing } from '../../shared/common/pricing/pricing.interface';
import { parsePricing } from '../../shared/common/pricing/pricing.utils';

/** The columns a product and a product item share past the dimensions. */
export interface IProductUploadExtrasRow {
	location?: string;
	cost?: string;
	variableExpensesPercentage?: string;
	fixedExpensesPercentage?: string;
	profitPercentage?: string;
	dynamicFields?: string;
}

export interface IProductUploadExtras {
	location: string | null;
	pricing: IPricing | null;
	dynamicFields: IDynamicField[];
}

export interface IProductUploadExtrasError {
	message: string;
	property: string;
}

/** Between the dynamic fields of a cell, and between a field's parts. */
const FIELDS_SEPARATOR = ';';
const PARTS_SEPARATOR = '|';

/**
 * The dynamic fields as a cell writes them: "Name|TYPE|Value" separated by
 * ";" (e.g. "Material|STRING|Wood; Warranty|INT|12"), or the JSON list the
 * forms send. A value may hold "|" itself: only the first two split.
 */
export const dynamicFieldsCellOf = (cell: string): IDynamicField[] => {
	const text: string = cell.trim();

	if (text.startsWith('[')) {
		return parseDynamicFields(text);
	}

	return parseDynamicFields(
		text
			.split(FIELDS_SEPARATOR)
			.map((entry: string) => entry.trim())
			.filter(Boolean)
			.map((entry: string) => {
				const [name, type, ...value] = entry.split(PARTS_SEPARATOR);

				return {
					name: name?.trim() ?? '',
					type: (type ?? '').trim().toUpperCase() as IDynamicField['type'],
					value: value.join(PARTS_SEPARATOR).trim(),
				};
			}),
	);
};

/**
 * The dynamic fields as a cell of a downloaded spreadsheet writes them, in the
 * format the upload reads back: "Name|TYPE|Value" separated by "; ".
 */
export const dynamicFieldsCellText = (
	dynamicFields: IDynamicField[] | null | undefined,
): string =>
	(dynamicFields ?? [])
		.map(
			(field: IDynamicField) =>
				`${field.name}${PARTS_SEPARATOR}${field.type}${PARTS_SEPARATOR}${
					field.value ?? ''
				}`,
		)
		.join(`${FIELDS_SEPARATOR} `);

/** The pricing columns of a downloaded spreadsheet: empty where not informed. */
export const pricingCellsOf = (
	pricing: IPricing | null | undefined,
): {
	cost: number | string;
	variableExpensesPercentage: number | string;
	fixedExpensesPercentage: number | string;
	profitPercentage: number | string;
} => ({
	cost: pricing?.cost ?? '',
	variableExpensesPercentage: pricing?.variableExpensesPercentage ?? '',
	fixedExpensesPercentage: pricing?.fixedExpensesPercentage ?? '',
	profitPercentage: pricing?.profitPercentage ?? '',
});

/** The download columns of the location, the pricing and the dynamic fields. */
export const PRODUCT_EXTRAS_DOWNLOAD_COLUMNS = {
	location: 'Location',
	cost: 'Cost',
	variableExpensesPercentage: 'Variable Expenses %',
	fixedExpensesPercentage: 'Fixed Expenses %',
	profitPercentage: 'Profit %',
	dynamicFields: 'Dynamic Fields',
} as const;

/** The cells of those columns for one product or product item. */
export const productExtrasCellsOf = (product: {
	location?: string | null;
	pricing?: IPricing | null;
	dynamicFields?: IDynamicField[] | null;
}): Record<keyof typeof PRODUCT_EXTRAS_DOWNLOAD_COLUMNS, number | string> => ({
	location: product.location ?? '',
	...pricingCellsOf(product.pricing),
	dynamicFields: dynamicFieldsCellText(product.dynamicFields),
});

/**
 * The products made for a year: those whose years hold it, a year left open
 * on a side holding every year on that side. Products for no years are out.
 */
export const productYearFilterOf = (
	year: unknown,
): Record<string, unknown> | null => {
	const value: number = Number(year);

	if (year === null || year === undefined || `${year}`.trim() === '') {
		return null;
	}

	if (!Number.isInteger(value)) {
		return null;
	}

	return {
		yearRange: { $ne: null },
		$and: [
			{
				$or: [
					{ 'yearRange.from': null },
					{ 'yearRange.from': { $lte: value } },
				],
			},
			{
				$or: [{ 'yearRange.to': null }, { 'yearRange.to': { $gte: value } }],
			},
		],
	};
};

const messageOf = (error: unknown, fallback: string): string =>
	error instanceof Error && error.message ? error.message : fallback;

/**
 * The location, pricing and dynamic fields of a row, read and checked: each
 * problem is said in the words the upload's error list shows, and a column
 * left empty is simply not there.
 */
export const productUploadExtrasOf = (
	row: IProductUploadExtrasRow,
): { extras: IProductUploadExtras; errors: IProductUploadExtrasError[] } => {
	const errors: IProductUploadExtrasError[] = [];

	let pricing: IPricing | null = null;
	let dynamicFields: IDynamicField[] = [];

	try {
		pricing = parsePricing({
			cost: (row.cost || null) as any,
			variableExpensesPercentage: (row.variableExpensesPercentage ||
				null) as any,
			fixedExpensesPercentage: (row.fixedExpensesPercentage || null) as any,
			profitPercentage: (row.profitPercentage || null) as any,
		});
	} catch (error: unknown) {
		errors.push({
			message: messageOf(error, 'Pricing invalid!'),
			property: 'pricing',
		});
	}

	if (row.dynamicFields?.trim()) {
		try {
			dynamicFields = dynamicFieldsCellOf(row.dynamicFields);
		} catch (error: unknown) {
			errors.push({
				message:
					error instanceof SyntaxError
						? 'Dynamic Fields invalid format!'
						: messageOf(error, 'Dynamic Fields invalid!'),
				property: 'dynamicFields',
			});
		}
	}

	return {
		extras: {
			location: row.location?.trim() || null,
			pricing,
			dynamicFields,
		},
		errors,
	};
};
