import mongoose from 'mongoose';

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

import ChargeRulesEnum from '../../../shared/common/charge-rules/charge-rules.enum';
import { IChargeRegion } from '../../../shared/common/charge-rules/charge-rules.type';
import { ITaxRuleEntity } from './tax-rules.interface';

const enumOf = (values: object) => ({
	values: Object.keys(values),
	message: '{VALUE} is not supported',
});

@Schema({ _id: false })
export class TaxRegion implements IChargeRegion {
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

export const TaxRegionSchema = SchemaFactory.createForClass(TaxRegion);

@Schema()
export class TaxRule implements ITaxRuleEntity {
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
		enum: enumOf(ChargeRulesEnum.TaxValueType),
	})
	valueType: ChargeRulesEnum.TaxValueType;

	@Prop({ required: true, type: Number })
	value: number;

	@Prop({
		required: true,
		type: String,
		enum: enumOf(ChargeRulesEnum.ChargeMode),
	})
	chargeMode: ChargeRulesEnum.ChargeMode;

	@Prop({ type: [mongoose.Schema.Types.ObjectId], default: [] })
	productIds: mongoose.Schema.Types.ObjectId[];

	@Prop({ type: [mongoose.Schema.Types.ObjectId], default: [] })
	storeIds: mongoose.Schema.Types.ObjectId[];

	@Prop({ type: [String], default: [] })
	channels: ChargeRulesEnum.Channel[];

	@Prop({ type: TaxRegionSchema, default: () => ({}) })
	region: TaxRegion;

	@Prop({ type: Number, default: null })
	exemptFromAmount: number | null;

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

export const TaxRuleSchema = SchemaFactory.createForClass(TaxRule);

TaxRuleSchema.index({ userId: 1, isActive: 1 }); // the rules a sale or a site reads
