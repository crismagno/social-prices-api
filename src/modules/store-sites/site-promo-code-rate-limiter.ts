import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const WINDOW_MS = 60_000;
const PRUNE_EVERY_MS = 10_000;

/** How many codes one visitor may try on one site in a minute. */
export const PROMO_CODE_CHECKS_PER_MINUTE = 10;

/**
 * Anyone may type a promo code on a site, so guessing them is slowed down: a
 * visitor gets a few tries a minute on each site. Counted in memory, by the
 * address of the connection, as the orders of the site are.
 */
@Injectable()
export class SitePromoCodeRateLimiter {
	private readonly _attemptsByKey: Map<string, number[]> = new Map();

	private _lastPruneAt: number = 0;

	/** Counts this try, or refuses it with 429 without counting it. */
	public assertAllowed(address: string, slug: string): void {
		const now: number = Date.now();

		this._prune(now);

		const key: string = `${slug}:${address || 'unknown'}`;

		const attempts: number[] = (this._attemptsByKey.get(key) ?? []).filter(
			(at: number) => now - at < WINDOW_MS,
		);

		if (attempts.length >= PROMO_CODE_CHECKS_PER_MINUTE) {
			throw new HttpException(
				{
					code: 'SITE_PROMO_CODE_TOO_MANY_ATTEMPTS',
					message: 'Too many codes tried. Try again in a minute.',
				},
				HttpStatus.TOO_MANY_REQUESTS,
			);
		}

		this._attemptsByKey.set(key, [...attempts, now]);
	}

	private _prune(now: number): void {
		if (now - this._lastPruneAt < PRUNE_EVERY_MS) {
			return;
		}

		this._lastPruneAt = now;

		this._attemptsByKey.forEach((attempts: number[], key: string) => {
			if (!attempts.some((at: number) => now - at < WINDOW_MS)) {
				this._attemptsByKey.delete(key);
			}
		});
	}
}
