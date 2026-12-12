import { IsMongoId } from 'class-validator';

import CreatePromoCodeDto from './createPromoCode.dto';

export default class UpdatePromoCodeDto extends CreatePromoCodeDto {
	@IsMongoId()
	promoCodeId: string;
}
