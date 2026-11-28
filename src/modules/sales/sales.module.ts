import { Module } from '@nestjs/common';

import { schemasModule } from '../../infra/database/mongo/schemas';
import HashCrypt from '../../infra/hash-crypt/hash-crypt';
import { CategoriesModule } from '../categories/categories.module';
import { CountersModule } from '../counters/counters.module';
import { CustomersModule } from '../customers/customers.module';
import { EmployeesModule } from '../employees/employees.module';
import { FilesUploadsModule } from '../files-uploads/files-uploads.module';
import { FilesModule } from '../files/files.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ProductItemsModule } from '../product-items/product-items.module';
import { ProductsModule } from '../products/products.module';
import { SocketsModule } from '../sockets/sockets.module';
import { StoresModule } from '../stores/stores.module';
import { TagsModule } from '../tags/tags.module';
import { UsersModule } from '../users/users.module';
import { SalesValidationService } from './sales-validation.service';
import { SalesController } from './sales.controller';
import { SalesService } from './sales.service';
import { SiteOrderApprovalService } from './site-order-approval.service';

@Module({
	imports: [
		CategoriesModule,
		schemasModule.sale,
		NotificationsModule,
		UsersModule,
		StoresModule,
		CustomersModule,
		ProductsModule,
		ProductItemsModule,
		CountersModule,
		TagsModule,
		SocketsModule,
		FilesModule,
		FilesUploadsModule,
		EmployeesModule,
	],
	controllers: [SalesController],
	providers: [
		SalesService,
		SalesValidationService,
		SiteOrderApprovalService,
		HashCrypt,
	],
	exports: [SalesService],
})
export class SalesModule {}
