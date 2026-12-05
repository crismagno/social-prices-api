import { IsMongoId } from 'class-validator';

import CreateDiscountDto from './createDiscount.dto';

export default class UpdateDiscountDto extends CreateDiscountDto {
	@IsMongoId()
	discountId: string;
}
