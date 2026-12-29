import { NextResponse } from 'next/server';
import { asAdmin, invalidTool, notFound, readTool, saveFailed } from '../admin-tools';

type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Context) {
  return asAdmin(async db => {
    const { id } = await params;
    const tool = await readTool(request);
    if (!tool) return invalidTool();

    const { data, error } = await db.from('ai_tools').update(tool).eq('id', id).select().maybeSingle();
    if (error) return saveFailed(error);
    return data ? NextResponse.json({ success: true, data }) : notFound();
  });
}

export async function DELETE(_request: Request, { params }: Context) {
  return asAdmin(async db => {
    const { id } = await params;
    const { data, error } = await db.from('ai_tools').delete().eq('id', id).select('id').maybeSingle();
    if (error) throw error;
    return data ? NextResponse.json({ success: true }) : notFound();
  });
}
