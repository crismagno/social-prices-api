import { IsMongoId } from 'class-validator';

import CreateTaxRuleDto from './createTaxRule.dto';

export default class UpdateTaxRuleDto extends CreateTaxRuleDto {
	@IsMongoId()
	taxRuleId: string;
}
