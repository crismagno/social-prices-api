import { IProductUploadExtrasRow } from '../../products/product-upload-extras';
import {
	TTableStateSortOrder,
} from '../../../shared/utils/table/table-state.interface';

export interface IProductItemFileUploadTemplateRow
	extends IProductUploadExtrasRow {
	rowNumber: number;
	image?: string;
	name: string;
	barcode?: string;
	sku?: string;
	description?: string;
	price?: string | number;
	quantity?: string | number;
	stores?: string;
	categories?: string;
	tags?: string;
	isActive?: string;
	details?: string;
	brand?: string;
	releaseDate?: string;
	expirationDate?: string;
	colors?: string;
	dimensionSize?: string;
	dimensionHeight?: string;
	dimensionWidth?: string;
	dimensionLength?: string;
	dimensionDepth?: string;
	dimensionDiameter?: string;
	dimensionThickness?: string;
	dimensionVolume?: string;
	dimensionWeight?: string;
	productBarcode?: string;
}

export interface IFiltersDownloadProductItems {
	search: string;
	tagsIds: string[];
	categoriesIds: string[];
	storeIds: string[];
	productIds: string[];
	isActive: boolean | null;
	/** Only the default item of each product, or only the others. */
	isDefault?: boolean | null;
	/** Part of where the item is kept. */
	location?: string | null;
	sortField: string;
	sortOrder: TTableStateSortOrder;
}
