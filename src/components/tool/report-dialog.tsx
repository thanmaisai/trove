'use client';

import { FormEvent, useState } from 'react';
import { Choice, Field } from '@/components/ui/form-fields';
import { closeModal, Modal } from '@/components/ui/modal';
import { useAuth } from '@/context/auth-context';
import { useDetails } from '@/context/details-context';
import { useSnackbar } from '@/context/snackbar-context';
import { noteError, REPORT_REASONS } from '@/lib/reports';
import { supabase } from '@/lib/supabase';
import type { AITool, ReportReason } from '@/types';

/** The form to report an entry, while one is being reported. */
export function ReportDialog() {
  const { reported, closeReport } = useDetails();
  return reported && <ReportForm tool={reported} onClose={closeReport} />;
}

const NOTE_LIMIT = 500;

function ReportForm({ tool, onClose }: { tool: AITool; onClose: () => void }) {
  const { user, openSignIn } = useAuth();
  const showSnackbar = useSnackbar();
  const [reason, setReason] = useState<ReportReason>(tool.url ? 'link' : 'other');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');

  // Offers only what the entry has
  const reasons = (Object.keys(REPORT_REASONS) as ReportReason[]).filter(
    value =>
      (value !== 'link' || tool.url) &&
      (value !== 'price' || tool.kind === 'app') &&
      (value !== 'setup' || tool.address || tool.command)
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // The form stays open below, so nothing has to be filled in twice
    if (!user) return openSignIn();

    const form = event.currentTarget;
    const note = String(new FormData(form).get('note') ?? '').trim();
    setIsSending(true);
    setError('');
    const { error: failure } = await supabase
      .from('tool_reports')
      .insert({ tool_id: tool.id, reason, note: note || null });
    setIsSending(false);
    if (failure) return setError(noteError(failure.code, 'You already reported this one. We are looking at it.'));
    await closeModal(form);
    showSnackbar('Thank you. We will look at it.');
  };

  return (
    <Modal className="dialog" aria-labelledby="report-title" onClose={onClose}>
      <form onSubmit={handleSubmit} className="grid gap-5">
        <div>
          <h2 id="report-title" className="headline-small">Report a problem</h2>
          <p className="mt-1 text-muted">About {tool.name}. Only the developer of Trove sees this.</p>
        </div>
        <Choice
          name="reason"
          label="What is wrong?"
          options={reasons.map(value => ({ value, label: REPORT_REASONS[value] }))}
          value={reason}
          onChange={setReason}
        />
        <Field name="note" label="Details" multiline maxLength={NOTE_LIMIT} />
        {error && <p className="alert" role="alert">{error}</p>}
        {!user && <p className="text-muted">You need to sign in to send it. That keeps spam out.</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-text state" onClick={event => closeModal(event.currentTarget)}>
            Cancel
          </button>
          <button type="submit" className="btn btn-filled state" disabled={isSending}>
            {isSending ? 'Sending…' : user ? 'Send report' : 'Sign in to send'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
