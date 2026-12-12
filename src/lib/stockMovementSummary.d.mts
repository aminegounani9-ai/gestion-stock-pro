export type StockMovement = { movement_type: string; quantity: string | number };
export type StockMovementSummary = { inbound: number; outbound: number; adjustments: number };
export function summarizeStockMovements(movements: StockMovement[]): StockMovementSummary;
