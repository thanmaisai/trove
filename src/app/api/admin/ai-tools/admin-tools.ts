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

/** Reads a tool from the request body. Returns null when a field is missing or has the wrong type. */
export async function readTool(request: Request): Promise<ToolInsert | null> {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return null;

  const { name, description, url, category, tags, pricing, image = null, features = null, favicon = null } = body;
  if (![name, description, category, pricing].every(isText) || !isWebUrl(url) || !isTextList(tags)) return null;
  if (features !== null && !isTextList(features)) return null;
  if ((image !== null && !isWebUrl(image)) || (favicon !== null && !isWebUrl(favicon))) return null;

  return { name, description, url, category, tags, pricing, image, features, favicon };
}

export const invalidTool = () => fail('Invalid payload', 400);
export const notFound = () => fail('Tool not found', 404);
