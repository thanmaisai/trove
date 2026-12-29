import { NextResponse } from 'next/server';
import { asEditor, invalidTool, notFound, readTool, saveFailed, setUpdate } from '../admin-tools';

type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Context) {
  return asEditor(async db => {
    const { id } = await params;
    const entry = await readTool(request);
    if (!entry) return invalidTool();

    const { data, error } = await db.from('ai_tools').update(entry.tool).eq('id', id).select('id').maybeSingle();
    if (error) return saveFailed(error);
    if (!data) return notFound();
    await setUpdate(db, id, entry.update);
    return NextResponse.json({ success: true, data });
  });
}

/** Switches one mark on or off: `is_favorite`, or `needs_update`. */
export async function PATCH(request: Request, { params }: Context) {
  return asEditor(async db => {
    const { id } = await params;
    const { is_favorite, needs_update } = (await request.json().catch(() => null)) ?? {};

    if (typeof needs_update === 'boolean') {
      await setUpdate(db, id, needs_update ? { note: null } : null);
      return NextResponse.json({ success: true });
    }
    if (typeof is_favorite !== 'boolean') return invalidTool();

    // A website lives among the favorites only, so it keeps its mark
    const { data, error } = await db
      .from('ai_tools')
      .update({ is_favorite })
      .eq('id', id)
      .neq('kind', 'site')
      .select('id')
      .maybeSingle();
    if (error) throw error;
    return data ? NextResponse.json({ success: true }) : notFound();
  });
}

export async function DELETE(_request: Request, { params }: Context) {
  return asEditor(async db => {
    const { id } = await params;
    const { data, error } = await db.from('ai_tools').delete().eq('id', id).select('id').maybeSingle();
    if (error) throw error;
    return data ? NextResponse.json({ success: true }) : notFound();
  });
}
