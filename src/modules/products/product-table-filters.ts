import { escapeRegExp } from 'lodash';
import { FilterQuery } from 'mongoose';

import { IProduct } from './interfaces/product.interface';
import { productYearFilterOf } from './product-upload-extras';

/** A table filter's value: tables send it in a list, forms send it alone. */
const filterValueOf = (value: unknown): unknown =>
	Array.isArray(value) ? value[0] : value;

const textOf = (value: unknown): string =>
	`${filterValueOf(value) ?? ''}`.trim();

const numberOf = (value: unknown): number | null => {
	const text: string = textOf(value);
	const parsed: number = Number(text);

	return text !== '' && Number.isFinite(parsed) ? parsed : null;
};

const booleanOf = (value: unknown): boolean | null => {
	const text: string = textOf(value).toLowerCase();

	if (text === 'true') {
		return true;
	}

	return text === 'false' ? false : null;
};

const dateOf = (value: unknown): Date | null => {
	const text: string = textOf(value);
	const parsed: Date = new Date(text);

	return text !== '' && !Number.isNaN(parsed.getTime()) ? parsed : null;
};

/** A range condition, or none when both of its ends are open. */
const rangeOf = <T>(
	min: T | null,
	max: T | null,
): { $gte?: T; $lte?: T } | null =>
	min === null && max === null
		? null
		: {
				...(min !== null ? { $gte: min } : {}),
				...(max !== null ? { $lte: max } : {}),
		  };

/** The measures of a product that can be filtered by a range. */
const DIMENSION_FIELDS: string[] = [
	'height',
	'width',
	'length',
	'depth',
	'diameter',
	'thickness',
	'volume',
	'weight',
];

/**
 * The values a typed dynamic field value can stand for: the text itself, and
 * the number or the boolean it spells, as the field may be of any type.
 */
const dynamicFieldValuesOf = (text: string): unknown[] => {
	const values: unknown[] = [new RegExp(escapeRegExp(text), 'i')];

	const asNumber: number | null = numberOf(text);
	const asBoolean: boolean | null = booleanOf(text);

	if (asNumber !== null) {
		values.push(asNumber);
	}

	if (asBoolean !== null) {
		values.push(asBoolean);
	}

	return values;
};

/**
 * The query for the product list's optional filters: brand, price range,
 * stock, the year the product is made for, color, size and measures, release
 * and expiration dates, and dynamic fields. A filter left out or empty adds
 * nothing.
 */
export const productTableFiltersOf = (
	filters: Record<string, unknown> | null | undefined,
): FilterQuery<IProduct> => {
	const filter: FilterQuery<IProduct> = {};

	const brand: string = textOf(filters?.brand);

	if (brand) {
		filter.brand = new RegExp(escapeRegExp(brand), 'i');
	}

	const price = rangeOf<number>(
		numberOf(filters?.priceMin),
		numberOf(filters?.priceMax),
	);

	if (price) {
		filter.price = price;
	}

	const color: string = textOf(filters?.color);

	if (color) {
		filter.colors = new RegExp(`^${escapeRegExp(color)}$`, 'i');
	}

	const size: string = textOf(filters?.size);

	if (size) {
		filter['dimensions.size'] = new RegExp(escapeRegExp(size), 'i');
	}

	const dimension: string = textOf(filters?.dimension);
	const dimensionRange = rangeOf<number>(
		numberOf(filters?.dimensionMin),
		numberOf(filters?.dimensionMax),
	);

	if (DIMENSION_FIELDS.includes(dimension) && dimensionRange) {
		filter[`dimensions.${dimension}`] = dimensionRange;
	}

	const releaseDate = rangeOf<Date>(
		dateOf(filters?.releaseDateFrom),
		dateOf(filters?.releaseDateTo),
	);

	if (releaseDate) {
		filter.releaseDate = releaseDate;
	}

	const expirationDate = rangeOf<Date>(
		dateOf(filters?.expirationDateFrom),
		dateOf(filters?.expirationDateTo),
	);

	if (expirationDate) {
		filter.expirationDate = expirationDate;
	}

	const dynamicFieldName: string = textOf(filters?.dynamicFieldName);
	const dynamicFieldValue: string = textOf(filters?.dynamicFieldValue);

	if (dynamicFieldName || dynamicFieldValue) {
		filter.dynamicFields = {
			$elemMatch: {
				...(dynamicFieldName
					? { name: new RegExp(escapeRegExp(dynamicFieldName), 'i') }
					: {}),
				...(dynamicFieldValue
					? { value: { $in: dynamicFieldValuesOf(dynamicFieldValue) } }
					: {}),
			},
		};
	}

	const inStock: boolean | null = booleanOf(filters?.inStock);

	if (inStock !== null) {
		filter.quantity = inStock ? { $gt: 0 } : { $lte: 0 };
	}

	Object.assign(
		filter,
		productYearFilterOf(filterValueOf(filters?.year)) ?? {},
	);

	return filter;
};
