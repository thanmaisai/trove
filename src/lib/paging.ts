/** The last entry of a page. The next page starts right after it, which stays fast however long the list is. */
export interface Cursor {
  value: string;
  id: string;
}

/** Every column that the app shows, and what the weekly check found. The words that the database searches stay there. */
export const TOOL_COLUMNS =
  'id, kind, name, description, url, category, tags, pricing, image, features, favicon, created_at, updated_at, author, ' +
  'format, prompt, slug, address, command, sign_in, token_url, price_note, student_offer, source_url, checked_at, is_favorite, ' +
  'safety:tool_checks(scanned_at, maker, has_scripts, warnings, changed, failures)';

/** Splits a list that asked for one entry too many, which is how it knows that there are more. */
export function toPage<T extends { id: string }>(rows: T[], pageSize: number, value: (row: T) => string) {
  const tools = rows.slice(0, pageSize);
  const last = tools.at(-1);
  return { tools, next: last && rows.length > pageSize ? { value: value(last), id: last.id } : null };
}
