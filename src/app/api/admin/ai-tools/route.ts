import { NextResponse } from 'next/server';
import { asAdmin, asEditor, invalidTool, listTools, readTool, saveFailed, setUpdate } from './admin-tools';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  return asAdmin(async db => NextResponse.json(await listTools(db, searchParams)));
}

export async function POST(request: Request) {
  return asEditor(async db => {
    const entry = await readTool(request);
    if (!entry) return invalidTool();

    const { data, error } = await db.from('ai_tools').insert(entry.tool).select('id').single();
    if (error) return saveFailed(error);
    if (entry.update) await setUpdate(db, data.id, entry.update);
    return NextResponse.json({ success: true, data }, { status: 201 });
  });
}
