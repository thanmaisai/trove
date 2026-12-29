import { NextResponse } from 'next/server';
import { createServiceClient, getAccess } from '@/lib/supabase-server';
import { hasSupabasePublic, hasSupabaseService } from '@/lib/env';
import type { Database } from '@/types/supabase';

type ToolInsert = Database['public']['Tables']['ai_tools']['Insert'];
type ServiceClient = ReturnType<typeof createServiceClient>;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Runs the handler only for a signed-in admin, and turns failures into JSON errors. */
export async function asAdmin(handler: (db: ServiceClient) => Promise<NextResponse>): Promise<NextResponse> {
  if (!hasSupabasePublic || !hasSupabaseService) return fail('Server not configured', 503);

  try {
    const access = await getAccess();
    if (access.level === 'anonymous') return fail('Unauthorized', 401);
    if (access.level !== 'admin') return fail('Forbidden', 403);
    return await handler(createServiceClient());
  } catch (err) {
    console.error('Admin API error:', err);
    return fail('Internal server error', 500);
  }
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

/** The fields that only some kinds have. */
const NO_EXTRAS = {
  url: null, pricing: null, price_note: null, student_offer: null, author: null, format: null, prompt: null,
  slug: null, address: null, command: null, sign_in: null, token_url: null, source_url: null, checked_at: null,
} satisfies Partial<ToolInsert>;

/**
 * Reads an entry from the request body. Returns null when a field is missing or has the wrong type.
 * Fields that do not belong to the kind are cleared, so an entry can change its kind.
 */
export async function readTool(request: Request): Promise<ToolInsert | null> {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return null;

  const { kind, name, description, category, tags, features = null, image = null, favicon = null } = body;
  if (![name, description, category].every(isText) || !isTextList(tags)) return null;
  if (features !== null && !isTextList(features)) return null;
  if ([image, favicon].some(value => value !== null && !isWebUrl(value))) return null;

  const extras = readExtras(body);
  return extras && { ...NO_EXTRAS, kind, name, description, category, tags, features, image, favicon, ...extras };
}

function readExtras(body: Record<string, unknown>): Partial<ToolInsert> | null {
  const { kind, url, pricing, author, format, prompt, slug, address, command, source_url, checked_at } = body;
  const text = (value: unknown) => (isText(value) ? value : null);

  if (kind === 'skill' && format === 'Prompt') {
    return isText(prompt) ? { format, prompt, author: text(author) } : null;
  }

  if (!isWebUrl(url)) return null;
  const isDate = isText(checked_at) && /^\d{4}-\d{2}-\d{2}$/.test(checked_at) && !isNaN(Date.parse(checked_at));
  if ((source_url || checked_at) && !(isWebUrl(source_url) && isDate)) return null;
  const shared = { url, source_url: text(source_url), checked_at: text(checked_at) };

  if (kind === 'app') {
    if (!isText(pricing)) return null;
    return { ...shared, pricing, price_note: text(body.price_note), student_offer: text(body.student_offer) };
  }

  // These end up in commands that people paste into a terminal, so quotes and line breaks stay out
  const isCommand = isText(command) && !/[\n\r'"]/.test(command);
  if (!isText(author)) return null;
  if (kind === 'skill' && format === 'Skill') return isCommand ? { ...shared, author, format, command } : null;

  if (kind !== 'mcp' || !isText(slug) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  const server = { ...shared, author, slug, sign_in: text(body.sign_in) };
  if (isText(address)) {
    if (command || !/^https:\/\/[^\s'"]+$/.test(address)) return null;
    const token_url = text(body.token_url);
    return !token_url || (isWebUrl(token_url) && token_url.startsWith('https:')) ? { ...server, address, token_url } : null;
  }
  return isCommand ? { ...server, command } : null;
}

const UNIQUE_VIOLATION = '23505';

/** The answer to a failed save. Only a website address that is already taken is something the admin can fix. */
export function saveFailed(error: { code: string }): NextResponse {
  if (error.code !== UNIQUE_VIOLATION) throw error;
  return fail('Another entry already uses this website address', 409);
}

export const invalidTool = () => fail('A field is missing or not filled in correctly', 400);
export const notFound = () => fail('Entry not found', 404);
