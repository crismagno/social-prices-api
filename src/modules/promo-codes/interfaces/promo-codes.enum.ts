namespace PromoCodesEnum {
	/** Letters, digits, dash and underscore, as it is typed at a checkout. */
	export const CODE_PATTERN: RegExp = /^[A-Z0-9_-]{3,30}$/;
}

export default PromoCodesEnum;
