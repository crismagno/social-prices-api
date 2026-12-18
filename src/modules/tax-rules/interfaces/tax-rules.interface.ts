import mongoose from 'mongoose';

import ChargeRulesEnum from '../../../shared/common/charge-rules/charge-rules.enum';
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
	isActive: boolean;
}
