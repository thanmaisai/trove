import { NextResponse } from 'next/server';
import { asAdmin, asEditor, invalidTool } from '../admin-tools';

/** What the weekly job found and nobody reviewed yet, best first. */
export async function GET() {
  return asAdmin(async db => {
    const { data, error } = await db
      .from('tool_suggestions')
      .select('id, tool, verdict, signals, warnings')
      .eq('status', 'waiting')
      .order('score', { ascending: false });
    if (error) throw error;
    return NextResponse.json(data);
  });
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const isIdList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(id => typeof id === 'string' && UUID.test(id));

/** Publishes the suggestions in `add`, and drops the ones in `skip` for good. */
export async function POST(request: Request) {
  return asEditor(async db => {
    const { add = [], skip = [] } = (await request.json().catch(() => null)) ?? {};
    if (!isIdList(add) || !isIdList(skip)) return invalidTool();

    const { data: added, error } = await db.rpc('review_suggestions', { add_ids: add, skip_ids: skip });
    if (error) throw error;
    return NextResponse.json({ added });
  });
}
