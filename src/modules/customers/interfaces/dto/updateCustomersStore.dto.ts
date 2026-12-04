import {
	ArrayMaxSize,
	ArrayNotEmpty,
	IsArray,
	IsBoolean,
	IsMongoId,
} from 'class-validator';

export default class UpdateCustomersStoreDto {
	@IsMongoId()
	storeId: string;

	@IsArray()
	@ArrayNotEmpty()
	@ArrayMaxSize(1000)
	@IsMongoId({ each: true })
	customerIds: string[];

	/** true adds the store to the customers, false takes it away. */
	@IsBoolean()
	isAssociated: boolean;
}
