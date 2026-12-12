import {
	ArrayMaxSize,
	ArrayNotEmpty,
	IsArray,
	IsBoolean,
	IsMongoId,
} from 'class-validator';

export default class UpdateProductsStoreDto {
	@IsMongoId()
	storeId: string;

	@IsArray()
	@ArrayNotEmpty()
	@ArrayMaxSize(1000)
	@IsMongoId({ each: true })
	productIds: string[];

	/** true adds the store to the products, false takes it away. */
	@IsBoolean()
	isAssociated: boolean;
}
