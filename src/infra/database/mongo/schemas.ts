import { MongooseModule } from '@nestjs/mongoose';

import { InboxConversationSchema } from '../../../modules/inbox/inbox-conversation.schema';
import { InboxMessageSchema } from '../../../modules/inbox/inbox-message.schema';
import { InstagramConnectionSchema } from '../../../modules/apps/instagram/instagram-connection.schema';
import { MessengerConnectionSchema } from '../../../modules/apps/messenger/messenger-connection.schema';
import { WhatsappConnectionSchema } from '../../../modules/apps/whatsapp/whatsapp-connection.schema';
import { TelegramConnectionSchema } from '../../../modules/apps/telegram/telegram-connection.schema';
import { GoogleContactsConnectionSchema } from '../../../modules/apps/google-contacts/google-contacts-connection.schema';
import { CategorySchema } from '../../../modules/categories/interfaces/category.schema';
import { CodeSchema } from '../../../modules/codes/interfaces/code.schema';
import { CounterSchema } from '../../../modules/counters/interfaces/counter.schema';
import { CustomerSchema } from '../../../modules/customers/interfaces/customer.schema';
import { EmployeeSchema } from '../../../modules/employees/interfaces/employee.schema';
import { FeedbackSchema } from '../../../modules/feedbacks/interfaces/feedback.schema';
import { FileUploadSchema } from '../../../modules/files-uploads/interfaces/file-upload.schema';
import { LogSchema } from '../../../modules/logs/interfaces/log.schema';
import ManagerSchema from '../../../modules/managers/interfaces/manager.schema';
import { NotificationSchema } from '../../../modules/notifications/interfaces/notification.schema';
import { ProductItemSchema } from '../../../modules/product-items/interfaces/product-item.schema';
import { ProductSchema } from '../../../modules/products/interfaces/product.schema';
import { SaleSchema } from '../../../modules/sales/interfaces/sale.schema';
import { StoreSchema } from '../../../modules/stores/interfaces/store.schema';
import { DiscountSchema } from '../../../modules/discounts/interfaces/discounts.schema';
import { ShippingRuleSchema } from '../../../modules/shipping-rules/interfaces/shipping-rules.schema';
import { TaxRuleSchema } from '../../../modules/tax-rules/interfaces/tax-rules.schema';
import { PromoCodeSchema } from '../../../modules/promo-codes/interfaces/promo-codes.schema';
import { TagSchema } from '../../../modules/tags/interfaces/tags.schema';
import { NoteSchema } from '../../../modules/notes/interfaces/note.schema';
import { TransactionSchema } from '../../../modules/transactions/interfaces/transaction.schema';
import UserSchema from '../../../modules/users/interfaces/user.schema';
import { QuickMessageSchema } from '../../../modules/quick-messages/interfaces/quick-message.schema';
import { SiteChatGuestSchema } from '../../../modules/store-sites/interfaces/site-chat-guest.schema';
import { StoreSiteMockSchema } from '../../../modules/store-sites/interfaces/store-site-mock.schema';
import { StoreSiteSchema } from '../../../modules/store-sites/interfaces/store-site.schema';

export const schemasName = {
	user: 'User',
	code: 'Code',
	store: 'Store',
	product: 'Product',
	category: 'Category',
	customer: 'Customer',
	notification: 'Notification',
	feedback: 'Feedback',
	transaction: 'Transaction',
	note: 'Note',
	sale: 'Sale',
	counter: 'Counter',
	tag: 'Tag',
	promoCode: 'PromoCode',
	discount: 'Discount',
	shippingRule: 'ShippingRule',
	taxRule: 'TaxRule',
	employee: 'Employee',
	fileUpload: 'FileUpload',
	log: 'Log',
	manager: 'Manager',
	productItem: 'ProductItem',
	googleContactsConnection: 'GoogleContactsConnection',
	inboxConversation: 'InboxConversation',
	inboxMessage: 'InboxMessage',
	instagramConnection: 'InstagramConnection',
	whatsappConnection: 'WhatsappConnection',
	messengerConnection: 'MessengerConnection',
	telegramConnection: 'TelegramConnection',
	quickMessage: 'QuickMessage',
	storeSite: 'StoreSite',
	storeSiteMock: 'StoreSiteMock',
	siteChatGuest: 'SiteChatGuest',
};

export const schemasModule = {
	user: MongooseModule.forFeature([
		{ name: schemasName.user, schema: UserSchema },
	]),
	code: MongooseModule.forFeature([
		{ name: schemasName.code, schema: CodeSchema },
	]),
	store: MongooseModule.forFeature([
		{ name: schemasName.store, schema: StoreSchema },
	]),
	product: MongooseModule.forFeature([
		{ name: schemasName.product, schema: ProductSchema },
	]),
	category: MongooseModule.forFeature([
		{ name: schemasName.category, schema: CategorySchema },
	]),
	customer: MongooseModule.forFeature([
		{ name: schemasName.customer, schema: CustomerSchema },
	]),
	note: MongooseModule.forFeature([
		{ name: schemasName.note, schema: NoteSchema },
	]),
	transaction: MongooseModule.forFeature([
		{ name: schemasName.transaction, schema: TransactionSchema },
	]),
	feedback: MongooseModule.forFeature([
		{ name: schemasName.feedback, schema: FeedbackSchema },
	]),
	notification: MongooseModule.forFeature([
		{ name: schemasName.notification, schema: NotificationSchema },
	]),
	sale: MongooseModule.forFeature([
		{ name: schemasName.sale, schema: SaleSchema },
	]),
	counter: MongooseModule.forFeature([
		{ name: schemasName.counter, schema: CounterSchema },
	]),
	discount: MongooseModule.forFeature([
		{ name: schemasName.discount, schema: DiscountSchema },
	]),
	shippingRule: MongooseModule.forFeature([
		{ name: schemasName.shippingRule, schema: ShippingRuleSchema },
	]),
	taxRule: MongooseModule.forFeature([
		{ name: schemasName.taxRule, schema: TaxRuleSchema },
	]),
	promoCode: MongooseModule.forFeature([
		{ name: schemasName.promoCode, schema: PromoCodeSchema },
	]),
	tag: MongooseModule.forFeature([
		{ name: schemasName.tag, schema: TagSchema },
	]),
	employee: MongooseModule.forFeature([
		{ name: schemasName.employee, schema: EmployeeSchema },
	]),
	fileUpload: MongooseModule.forFeature([
		{ name: schemasName.fileUpload, schema: FileUploadSchema },
	]),
	log: MongooseModule.forFeature([
		{ name: schemasName.log, schema: LogSchema },
	]),
	manager: MongooseModule.forFeature([
		{ name: schemasName.manager, schema: ManagerSchema },
	]),
	productItem: MongooseModule.forFeature([
		{
			name: schemasName.productItem,
			schema: ProductItemSchema,
			collection: 'product-items',
		},
	]),
	googleContactsConnection: MongooseModule.forFeature([
		{
			name: schemasName.googleContactsConnection,
			schema: GoogleContactsConnectionSchema,
		},
	]),
	inboxConversation: MongooseModule.forFeature([
		{ name: schemasName.inboxConversation, schema: InboxConversationSchema },
	]),
	inboxMessage: MongooseModule.forFeature([
		{ name: schemasName.inboxMessage, schema: InboxMessageSchema },
	]),
	whatsappConnection: MongooseModule.forFeature([
		{
			name: schemasName.whatsappConnection,
			schema: WhatsappConnectionSchema,
		},
	]),
	instagramConnection: MongooseModule.forFeature([
		{
			name: schemasName.instagramConnection,
			schema: InstagramConnectionSchema,
		},
	]),
	messengerConnection: MongooseModule.forFeature([
		{
			name: schemasName.messengerConnection,
			schema: MessengerConnectionSchema,
		},
	]),
	telegramConnection: MongooseModule.forFeature([
		{ name: schemasName.telegramConnection, schema: TelegramConnectionSchema },
	]),
	quickMessage: MongooseModule.forFeature([
		{ name: schemasName.quickMessage, schema: QuickMessageSchema },
	]),
	storeSite: MongooseModule.forFeature([
		{ name: schemasName.storeSite, schema: StoreSiteSchema },
	]),
	storeSiteMock: MongooseModule.forFeature([
		{ name: schemasName.storeSiteMock, schema: StoreSiteMockSchema },
	]),
	siteChatGuest: MongooseModule.forFeature([
		{ name: schemasName.siteChatGuest, schema: SiteChatGuestSchema },
	]),
};
