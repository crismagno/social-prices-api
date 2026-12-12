/**
 * What a query adds to leave out the rules that expired. A rule with no date
 * never expires, and neither does one saved before there was a date.
 */
export const notExpiredFilter = (now: Date = new Date()) => ({
	$or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
});

/** The moment a rule stops being given, as it is stored: null for never. */
export const toExpiresAt = (
	value: string | Date | null | undefined,
): Date | null => {
	if (!value) {
		return null;
	}

	const date: Date = new Date(value);

	return Number.isNaN(date.getTime()) ? null : date;
};
