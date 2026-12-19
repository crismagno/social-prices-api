import mongoose from 'mongoose';

import ChargeRulesEnum from '../../../shared/common/charge-rules/charge-rules.enum';
import { IShippingRegion } from '../../../shared/common/charge-rules/charge-rules.type';
import { ICreatedAtEntity } from '../../../shared/common/global/created-at.interface';
import { IUpdatedAtEntity } from '../../../shared/common/global/updated-at.interface';

/**
 * A rule of shipping: what a sale pays to be delivered to a region, for some
 * products or for any. Each line of a sale uses the rule that fits it best.
 */
export interface IShippingRuleEntity
	extends ICreatedAtEntity,
		IUpdatedAtEntity {
	readonly _id: string;
	userId: mongoose.Schema.Types.ObjectId;
	name: string;
	description: string | null;
	method: ChargeRulesEnum.ShippingMethod;
	valueType: ChargeRulesEnum.ShippingValueType;
	/** Money for an amount, 0 to 100 for a percentage, 0 when it is free. */
	value: number;
	chargeMode: ChargeRulesEnum.ChargeMode;
	/** Its items go free once their value reaches it; null, never. */
	freeFromAmount: number | null;
	/** Empty when it is of any product. */
	productIds: mongoose.Schema.Types.ObjectId[];
	/** Empty when it is valid in every store. */
	storeIds: mongoose.Schema.Types.ObjectId[];
	/** Empty when it is for every channel. */
	channels: ChargeRulesEnum.Channel[];
	region: IShippingRegion;
	/** From when it is used; null, since always. */
	startAt: Date | null;
	/** Until when it is used; null, forever. */
	expireAt: Date | null;
	isActive: boolean;
}
