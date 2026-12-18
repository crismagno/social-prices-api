import { Type } from 'class-transformer';
import {
	IsArray,
	IsBoolean,
	IsDate,
	IsEnum,
	IsNotEmpty,
	IsNumber,
	IsOptional,
	IsString,
	MaxLength,
	ValidateNested,
} from 'class-validator';

import { CreateAddressDto } from '../../../../shared/common/address/CreateAddress.dto';
import PersonEnum from '../../../../shared/common/person/person.enum';
import { CreatePhoneNumberDto } from '../../../../shared/common/phone/CreatePhoneNumber.dto';
import SalesEnum from '../sales.enum';

export class SaleAmountNoteDto {
	@IsNumber()
	amount: number;

	@IsString()
	@IsOptional()
	note: string | null;
}

export class SaleStoreProductDiscountDto {
	@IsNumber()
	@IsOptional()
	distributedAmount: number | null;
}

export class SaleStoreProductDto {
	@IsString()
	@IsNotEmpty()
	productId: string;

	@IsNumber()
	price: number;

	@IsNumber()
	quantity: number;

	@IsString()
	@IsNotEmpty()
	barcode: string;

	@IsString()
	@IsOptional()
	note: string | null;

	@Type(() => SaleStoreProductDiscountDto)
	@IsOptional()
	discount: SaleStoreProductDiscountDto | null;

	@IsBoolean()
	isValid: boolean;

	@IsBoolean()
	isCompleted: boolean;

	@IsString()
	@IsOptional()
	sku: string | null;

	@IsString()
	@IsNotEmpty()
	productItemId: string;
}

export class SaleTotalsDiscountDto {
	@Type(() => SaleAmountNoteDto)
	distributed: SaleAmountNoteDto;
}

export class SalePaymentDto {
	@IsEnum(SalesEnum.PaymentType)
	type: SalesEnum.PaymentType;

	@IsEnum(SalesEnum.PaymentStatus)
	status: SalesEnum.PaymentStatus;

	@IsNumber()
	amount: number;

	@IsOptional()
	provider: any | null;

	@IsOptional()
	@IsString()
	note: string | null;
}

export class SaleTotalsDto {
	@IsNumber()
	subtotalAmount: number;

	@Type(() => SaleTotalsDiscountDto)
	@IsOptional()
	discount: SaleTotalsDiscountDto | null;

	@IsOptional()
	@Type(() => SaleAmountNoteDto)
	tax: SaleAmountNoteDto | null;

	@IsOptional()
	@Type(() => SaleAmountNoteDto)
	shipping: SaleAmountNoteDto | null;

	@IsOptional()
	@Type(() => SaleAmountNoteDto)
	additionalCharges?: SaleAmountNoteDto | null;

	@IsNumber()
	totalFinalAmount: number;
}

export class SaleStoreTotalsDiscountDto {
	@IsNumber()
	@IsOptional()
	distributedAmount: number | null;
}

export class SaleStoreTotalsDto {
	@IsNumber()
	subtotalAmount: number;

	@Type(() => SaleStoreTotalsDiscountDto)
	@IsOptional()
	discount: SaleStoreTotalsDiscountDto | null;

	@IsOptional()
	@Type(() => SaleAmountNoteDto)
	tax: SaleAmountNoteDto | null;

	@IsOptional()
	@Type(() => SaleAmountNoteDto)
	shipping: SaleAmountNoteDto | null;

	@IsOptional()
	@Type(() => SaleAmountNoteDto)
	additionalCharges?: SaleAmountNoteDto | null;

	@IsNumber()
	totalFinalAmount: number;
}

export class SaleHeaderBillingDto {
	@Type(() => CreateAddressDto)
	@IsOptional()
	address: CreateAddressDto | null;
}

export class SaleHeaderShippingDto {
	@Type(() => CreateAddressDto)
	@IsOptional()
	address: CreateAddressDto | null;

	@IsString()
	@IsOptional()
	@MaxLength(300)
	trackingNumber: string | null;
}

export class SaleHeaderDto {
	@Type(() => SaleHeaderBillingDto)
	@IsOptional()
	billing: SaleHeaderBillingDto | null;

	@Type(() => SaleHeaderShippingDto)
	@IsOptional()
	shipping: SaleHeaderShippingDto | null;

	@IsEnum(SalesEnum.DeliveryType)
	deliveryType: SalesEnum.DeliveryType;
}

export class SaleBuyerDto {
	@IsString()
	@IsOptional()
	userId: string | null;

	@IsString()
	@IsOptional()
	email: string | null;

	@IsString()
	@IsNotEmpty()
	name: string;

	@IsString()
	@IsDate()
	birthDate: Date | null;

	@IsString()
	@IsOptional()
	@IsEnum(PersonEnum.Gender)
	gender: PersonEnum.Gender | null;

	@Type(() => CreatePhoneNumberDto)
	@IsOptional()
	phoneNumber: CreatePhoneNumberDto | null;

	@Type(() => CreateAddressDto)
	@IsOptional()
	address: CreateAddressDto | null;

	@IsString()
	@IsOptional()
	idNumber: string | null;

	@IsString()
	@IsOptional()
	cpf: string | null;

	@IsString()
	@IsOptional()
	cnpj: string | null;
}

export class SaleStoreDto {
	@IsString()
	@IsNotEmpty()
	storeId: string;

	@IsString()
	@IsOptional()
	customerId: string;

	@IsArray()
	@Type(() => SaleStoreProductDto)
	@ValidateNested({ each: true })
	products: SaleStoreProductDto[];

	@Type(() => SaleStoreTotalsDto)
	totals: SaleStoreTotalsDto;
}

export default class CreateSaleDto {
	@IsString()
	@IsNotEmpty()
	createdByUserId: string;

	@IsString()
	@IsNotEmpty()
	createdByEmployeeId: string;

	@Type(() => SaleBuyerDto)
	@IsOptional()
	buyer: SaleBuyerDto | null;

	@IsEnum(SalesEnum.Type)
	type: SalesEnum.Type;

	@Type(() => SaleTotalsDto)
	totals: SaleTotalsDto;

	@Type(() => SaleHeaderDto)
	@IsOptional()
	header: SaleHeaderDto | null;

	@IsString()
	@IsOptional()
	note: string | null;

	@IsEnum(SalesEnum.Status)
	status: SalesEnum.Status;

	@IsEnum(SalesEnum.PaymentStatus)
	paymentStatus: SalesEnum.PaymentStatus;

	@IsArray()
	@Type(() => SalePaymentDto)
	@ValidateNested({ each: true })
	payments: SalePaymentDto[];

	@IsArray()
	@Type(() => SaleStoreDto)
	@ValidateNested({ each: true })
	stores: SaleStoreDto[];

	@IsBoolean()
	isCreateQuote: boolean;

	@IsArray()
	@Type(() => String)
	tagsIds: string[];

	@IsArray()
	@IsOptional()
	categoriesIds: string[];

	@IsString()
	@IsOptional()
	deliveryAt: Date | null;

	@IsString()
	@IsOptional()
	createdDate: Date | null;

	@IsString()
	@IsOptional()
	numberManual: string | null;

	@IsString()
	@IsOptional()
	noteToCustomer: string | null;

	@IsBoolean()
	isSendCustomerNotifications: boolean;
}
