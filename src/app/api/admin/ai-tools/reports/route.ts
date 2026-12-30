import { NextResponse } from 'next/server';
import { REPORT_REASONS } from '@/lib/reports';
import type { Report } from '@/types';
import { asAdmin, invalidTool, notFound, setUpdate } from '../admin-tools';

const SHOWN = 200;

/** What visitors reported, the oldest first. */
export async function GET() {
  return asAdmin(async db => {
    const { data, error } = await db
      .from('tool_reports')
      .select('id, reason, note, sent_at, tool:ai_tools(id, kind, name, url, category, favicon, format)' as '*')
      .order('sent_at')
      .limit(SHOWN)
      .overrideTypes<Report[], { merge: false }>();
    if (error) throw error;
    return NextResponse.json(data);
  });
}

/** Clears a report. With `needs_update`, its entry joins the list of entries to update first. */
export async function POST(request: Request) {
  return asAdmin(async db => {
    const { id, needs_update } = (await request.json().catch(() => null)) ?? {};
    if (typeof id !== 'string') return invalidTool();

    const { data: report, error } = await db.from('tool_reports').select('tool_id, reason, note').eq('id', id).maybeSingle();
    if (error) throw error;
    if (!report) return notFound();

    if (needs_update === true) {
      const { data: update } = await db.from('ai_tool_updates').select('note').eq('tool_id', report.tool_id).maybeSingle();
      const reported = [`Reported: ${REPORT_REASONS[report.reason].toLowerCase()}.`, report.note].filter(Boolean).join(' ');
      await setUpdate(db, report.tool_id, { note: [update?.note, reported].filter(Boolean).join(' ') });
    }
    const { error: failure } = await db.from('tool_reports').delete().eq('id', id);
    if (failure) throw failure;
    return NextResponse.json({ success: true });
  });
}
