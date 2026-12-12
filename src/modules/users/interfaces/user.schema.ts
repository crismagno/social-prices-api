import { randomUUID } from 'crypto';
import mongoose, { Schema } from 'mongoose';

import AppsEnum from '../../apps/interfaces/apps.enum';
import FeatureLimitsEnum from '../../feature-limits/interfaces/feature-limits.enum';
import { AddressSchema } from '../../../shared/common/address/address.schema';
import PersonEnum from '../../../shared/common/person/person.enum';
import { PhoneNumberSchema } from '../../../shared/common/phone/phone-number.schema';
import { SoftDeleteSchema } from '../../../shared/common/soft-delete/soft-delete.schema';
import { IUser } from './user.interface';
import UsersEnum from './users.enum';

const UserLimitsSchema = new mongoose.Schema(
	{
		features: new mongoose.Schema(
			Object.fromEntries(
				Object.values(FeatureLimitsEnum.Feature).map((feature: string) => [
					feature,
					{ type: Number, min: 0 },
				]),
			),
			{ _id: false },
		),
		enabled: new mongoose.Schema(
			Object.fromEntries(
				FeatureLimitsEnum.ToggleableFeatures.map((feature: string) => [
					feature,
					{ type: Boolean },
				]),
			),
			{ _id: false },
		),
	},
	{ _id: false },
);

const UserSchema = new mongoose.Schema<IUser>(
	{
		uid: { type: String, required: true, default: () => randomUUID() },
		username: { type: String, required: true },
		password: { type: String, required: true },
		email: { type: String, unique: true, required: true },
		avatar: { type: String, optional: true },
		about: { type: String, optional: true },
		idNumber: { type: String, optional: true },
		cpf: { type: String, optional: true },
		cnpj: { type: String, optional: true },
		authToken: String,
		authProvider: {
			type: String,
			enum: {
				values: Object.keys(UsersEnum.Provider),
				message: '{VALUE} is not supported',
			},
			required: true,
		},
		status: {
			type: String,
			enum: {
				values: Object.keys(UsersEnum.Status),
				message: '{VALUE} is not supported',
			},
			required: true,
		},
		phoneNumbers: {
			type: [PhoneNumberSchema],
			optional: true,
		},
		extraDataProvider: Schema.Types.Mixed,
		name: { type: String, optional: true },
		birthDate: { type: Date, optional: true },
		addresses: {
			type: [AddressSchema],
			optional: true,
		},
		gender: {
			type: String,
			enum: {
				values: Object.keys(PersonEnum.Gender),
				message: '{VALUE} is not supported',
				default: PersonEnum.Gender.OTHER,
			},
			optional: true,
		},
		type: {
			type: String,
			enum: {
				values: Object.keys(UsersEnum.Type),
				message: '{VALUE} is not supported',
			},
		},
		limits: { type: UserLimitsSchema, optional: true },
		enabledApps: {
			type: [{ type: String, enum: Object.values(AppsEnum.App) }],
			default: [],
		},
		settings: {
			type: new mongoose.Schema(
				{
					salesChartDateRange: {
						type: String,
						enum: Object.values(UsersEnum.SalesChartDateRange),
						default: null,
					},
					defaultSaleCustomerId: { type: String, default: null },
				},
				{ _id: false },
			),
			optional: true,
		},
		softDelete: {
			type: SoftDeleteSchema,
			optional: true,
		},
	},
	{ timestamps: true, collection: 'users' },
);

UserSchema.index({ username: 1 }); // login by username

export default UserSchema;
