import mongoose from 'mongoose';

import ChargeRulesEnum from '../../../shared/common/charge-rules/charge-rules.enum';
import { IChargeRegion } from '../../../shared/common/charge-rules/charge-rules.type';
import { ICreatedAtEntity } from '../../../shared/common/global/created-at.interface';
import { IUpdatedAtEntity } from '../../../shared/common/global/updated-at.interface';

/**
 * A rule of tax: what a sale pays over some products, or over all of them.
 * Every rule that fits a line is charged, unless one of them exempts it.
 */
export interface ITaxRuleEntity extends ICreatedAtEntity, IUpdatedAtEntity {
	readonly _id: string;
	userId: mongoose.Schema.Types.ObjectId;
	name: string;
	description: string | null;
	valueType: ChargeRulesEnum.TaxValueType;
	/** Money for an amount, 0 to 100 for a percentage, 0 for an exemption. */
	value: number;
	chargeMode: ChargeRulesEnum.ChargeMode;
	/** Empty when it is of every product: a general rule. */
	productIds: mongoose.Schema.Types.ObjectId[];
	/** Empty when it is valid in every store. */
	storeIds: mongoose.Schema.Types.ObjectId[];
	/** Empty when it is for every channel. */
	channels: ChargeRulesEnum.Channel[];
	/**
	 * Where it is charged: where the sale is delivered, or the store when it is
	 * picked up. Nothing set, anywhere. A tax has no street.
	 */
	region: IChargeRegion;
	/** Its products pay none of it once their value reaches it; null, never. */
	exemptFromAmount: number | null;
	/** From when it is charged; null, since always. */
	startAt: Date | null;
	/** Until when it is charged; null, forever. */
	expireAt: Date | null;
	isActive: boolean;
}
