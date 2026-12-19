import mongoose from 'mongoose';

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

import ChargeRulesEnum from '../../../shared/common/charge-rules/charge-rules.enum';
import { IShippingRegion } from '../../../shared/common/charge-rules/charge-rules.type';
import { IShippingRuleEntity } from './shipping-rules.interface';

const enumOf = (values: object) => ({
	values: Object.keys(values),
	message: '{VALUE} is not supported',
});

@Schema({ _id: false })
export class ShippingRegion implements IShippingRegion {
	@Prop({ type: [String], default: [] })
	countryCodes: string[];

	@Prop({ type: [String], default: [] })
	stateCodes: string[];

	@Prop({ type: [String], default: [] })
	cities: string[];

	@Prop({ type: String, default: null })
	zipStart: string | null;

	@Prop({ type: String, default: null })
	zipEnd: string | null;

	@Prop({ type: String, default: null })
	street: string | null;
}

export const ShippingRegionSchema =
	SchemaFactory.createForClass(ShippingRegion);

@Schema()
export class ShippingRule implements IShippingRuleEntity {
	readonly _id: string;

	@Prop({ required: true, type: mongoose.Schema.Types.ObjectId })
	userId: mongoose.Schema.Types.ObjectId;

	@Prop({ required: true, type: String })
	name: string;

	@Prop({ type: String })
	description: string | null;

	@Prop({
		required: true,
		type: String,
		enum: enumOf(ChargeRulesEnum.ShippingMethod),
		default: ChargeRulesEnum.ShippingMethod.FIXED,
	})
	method: ChargeRulesEnum.ShippingMethod;

	@Prop({
		required: true,
		type: String,
		enum: enumOf(ChargeRulesEnum.ShippingValueType),
	})
	valueType: ChargeRulesEnum.ShippingValueType;

	@Prop({ required: true, type: Number })
	value: number;

	@Prop({
		required: true,
		type: String,
		enum: enumOf(ChargeRulesEnum.ChargeMode),
	})
	chargeMode: ChargeRulesEnum.ChargeMode;

	@Prop({ type: Number, default: null })
	freeFromAmount: number | null;

	@Prop({ type: [mongoose.Schema.Types.ObjectId], default: [] })
	productIds: mongoose.Schema.Types.ObjectId[];

	@Prop({ type: [mongoose.Schema.Types.ObjectId], default: [] })
	storeIds: mongoose.Schema.Types.ObjectId[];

	@Prop({ type: [String], default: [] })
	channels: ChargeRulesEnum.Channel[];

	@Prop({ required: true, type: ShippingRegionSchema })
	region: IShippingRegion;

	@Prop({ type: Date, default: null })
	startAt: Date | null;

	@Prop({ type: Date, default: null })
	expireAt: Date | null;

	@Prop({ required: true, type: Boolean, default: true })
	isActive: boolean;

	@Prop({ required: true, type: Date })
	createdAt: Date;

	@Prop({ required: true, type: Date })
	updatedAt: Date;
}

export const ShippingRuleSchema = SchemaFactory.createForClass(ShippingRule);

ShippingRuleSchema.index({ userId: 1, isActive: 1 }); // the rules a sale or a site reads
