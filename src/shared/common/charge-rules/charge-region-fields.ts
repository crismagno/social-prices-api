import { BadRequestException } from '@nestjs/common';

import { IChargeRegion } from './charge-rules.type';
import { normalizeText, zipDigitsOf } from './shipping-calculator';

/** A region as it is sent: any part may be missing. */
export type TChargeRegionInput = {
	[Key in keyof IChargeRegion]?: IChargeRegion[Key] | null;
};

/** Each text once, whatever its accents and case; the first spelling is kept. */
const uniqueTexts = (texts: string[] | null | undefined): string[] => {
	const seen: Set<string> = new Set();

	return (texts ?? [])
		.map((text: string) => `${text ?? ''}`.replace(/\s+/g, ' ').trim())
		.filter((text: string) => {
			const key: string = normalizeText(text);

			if (!key || seen.has(key)) {
				return false;
			}

			seen.add(key);

			return true;
		});
};

const codesOf = (codes: string[] | null | undefined): string[] =>
	uniqueTexts(codes).map((code: string) => code.toUpperCase());

/** The region of a rule as it is stored, or why it cannot be. */
export const chargeRegionOf = (
	region: TChargeRegionInput | null | undefined,
): Required<IChargeRegion> => {
	const zipStart: string = zipDigitsOf(region?.zipStart);
	const zipEnd: string = zipDigitsOf(region?.zipEnd);

	if (!!zipStart !== !!zipEnd) {
		throw new BadRequestException('Fill in both ends of the zip code range.');
	}

	if (zipStart && +zipStart > +zipEnd) {
		throw new BadRequestException(
			'The zip code range must start before it ends.',
		);
	}

	return {
		countryCodes: codesOf(region?.countryCodes),
		stateCodes: codesOf(region?.stateCodes),
		cities: uniqueTexts(region?.cities),
		zipStart: zipStart || null,
		zipEnd: zipEnd || null,
		street: region?.street?.replace(/\s+/g, ' ').trim() || null,
	};
};
