import { Module } from '@nestjs/common';

import { schemasModule } from '../../infra/database/mongo/schemas';
import { ProductsModule } from '../products/products.module';
import { StoresModule } from '../stores/stores.module';
import { TaxRulesController } from './tax-rules.controller';
import { TaxRulesService } from './tax-rules.service';

/** The rules of tax: what a sale or an order of the site pays over its products. */
@Module({
	providers: [TaxRulesService],
	imports: [schemasModule.taxRule, ProductsModule, StoresModule],
	controllers: [TaxRulesController],
	exports: [TaxRulesService],
})
export class TaxRulesModule {}
