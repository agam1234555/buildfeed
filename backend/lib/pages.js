// Supabase returns at most 1,000 rows per request by default and gives no error when it cuts a list short.
const PAGE = 1000

/** Every row of a query. `makeQuery` must return a new query with a fixed order each time. */
export async function allRows(makeQuery) {
  const rows = []
  for (;;) {
    const { data, error } = await makeQuery().range(rows.length, rows.length + PAGE - 1)
    if (error) throw error
    rows.push(...data)
    if (data.length < PAGE) return rows
  }
}
