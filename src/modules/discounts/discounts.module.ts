import { Module } from '@nestjs/common';

import { schemasModule } from '../../infra/database/mongo/schemas';
import { ProductsModule } from '../products/products.module';
import { StoresModule } from '../stores/stores.module';
import { DiscountsController } from './discounts.controller';
import { DiscountsService } from './discounts.service';

/** The discounts of products: given without asking, in a sale and on the site. */
@Module({
	providers: [DiscountsService],
	imports: [schemasModule.discount, ProductsModule, StoresModule],
	controllers: [DiscountsController],
	exports: [DiscountsService],
})
export class DiscountsModule {}
