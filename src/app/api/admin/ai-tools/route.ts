import { NextResponse } from 'next/server';
import { asAdmin, invalidTool, readTool, saveFailed } from './admin-tools';

export async function GET() {
  return asAdmin(async db => {
    const { data, error } = await db.from('ai_tools').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return NextResponse.json({ tools: data });
  });
}

export async function POST(request: Request) {
  return asAdmin(async db => {
    const tool = await readTool(request);
    if (!tool) return invalidTool();

    const { data, error } = await db.from('ai_tools').insert(tool).select().single();
    if (error) return saveFailed(error);
    return NextResponse.json({ success: true, data }, { status: 201 });
  });
}
