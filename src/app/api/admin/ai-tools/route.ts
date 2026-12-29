import { NextResponse } from 'next/server';
import { asAdmin, invalidTool, listTools, readTool, saveFailed, setUpdate } from './admin-tools';

export async function GET() {
  return asAdmin(async db => NextResponse.json({ tools: await listTools(db) }));
}

export async function POST(request: Request) {
  return asAdmin(async db => {
    const entry = await readTool(request);
    if (!entry) return invalidTool();

    const { data, error } = await db.from('ai_tools').insert(entry.tool).select().single();
    if (error) return saveFailed(error);
    if (entry.update) await setUpdate(db, data.id, entry.update);
    return NextResponse.json({ success: true, data }, { status: 201 });
  });
}
