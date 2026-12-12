export type StockOperationLine = { product_id: string; quantity: string | number; unit_price?: string | number };
export function validateInventoryLines(lines: StockOperationLine[]): string | null;
export function validateTransferDraft(sourceWarehouseId: string, destinationWarehouseId: string, lines: StockOperationLine[]): string | null;
export function validateTransferReceipt(receipts: { item_id: string; quantity: number }[], transferItems: { id: string; quantity: number | string; received_quantity?: number | string | null }[]): string | null;

export function validateReturnLines(lines: StockOperationLine[]): string | null;
export function validatePositiveAmount(value: unknown, label?: string): string | null;
export function validateOptionalNonNegative(value: unknown, label?: string): string | null;
export function validateLotDraft(quantity: unknown, unitCost: unknown, manufactureDate?: string, expiryDate?: string): string | null;
