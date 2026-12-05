import mongoose from 'mongoose';

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

import PriceRulesEnum from '../../../shared/common/price-rules/price-rules.enum';
import { IDiscount } from './discounts.interface';

@Schema()
export class Discount implements IDiscount {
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
		enum: {
			values: Object.keys(PriceRulesEnum.Type),
			message: '{VALUE} is not supported',
		},
	})
	type: PriceRulesEnum.Type;

	@Prop({
		required: true,
		type: String,
		enum: {
			values: Object.keys(PriceRulesEnum.ValueType),
			message: '{VALUE} is not supported',
		},
	})
	valueType: PriceRulesEnum.ValueType;

	@Prop({ required: true, type: Number })
	value: number;

	@Prop({ required: true, type: [mongoose.Schema.Types.ObjectId] })
	productIds: mongoose.Schema.Types.ObjectId[];

	@Prop({ type: [mongoose.Schema.Types.ObjectId], default: [] })
	storeIds: mongoose.Schema.Types.ObjectId[];

	@Prop({ type: Number })
	minQuantity: number | null;

	@Prop({ required: true, type: Boolean, default: false })
	useOnSite: boolean;

	@Prop({ required: true, type: Boolean, default: true })
	isActive: boolean;

	@Prop({ type: Date, default: null })
	expiresAt: Date | null;

	@Prop({ required: true, type: Date })
	createdAt: Date;

	@Prop({ required: true, type: Date })
	updatedAt: Date;
}

export const DiscountSchema = SchemaFactory.createForClass(Discount);

DiscountSchema.index({ userId: 1, isActive: 1 }); // the discounts a sale or a site reads
DiscountSchema.index({ userId: 1, productIds: 1 }); // the discounts of a product
