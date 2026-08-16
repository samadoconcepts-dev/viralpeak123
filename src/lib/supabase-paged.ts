// Supabase caps a single request at 1000 rows. Use this to fetch full tables.
export async function fetchAllPaged<T>(
  builder: (from: number, to: number) => any,
  pageSize = 1000,
  maxRows = 20000,
): Promise<T[]> {
  const all: T[] = [];
  let from = 0;
  while (from < maxRows) {
    const { data, error } = await builder(from, from + pageSize - 1);
    if (error) break;
    const rows = (data as T[]) || [];
    all.push(...rows);
    if (rows.length < pageSize) break;
    from += pageSize;
  }
  return all;
}
