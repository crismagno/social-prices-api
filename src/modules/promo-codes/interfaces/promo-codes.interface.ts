import PriceRulesEnum from '../../../shared/common/price-rules/price-rules.enum';
import mongoose from 'mongoose';

import { ICreatedAtEntity } from '../../../shared/common/global/created-at.interface';
import { IUpdatedAtEntity } from '../../../shared/common/global/updated-at.interface';

/**
 * A promotional code: a rule that gives a discount. With products it is of
 * those products, each with every item it is kept as; with none it is of the
 * whole purchase. It is given only when its code is typed, and comes off
 * the price the discounts of the products left.
 */
export interface IPromoCode extends ICreatedAtEntity, IUpdatedAtEntity {
	readonly _id: string;
	userId: mongoose.Schema.Types.ObjectId;
	name: string;
	/** Upper case, unique for the user. A rule saved before codes were required may have none: it gives nothing. */
	code: string | null;
	description: string | null;
	type: PriceRulesEnum.Type;
	valueType: PriceRulesEnum.ValueType;
	/** Money for an amount, 0 to 100 for a percentage. */
	value: number;
	productIds: mongoose.Schema.Types.ObjectId[];
	/** The stores it is valid in; empty when it is valid in all of them. */
	storeIds: mongoose.Schema.Types.ObjectId[];
	/** Only for a quantity rule: the units of the product that turn it on. */
	minQuantity: number | null;
	/** Whether a visitor of the store's site gets it too. */
	useOnSite: boolean;
	isActive: boolean;
	/** When it stops being given; null when it never does. */
	expiresAt: Date | null;
}
