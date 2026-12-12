namespace FilesEnum {
	/**
	 * The folder of the bucket each part of the platform keeps its files in.
	 * The chat keeps its own (`chat/`, private), apart from these.
	 */
	export enum Folder {
		CUSTOMERS = 'customers/',
		EMPLOYEES = 'employees/',
		/** Products and their items. */
		PRODUCTS = 'products/',
		SALES = 'sales/',
		SITES = 'sites/',
		STORES = 'stores/',
		USERS = 'users/',
		/** Attachments of quick messages. */
		MESSAGES = 'messages/',
		/** Whatever belongs to none of the others. */
		OTHER = 'other/',
	}
}

export default FilesEnum;
