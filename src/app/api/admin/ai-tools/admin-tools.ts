import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { createUserClient, getAccess } from '@/lib/supabase-server';
import { hasSupabasePublic } from '@/lib/env';
import { type Cursor, TOOL_COLUMNS, toPage } from '@/lib/paging';
import { TOOLS_TAG } from '@/services/prefetch';
import type { AdminTool, AdminToolsPage, AdminView } from '@/types';
import type { Database, ToolConditions } from '@/types/database';

type ToolInsert = Database['public']['Tables']['ai_tools']['Insert'];
type UserClient = Awaited<ReturnType<typeof createUserClient>>;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/**
 * Runs the handler only for the signed-in admin, and turns failures into JSON errors.
 * The handler acts as that person, so the database checks every change once more.
 */
export async function asAdmin(handler: (db: UserClient) => Promise<NextResponse>): Promise<NextResponse> {
  if (!hasSupabasePublic) return fail('Server not configured', 503);

  try {
    const access = await getAccess();
    if (access.level === 'anonymous') return fail('Unauthorized', 401);
    if (access.level !== 'admin') return fail('Forbidden', 403);
    return await handler(await createUserClient());
  } catch (err) {
    console.error('Admin API error:', err);
    return fail('Internal server error', 500);
  }
}

/** Like asAdmin, for handlers that change entries. The next visitor gets pages with the change. */
export async function asEditor(handler: (db: UserClient) => Promise<NextResponse>): Promise<NextResponse> {
  const response = await asAdmin(handler);
  if (response.ok) revalidateTag(TOOLS_TAG, { expire: 0 });
  return response;
}

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const isTextList = (value: unknown): value is string[] => Array.isArray(value) && value.every(isText);
const isWebUrl = (value: unknown): value is string => {
  try {
    return isText(value) && ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};
const text = (value: unknown) => (isText(value) ? value.trim() : null);

/** Short name for setup commands, for example "Chrome DevTools" becomes "chrome-devtools". */
const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** The fields that only some kinds have. */
const NO_EXTRAS = {
  url: null, pricing: null, price_note: null, student_offer: null, author: null, format: null, prompt: null,
  slug: null, address: null, command: null, sign_in: null, token_url: null, source_url: null, checked_at: null,
} satisfies Partial<ToolInsert>;

interface ToolRequest {
  tool: ToolInsert;
  /** Set while the entry still needs details. */
  update: { note: string | null } | null;
}

/**
 * Reads an entry from the request body. Returns null when a field is missing or has the wrong type.
 * A name, a description and a link are enough. Fields that do not belong to the kind are cleared,
 * so an entry can change its kind.
 */
export async function readTool(request: Request): Promise<ToolRequest | null> {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return null;

  const { kind, name, description, category, tags = [], features = null, image = null, favicon = null } = body;
  if (![name, description].every(isText) || !isTextList(tags)) return null;
  if (features !== null && !isTextList(features)) return null;
  if ([image, favicon].some(value => value !== null && !isWebUrl(value))) return null;

  const extras = readExtras(body);
  if (!extras) return null;
  return {
    tool: {
      ...NO_EXTRAS,
      kind,
      name,
      description,
      category: text(category) ?? 'Other',
      tags,
      features,
      image,
      favicon,
      is_favorite: kind === 'site' || body.is_favorite === true,
      ...extras,
    },
    update: body.needs_update === true ? { note: text(body.update_note) } : null,
  };
}

function readExtras(body: Record<string, unknown>): Partial<ToolInsert> | null {
  const { kind, name, url, format, prompt, slug, address, command, token_url, source_url, checked_at } = body;
  const author = text(body.author);

  if (kind === 'skill' && format === 'Prompt') {
    return isText(prompt) ? { format, prompt, author } : null;
  }

  if (!isWebUrl(url)) return null;
  if (kind === 'site') return { url };

  const isDate = isText(checked_at) && /^\d{4}-\d{2}-\d{2}$/.test(checked_at) && !isNaN(Date.parse(checked_at));
  if ((source_url || checked_at) && !(isWebUrl(source_url) && isDate)) return null;
  const shared = { url, source_url: text(source_url), checked_at: text(checked_at) };

  if (kind === 'app') {
    return {
      ...shared,
      pricing: text(body.pricing),
      price_note: text(body.price_note),
      student_offer: text(body.student_offer),
    };
  }

  // These end up in commands that people paste into a terminal, so quotes and line breaks stay out
  if (command && !(isText(command) && !/[\n\r'"]/.test(command))) return null;
  if (kind === 'skill' && format === 'Skill') return { ...shared, author, format, command: text(command) };

  if (kind !== 'mcp' || (address && command)) return null;
  if (address && !(isText(address) && /^https:\/\/[^\s'"]+$/.test(address))) return null;
  if (token_url && !(isWebUrl(token_url) && token_url.startsWith('https:'))) return null;
  const shortName = text(slug) ?? slugify(String(name));
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(shortName)) return null;
  return {
    ...shared,
    author,
    slug: shortName,
    address: text(address),
    command: text(command),
    sign_in: text(body.sign_in),
    token_url: address ? text(token_url) : null,
  };
}

/** Lists an entry for a later update, or takes it off that list. */
export async function setUpdate(db: UserClient, id: string, update: ToolRequest['update']) {
  const { error } = update
    ? await db.from('ai_tool_updates').upsert({ tool_id: id, note: update.note })
    : await db.from('ai_tool_updates').delete().eq('tool_id', id);
  if (error) throw error;
}

const ADMIN_PAGE_SIZE = 50;

/** What each view of the admin list holds. */
const VIEWS: Record<AdminView, ToolConditions> = {
  all: {},
  update: { needs_update: true },
  favorites: { favorites: true },
};
const VIEW_NAMES = Object.keys(VIEWS) as AdminView[];

async function countView(db: UserClient, view: AdminView): Promise<number> {
  const { data, error } = await db.rpc('count_tools', { query: { everything: true, ...VIEWS[view] } });
  if (error) throw error;
  return data.reduce((sum, { total }) => sum + total, 0);
}

/** One page of entries, newest first. The first page also says how many entries each view holds. */
export async function listTools(db: UserClient, params: URLSearchParams): Promise<AdminToolsPage> {
  const view = VIEW_NAMES.find(name => name === params.get('view')) ?? 'all';
  const search = params.get('q')?.trim();
  const [value, id] = [params.get('after'), params.get('id')];
  const after: Cursor | null = value && id ? { value, id } : null;

  const [page, counts] = await Promise.all([
    db
      .rpc('search_tools', {
        query: { everything: true, sort: 'newest', ...VIEWS[view], ...(search && { search }) },
        page_size: ADMIN_PAGE_SIZE + 1,
        ...(after && { after_value: after.value, after_id: after.id }),
      })
      .select(`${TOOL_COLUMNS}, update:ai_tool_updates(note, requested_at)`)
      .overrideTypes<AdminTool[], { merge: false }>(),
    after ? null : Promise.all(VIEW_NAMES.map(name => countView(db, name))),
  ]);
  if (page.error) throw page.error;

  return {
    // A search shows the best names first, and everything else goes by date
    ...toPage(page.data, ADMIN_PAGE_SIZE, tool => (search ? tool.name : tool.created_at!)),
    ...(counts && {
      counts: Object.fromEntries(VIEW_NAMES.map((name, index) => [name, counts[index]])) as Record<AdminView, number>,
    }),
  };
}

const UNIQUE_VIOLATION = '23505';

/** The answer to a failed save. Only a website address that is already taken is something the admin can fix. */
export function saveFailed(error: { code: string }): NextResponse {
  if (error.code !== UNIQUE_VIOLATION) throw error;
  return fail('Another entry already uses this website address', 409);
}

export const invalidTool = () => fail('A field is missing or not filled in correctly', 400);
export const notFound = () => fail('Entry not found', 404);
