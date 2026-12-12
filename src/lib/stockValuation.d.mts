export type StockValuationProduct = { id: string; purchase_price: number | string | null };
export type StockValuationBalance = { product_id: string; quantity_on_hand: number | string | null };
export type StockValuation = { value: number; totalQuantity: number; unpricedQuantity: number; unpricedProducts: number };
export function estimateStockValue(products: StockValuationProduct[], balances: StockValuationBalance[]): StockValuation;
