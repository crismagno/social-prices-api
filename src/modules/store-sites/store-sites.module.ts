import { Module } from '@nestjs/common';

import { schemasModule } from '../../infra/database/mongo/schemas';
import EmailTransportService from '../../infra/services/email-transport/email-transport.service';
import { AppsCoreModule } from '../apps/core/apps-core.module';
import { CustomersModule } from '../customers/customers.module';
import { DiscountsModule } from '../discounts/discounts.module';
import { ShippingRulesModule } from '../shipping-rules/shipping-rules.module';
import { TaxRulesModule } from '../tax-rules/tax-rules.module';
import { PromoCodesModule } from '../promo-codes/promo-codes.module';
import { EmployeesModule } from '../employees/employees.module';
import { FeatureLimitsModule } from '../feature-limits/feature-limits.module';
import { FilesModule } from '../files/files.module';
import { InboxModule } from '../inbox/inbox.module';
import { ProductItemsModule } from '../product-items/product-items.module';
import { ProductsModule } from '../products/products.module';
import { SalesModule } from '../sales/sales.module';
import { StoresModule } from '../stores/stores.module';
import { SiteChatTypingState } from './site-chat-typing';
import { SiteChatRateLimiter } from './site-chat-rate-limiter';
import { SiteChatController } from './site-chat.controller';
import { StoreChatDeletionService } from '../store-chat/store-chat-deletion.service';
import { StoreChatEditionService } from '../store-chat/store-chat-edition.service';
import { StoreChatMediaService } from '../store-chat/store-chat-media.service';
import { SiteChatInboxAdapter } from './site-chat.inbox-adapter';
import { SiteChatService } from './site-chat.service';
import { SiteContactDeliveryService } from './site-contact-delivery.service';
import { SiteOrderRateLimiter } from './site-order-rate-limiter';
import { SitePromoCodeRateLimiter } from './site-promo-code-rate-limiter';
import { StoreSiteMocksController } from './store-site-mocks.controller';
import { StoreSiteMocksService } from './store-site-mocks.service';
import { StoreSiteOrdersService } from './store-site-orders.service';
import { StoreSitesPublicController } from './store-sites-public.controller';
import { StoreSitesPublicService } from './store-sites-public.service';
import { UsersModule } from '../users/users.module';
import { StoreSitesController } from './store-sites.controller';
import { StoreSitesService } from './store-sites.service';
import { StoreSitesStatusProvider } from './store-sites.status.provider';

/** The public storefront of a store: its content, its address, its orders. */
@Module({
	imports: [
		schemasModule.storeSite,
		schemasModule.storeSiteMock,
		FeatureLimitsModule,
		AppsCoreModule,
		InboxModule,
		schemasModule.siteChatGuest,
		FilesModule,
		StoresModule,
		ProductsModule,
		ProductItemsModule,
		SalesModule,
		CustomersModule,
		PromoCodesModule,
		DiscountsModule,
		ShippingRulesModule,
		TaxRulesModule,
		EmployeesModule,
		UsersModule,
	],
	controllers: [
		StoreSitesController,
		StoreSiteMocksController,
		StoreSitesPublicController,
		SiteChatController,
	],
	providers: [
		StoreSitesService,
		StoreSiteMocksService,
		StoreSitesPublicService,
		SiteChatService,
		// Where a contact form goes when not to the inbox: an e-mail, a webhook.
		SiteContactDeliveryService,
		EmailTransportService,
		SiteChatRateLimiter,
		SiteChatTypingState,
		SiteChatInboxAdapter,
		// The files of the chat, in its private storage, as the store chat keeps them.
		StoreChatMediaService,
		// Changing and removing messages, by the same rules as the store chat.
		StoreChatEditionService,
		StoreChatDeletionService,
		StoreSiteOrdersService,
		SiteOrderRateLimiter,
		SitePromoCodeRateLimiter,
		StoreSitesStatusProvider,
	],
	exports: [
		StoreSitesService,
		StoreSitesPublicService,
		StoreSitesStatusProvider,
	],
})
export class StoreSitesModule {}
