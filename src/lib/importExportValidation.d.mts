export function parseImportBoolean(value: unknown, field?: string): boolean;
export function validateImportHeadersAndKeys(
  rows: Record<string, unknown>[],
  fields: { key: string; required?: boolean }[],
  key: string,
  invalidMessage?: string
): void;
