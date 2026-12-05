import PriceRulesEnum from '../../../shared/common/price-rules/price-rules.enum';
import mongoose from 'mongoose';

import { ICreatedAtEntity } from '../../../shared/common/global/created-at.interface';
import { IUpdatedAtEntity } from '../../../shared/common/global/updated-at.interface';

/**
 * A discount of products: given without asking whenever the purchase fits
 * it. It is of the whole product, so every item the product is kept as gets
 * it. When more than one fits a product, the biggest is the one given.
 */
export interface IDiscount extends ICreatedAtEntity, IUpdatedAtEntity {
	readonly _id: string;
	userId: mongoose.Schema.Types.ObjectId;
	name: string;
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
