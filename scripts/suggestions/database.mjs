// The way of the weekly jobs into the database. The secret key passes every rule there, so only the jobs have it.
import { appendFile } from 'node:fs/promises';
import { request } from './tools.mjs';

/** Prints the result instead of saving it, and needs no secret key. */
export const DRY_RUN = process.argv.includes('--dry-run');
const URL_BASE = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || (DRY_RUN && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
if (!URL_BASE || !KEY) throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');

export async function database(path, options = {}) {
  const response = await request(`${URL_BASE}/rest/v1/${path}`, {
    ...options,
    // Only the older keys are tokens that also go into this header
    headers: { apikey: KEY, ...(KEY.startsWith('eyJ') && { Authorization: `Bearer ${KEY}` }), 'Content-Type': 'application/json', ...options.headers },
  });
  if (!response.ok) throw new Error(`The database answered ${response.status}: ${await response.text()}`);
  return response;
}

/** Every row, because the database hands out 1,000 at a time. */
export async function readAll(path, key = 'id') {
  const rows = [];
  for (let size = 1000; size === 1000; ) {
    const page = await (await database(`${path}&order=${key}&limit=1000&offset=${rows.length}`)).json();
    rows.push(...page);
    size = page.length;
  }
  return rows;
}

/** Adds rows, and changes the ones that are there already. Columns that are left out keep their value. */
export async function save(table, key, rows) {
  for (let start = 0; start < rows.length; start += 500) {
    await database(`${table}?on_conflict=${key}`, {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(rows.slice(start, start + 500)),
    });
  }
}

/** Hands a number to the next step of the workflow. */
export async function output(name, value) {
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}
