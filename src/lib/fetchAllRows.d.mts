export function fetchAllRows<T = unknown>(query: { range(from: number, to: number): PromiseLike<{ data: T[] | null; error: Error | null }> }, pageSize?: number): Promise<{ data: T[]; error: null }>;
