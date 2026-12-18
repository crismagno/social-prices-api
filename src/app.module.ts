import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { MulterModule } from '@nestjs/platform-express';

import { AppController } from './app.controller';
import { AppInitController } from './app.init.controller';
import { AppService } from './app.service';
import AuthorizationToken from './infra/authorization/authorization-token';
import { JwtModuleRegister } from './infra/authorization/authorization-token.enum';
import { MongooseModuleForRoot } from './infra/database/mongo/mongo';
import { AccountModule } from './modules/account/account.module';
import { AppsModule } from './modules/apps/apps.module';
import { CustomerPortalModule } from './modules/customer-portal/customer-portal.module';
import { AuthModule } from './modules/auth/auth.module';
import { AuthGuard } from './modules/auth/guards/auth.guard';
import { CategoriesModule } from './modules/categories/categories.module';
import { CodesModule } from './modules/codes/codes.module';
import { CountersModule } from './modules/counters/counters.module';
import { CustomersModule } from './modules/customers/customers.module';
import { EmployeesModule } from './modules/employees/employees.module';
import { FeedbacksModule } from './modules/feedbacks/feedbacks.module';
import { FilesUploadsModule } from './modules/files-uploads/files-uploads.module';
import { FilesModule } from './modules/files/files.module';
import { LogsModule } from './modules/logs/logs.module';
import { NotesModule } from './modules/notes/notes.module';
import { QuickMessagesModule } from './modules/quick-messages/quick-messages.module';
import { StoreSitesModule } from './modules/store-sites/store-sites.module';
import { ManagerAuthModule } from './modules/manager-auth/manager-auth.module';
import { ManagerUsersModule } from './modules/manager-users/manager-users.module';
import { ManagersModule } from './modules/managers/managers.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ProductItemsModule } from './modules/product-items/product-items.module';
import { ProductsModule } from './modules/products/products.module';
import { SalesModule } from './modules/sales/sales.module';
import { SocketsModule } from './modules/sockets/sockets.module';
import { StoreChatModule } from './modules/store-chat/store-chat.module';
import { StoresModule } from './modules/stores/stores.module';
import { DiscountsModule } from './modules/discounts/discounts.module';
import { ShippingRulesModule } from './modules/shipping-rules/shipping-rules.module';
import { TaxRulesModule } from './modules/tax-rules/tax-rules.module';
import { PromoCodesModule } from './modules/promo-codes/promo-codes.module';
import { TagsModule } from './modules/tags/tags.module';
import { TransactionsModule } from './modules/transactions/transactions.module';
import { UsersModule } from './modules/users/users.module';
import { AllExceptionFilter } from './shared/filters/http-exception.filter';

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
		}),
		MulterModule.register({
			dest: './uploads',
		}),
		MongooseModuleForRoot(),
		JwtModuleRegister(),
		AccountModule,
		AuthModule,
		UsersModule,
		CategoriesModule,
		CodesModule,
		CustomersModule,
		CountersModule,
		EmployeesModule,
		FeedbacksModule,
		NotificationsModule,
		ProductsModule,
		SalesModule,
		StoresModule,
		TagsModule,
		PromoCodesModule,
		DiscountsModule,
		ShippingRulesModule,
		TaxRulesModule,
		TransactionsModule,
		FilesModule,
		SocketsModule,
		FilesUploadsModule,
		LogsModule,
		NotesModule,
		QuickMessagesModule,
		StoreSitesModule,
		ManagersModule,
		ManagerAuthModule,
		ManagerUsersModule,
		ProductItemsModule,
		AppsModule,
		CustomerPortalModule,
		StoreChatModule,
	],
	controllers: [AppController, AppInitController],
	providers: [
		AppService,
		AuthorizationToken,
		{
			provide: APP_GUARD,
			useClass: AuthGuard,
		},
		{
			provide: APP_FILTER,
			useClass: AllExceptionFilter,
		},
	],
})
export class AppModule {}
