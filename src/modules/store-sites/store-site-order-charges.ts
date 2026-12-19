import { BadRequestException } from '@nestjs/common';

import { CreateAddressDto } from '../../shared/common/address/CreateAddress.dto';
import ChargeRulesEnum from '../../shared/common/charge-rules/charge-rules.enum';
import {
	IChargeAddress,
	IChargeLine,
	IShippingResult,
	IShippingRule,
	ITaxResult,
	ITaxRule,
} from '../../shared/common/charge-rules/charge-rules.type';
import { calculateShipping } from '../../shared/common/charge-rules/shipping-calculator';
import { calculateTax } from '../../shared/common/charge-rules/tax-calculator';
import { SaleAmountNoteDto } from '../sales/interfaces/dto/createSale.dto';
import { IStoreSiteCheckout } from './interfaces/store-site.interface';

type TOrderAddress = Partial<
	Pick<CreateAddressDto, 'address1' | 'city' | 'state' | 'zip' | 'country'>
>;

/** An address of a sale or of a store, as the rules read it. */
export const toChargeAddress = (
	address: TOrderAddress | null | undefined,
): IChargeAddress | null =>
	address
		? {
				countryCode: address.country?.code ?? null,
				stateCode: address.state?.code ?? null,
				city: address.city ?? null,
				zip: address.zip ?? null,
				street: address.address1 ?? null,
		  }
		: null;

export interface ISiteOrderCharges {
	/** Null when the site charges none, or the order is picked up. */
	shipping: SaleAmountNoteDto | null;
	/** Null when the site charges none, or no rule charges any. */
	tax: SaleAmountNoteDto | null;
}

/**
 * What an order of the site pays besides its products, by the rules of the
 * store. Worked out here whatever the browser showed. An order that is to be
 * delivered where no rule reaches is refused.
 */
export const siteOrderChargesOf = ({
	checkout,
	shippingRules,
	taxRules,
	lines,
	address,
	storeAddress,
}: {
	checkout: Pick<IStoreSiteCheckout, 'isShippingCharged' | 'isTaxCharged'>;
	shippingRules: IShippingRule[];
	taxRules: ITaxRule[];
	lines: IChargeLine[];
	/** Where it is delivered; null, the store hands it over. */
	address: TOrderAddress | null;
	/** Where the store is: what an order that is picked up is taxed by. */
	storeAddress?: TOrderAddress | null;
}): ISiteOrderCharges => {
	const channel: ChargeRulesEnum.Channel = ChargeRulesEnum.Channel.SITE;

	let shipping: SaleAmountNoteDto | null = null;

	if (checkout.isShippingCharged && address) {
		const result: IShippingResult = calculateShipping({
			rules: shippingRules,
			lines,
			address: toChargeAddress(address),
			channel,
			isDelivery: true,
		});

		if (!result.isDeliverable) {
			throw new BadRequestException({
				code: 'SITE_ORDER_NOT_DELIVERABLE',
				message: 'This store does not deliver to this address.',
			});
		}

		shipping = {
			amount: result.amount,
			note: result.names.join(', ') || null,
		};
	}

	let tax: SaleAmountNoteDto | null = null;

	if (checkout.isTaxCharged) {
		const result: ITaxResult = calculateTax({
			rules: taxRules,
			lines,
			channel,
			address: toChargeAddress(address ?? storeAddress),
		});

		if (result.amount > 0) {
			tax = { amount: result.amount, note: result.names.join(', ') || null };
		}
	}

	return { shipping, tax };
};
