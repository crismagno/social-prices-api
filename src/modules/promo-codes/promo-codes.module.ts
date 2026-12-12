import { Module } from '@nestjs/common';

import { schemasModule } from '../../infra/database/mongo/schemas';
import { ProductsModule } from '../products/products.module';
import { StoresModule } from '../stores/stores.module';
import { PromoCodesController } from './promo-codes.controller';
import { PromoCodesService } from './promo-codes.service';

/** The promotional codes: rules that give a discount, in a sale and on the site. */
@Module({
	providers: [PromoCodesService],
	imports: [schemasModule.promoCode, ProductsModule, StoresModule],
	controllers: [PromoCodesController],
	exports: [PromoCodesService],
})
export class PromoCodesModule {}
