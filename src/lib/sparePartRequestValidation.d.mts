export type SparePartRequestLine = { product_id?: string; quantity?: string | number };
export type SparePartIssueItem = { id: string; approved_quantity: string | number; issued_quantity: string | number };
export function validateSparePartRequestLines(lines: SparePartRequestLine[]): string | null;
export function validateSparePartIssueLines(items: SparePartIssueItem[], quantities: Record<string, string>): { error: string | null; lines: { item_id: string; quantity: number }[] };
