import mongoose, { Document } from 'mongoose';

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

import { IAddress } from '../../../shared/common/address/address.interface';
import { AddressSchema } from '../../../shared/common/address/address.schema';
import PersonEnum from '../../../shared/common/person/person.enum';
import { IPhoneNumber } from '../../../shared/common/phone/phone-number.interface';
import { PhoneNumberSchema } from '../../../shared/common/phone/phone-number.schema';
import { ISoftDelete } from '../../../shared/common/soft-delete/soft-delete.interface';
import { SoftDeleteSchema } from '../../../shared/common/soft-delete/soft-delete.schema';
import {
	ISale,
	ISaleAmountNote,
	ISaleBuyer,
	ISaleHeader,
	ISaleHeaderBilling,
	ISaleHeaderShipping,
	ISalePayment,
	ISaleStore,
	ISaleStoreProduct,
	ISaleStoreProductDiscount,
	ISaleStoreTotals,
	ISaleStoreTotalsDiscount,
	ISaleTotals,
	ISaleTotalsDiscount,
} from './sale.interface';
import SalesEnum from './sales.enum';

@Schema()
export class SaleAmountNote implements ISaleAmountNote {
	@Prop({ type: String })
	note: string | null;

	@Prop({ required: true, type: Number })
	amount: number;
}

export const SaleAmountNoteSchema =
	SchemaFactory.createForClass(SaleAmountNote);

@Schema()
export class SalePayment implements ISalePayment {
	@Prop({
		required: true,
		type: String,
		enum: {
			values: Object.keys(SalesEnum.PaymentType),
			message: '{VALUE} is not supported',
		},
	})
	type: SalesEnum.PaymentType;

	@Prop({
		required: true,
		type: String,
		enum: {
			values: Object.keys(SalesEnum.PaymentStatus),
			message: '{VALUE} is not supported',
		},
	})
	status: SalesEnum.PaymentStatus;

	@Prop({ type: mongoose.Schema.Types.Mixed })
	provider: any | null;

	@Prop({ required: true, type: Number })
	amount: number;

	@Prop({ type: String })
	note: string | null;
}

export const SalePaymentSchema = SchemaFactory.createForClass(SalePayment);

@Schema()
export class SaleTotalsDiscount implements ISaleTotalsDiscount {
	@Prop({ required: true, type: SaleAmountNoteSchema, _id: false })
	distributed: ISaleAmountNote;
}

export const SaleTotalsDiscountSchema =
	SchemaFactory.createForClass(SaleTotalsDiscount);

@Schema()
export class SaleStoreProductDiscount implements ISaleStoreProductDiscount {
	@Prop({ type: Number })
	distributedAmount: number | null;
}

export const SaleStoreProductDiscountSchema = SchemaFactory.createForClass(
	SaleStoreProductDiscount,
);

@Schema()
export class SaleTotals implements ISaleTotals {
	@Prop({ required: true, type: Number })
	subtotalAmount: number;

	@Prop({ type: SaleTotalsDiscountSchema, _id: false })
	discount: ISaleTotalsDiscount | null;

	@Prop({ type: SaleAmountNoteSchema, _id: false })
	tax: ISaleAmountNote | null;

	@Prop({ type: SaleAmountNoteSchema, _id: false })
	shipping: ISaleAmountNote | null;

	@Prop({ type: SaleAmountNoteSchema, _id: false })
	additionalCharges?: ISaleAmountNote | null;

	@Prop({ required: true, type: Number })
	totalFinalAmount: number;
}

export const SaleTotalsSchema = SchemaFactory.createForClass(SaleTotals);

@Schema()
export class SaleStoreTotalsDiscount implements ISaleStoreTotalsDiscount {
	@Prop({ type: Number })
	distributedAmount: number | null;
}

export const SaleStoreTotalsDiscountSchema = SchemaFactory.createForClass(
	SaleStoreProductDiscount,
);

@Schema()
export class SaleStoreTotals implements ISaleStoreTotals {
	@Prop({ required: true, type: Number })
	subtotalAmount: number;

	@Prop({ type: SaleStoreTotalsDiscountSchema, _id: false })
	discount: ISaleStoreTotalsDiscount | null;

	@Prop({ type: SaleAmountNoteSchema, _id: false })
	tax: ISaleAmountNote | null;

	@Prop({ type: SaleAmountNoteSchema, _id: false })
	shipping: ISaleAmountNote | null;

	@Prop({ type: SaleAmountNoteSchema, _id: false })
	additionalCharges?: ISaleAmountNote | null;

	@Prop({ required: true, type: Number })
	totalFinalAmount: number;
}

export const SaleStoreTotalsSchema =
	SchemaFactory.createForClass(SaleStoreTotals);

@Schema()
export class SaleStoreProduct implements ISaleStoreProduct {
	@Prop({
		required: true,
		type: mongoose.Schema.Types.ObjectId,
		ref: 'Product',
	})
	productId: mongoose.Schema.Types.ObjectId;

	@Prop({ required: true, type: Number })
	price: number;

	@Prop({ required: true, type: Number })
	quantity: number;

	@Prop({ required: true, type: String })
	barcode: string;

	@Prop({ type: String })
	note: string | null;

	@Prop({ type: SaleStoreProductDiscountSchema, _id: false })
	discount: ISaleStoreProductDiscount | null;

	@Prop({ required: true, type: Boolean })
	isValid: boolean;

	@Prop({ required: true, type: Boolean })
	isCompleted: boolean;

	@Prop({ type: String })
	sku: string;

	@Prop({
		required: true,
		type: mongoose.Schema.Types.ObjectId,
		ref: 'ProductItem',
	})
	productItemId: mongoose.Schema.Types.ObjectId;
}

export const SaleStoreProductSchema =
	SchemaFactory.createForClass(SaleStoreProduct);

@Schema()
export class SaleHeaderBilling implements ISaleHeaderBilling {
	@Prop({ type: AddressSchema, _id: false })
	address: IAddress | null;
}

export const SaleHeaderBillingSchema =
	SchemaFactory.createForClass(SaleHeaderBilling);

@Schema()
export class SaleHeaderShipping implements ISaleHeaderShipping {
	@Prop({ type: AddressSchema, _id: false })
	address: IAddress | null;

	@Prop({ type: String, default: null })
	trackingNumber: string | null;
}

export const SaleHeaderShippingSchema =
	SchemaFactory.createForClass(SaleHeaderShipping);

@Schema()
export class SaleHeader implements ISaleHeader {
	@Prop({ type: SaleHeaderBillingSchema, _id: false })
	billing: ISaleHeaderBilling | null;

	@Prop({ type: SaleHeaderShippingSchema, _id: false })
	shipping: ISaleHeaderShipping | null;

	@Prop({
		required: true,
		type: String,
		enum: {
			values: Object.keys(SalesEnum.DeliveryType),
			message: '{VALUE} is not supported',
		},
	})
	deliveryType: SalesEnum.DeliveryType;
}

export const SaleHeaderSchema = SchemaFactory.createForClass(SaleHeader);

@Schema()
export class SaleStore implements ISaleStore {
	@Prop({ required: true, type: mongoose.Schema.Types.ObjectId, ref: 'Store' })
	storeId: mongoose.Schema.Types.ObjectId;

	@Prop({ required: true, type: [SaleStoreProductSchema], _id: false })
	products: ISaleStoreProduct[];

	@Prop({ required: true, type: SaleStoreTotalsSchema, _id: false })
	totals: ISaleStoreTotals;

	@Prop({
		type: mongoose.Schema.Types.ObjectId,
		ref: 'Customer',
	})
	customerId: mongoose.Schema.Types.ObjectId | null;

	@Prop({ required: true, type: Number })
	number: number;
}

export const SaleStoreSchema = SchemaFactory.createForClass(SaleStore);

@Schema()
export class SaleBuyer implements ISaleBuyer {
	@Prop({ type: mongoose.Schema.Types.ObjectId })
	userId: mongoose.Schema.Types.ObjectId | null;

	@Prop({ type: String, default: null })
	email: string | null;

	@Prop({ type: String, required: true })
	name: string;

	@Prop({ type: Date })
	birthDate: Date | null;

	@Prop({
		type: String,
		enum: {
			values: Object.keys(PersonEnum.Gender),
			message: '{VALUE} is not supported',
		},
	})
	gender: PersonEnum.Gender | null;

	@Prop({ type: PhoneNumberSchema })
	phoneNumber: IPhoneNumber | null;

	@Prop({ type: AddressSchema })
	address: IAddress | null;

	@Prop({ type: String })
	idNumber: string | null;

	@Prop({ type: String })
	cpf: string | null;

	@Prop({ type: String })
	cnpj: string | null;
}

export const SaleBuyerSchema = SchemaFactory.createForClass(SaleBuyer);

@Schema()
export class Sale extends Document implements ISale {
	@Prop({ type: mongoose.Schema.Types.ObjectId })
	readonly _id: mongoose.Schema.Types.ObjectId;

	@Prop({ type: mongoose.Schema.Types.ObjectId })
	createdByUserId: mongoose.Schema.Types.ObjectId | null;

	@Prop({ type: mongoose.Schema.Types.ObjectId })
	updatedByUserId: mongoose.Schema.Types.ObjectId | null;

	@Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Employee' })
	createdByEmployeeId: mongoose.Schema.Types.ObjectId | null;

	@Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Employee' })
	updatedByEmployeeId: mongoose.Schema.Types.ObjectId | null;

	@Prop({ type: SaleBuyerSchema, _id: false })
	buyer: ISaleBuyer | null;

	@Prop({ required: true, type: Number, unique: true })
	number: number;

	@Prop({
		required: true,
		type: String,
		enum: {
			values: Object.keys(SalesEnum.Type),
			message: '{VALUE} is not supported',
		},
	})
	type: SalesEnum.Type;

	@Prop({ required: true, type: SaleTotalsSchema, _id: false })
	totals: ISaleTotals;

	@Prop({ required: true, type: SaleHeaderSchema, _id: false })
	header: ISaleHeader;

	@Prop({ String })
	note: string | null;

	@Prop({
		required: true,
		type: String,
		enum: {
			values: Object.keys(SalesEnum.Status),
			message: '{VALUE} is not supported',
		},
	})
	status: SalesEnum.Status;

	@Prop({ required: true, type: [SalePaymentSchema], _id: false })
	payments: ISalePayment[];

	@Prop({ required: true, type: [SaleStoreSchema], _id: false })
	stores: ISaleStore[];

	@Prop({
		required: true,
		type: String,
		enum: {
			values: Object.keys(SalesEnum.PaymentStatus),
			message: '{VALUE} is not supported',
		},
	})
	paymentStatus: SalesEnum.PaymentStatus;

	@Prop({ type: SoftDeleteSchema })
	softDelete: ISoftDelete | null;

	@Prop({ type: [mongoose.Schema.Types.ObjectId] })
	tagsIds: mongoose.Schema.Types.ObjectId[];

	@Prop({ type: [mongoose.Schema.Types.ObjectId] })
	categoriesIds: mongoose.Schema.Types.ObjectId[];

	@Prop({ type: String })
	uploadFilename: string | null;

	@Prop({ type: String })
	numberManual: string | null;

	@Prop({ type: Date })
	deliveryAt: Date | null;

	@Prop({ required: true, type: Date })
	createdDate: Date;

	@Prop({ type: [String] })
	filesUrl: string[];

	@Prop({ type: String })
	noteToCustomer: string | null;

	@Prop({ type: [String] })
	previousCustomerIds: string[];

	@Prop({ type: Boolean, required: true })
	isSendCustomerNotifications: boolean;

	@Prop({ type: Date })
	completedAt: Date;

	@Prop({ type: Date, default: null })
	siteOrderApprovedAt: Date | null;

	@Prop({ required: true, type: Date })
	createdAt: Date;

	@Prop({ required: true, type: Date })
	updatedAt: Date;
}

export const SaleSchema = SchemaFactory.createForClass(Sale);

SaleSchema.index({ createdByUserId: 1, createdAt: -1 }); // sales list/count: $or branch 1 + default sort
SaleSchema.index({ 'stores.storeId': 1, createdAt: -1 }); // sales list/count: $or branch 2 (multikey) + date range
SaleSchema.index({ 'stores.storeId': 1, createdDate: -1 }); // charts/reports by store and period
SaleSchema.index({ 'stores.customerId': 1, createdDate: -1 }); // sales by customer
SaleSchema.index({ 'stores.products.productId': 1 }); // sales filtered by product
SaleSchema.index({ 'stores.products.productItemId': 1 }); // sales filtered by product item
SaleSchema.index({ numberManual: 1 }); // findByNumberManual
SaleSchema.index({ 'buyer.userId': 1, createdAt: -1 }); // customer portal
SaleSchema.index({ 'buyer.email': 1, createdAt: -1 }); // customer portal

SaleSchema.virtual('stores.products.productItem', {
	ref: 'ProductItem',
	localField: 'stores.products.productItemId',
	foreignField: '_id',
	justOne: true,
});
