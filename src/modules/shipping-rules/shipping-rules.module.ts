import { Module } from '@nestjs/common';

import { schemasModule } from '../../infra/database/mongo/schemas';
import { ProductsModule } from '../products/products.module';
import { StoresModule } from '../stores/stores.module';
import { ShippingRulesController } from './shipping-rules.controller';
import { ShippingRulesService } from './shipping-rules.service';

/** The rules of shipping: what a sale or an order of the site pays to be delivered. */
@Module({
	providers: [ShippingRulesService],
	imports: [schemasModule.shippingRule, ProductsModule, StoresModule],
	controllers: [ShippingRulesController],
	exports: [ShippingRulesService],
})
export class ShippingRulesModule {}
