export type CommercialDocumentLine = { product_id: string; quantity: string | number; unit_price: string | number; discount?: string | number | null };
export function validateCommercialDocument(lines: CommercialDocumentLine[], invoiceDiscount?: string | number | null, isSale?: boolean): string | null;
