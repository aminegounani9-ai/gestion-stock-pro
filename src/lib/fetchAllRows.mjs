/**
 * Fetch every row from a Supabase/PostgREST query in stable offset pages.
 * The caller must apply deterministic ordering before passing the query.
 */
export async function fetchAllRows(query, pageSize = 500) {
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 1000) {
    throw new RangeError("pageSize must be an integer between 1 and 1000.");
  }
  const rows = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await query.range(from, from + pageSize - 1);
    if (error) throw error;
    const page = Array.isArray(data) ? data : [];
    rows.push(...page);
    if (page.length < pageSize) return { data: rows, error: null };
  }
}
