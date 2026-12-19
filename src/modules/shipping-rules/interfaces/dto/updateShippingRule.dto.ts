import { IsMongoId } from 'class-validator';

import CreateShippingRuleDto from './createShippingRule.dto';

export default class UpdateShippingRuleDto extends CreateShippingRuleDto {
	@IsMongoId()
	shippingRuleId: string;
}
