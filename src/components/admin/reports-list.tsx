'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Day } from '@/components/tool/fact';
import { Icon } from '@/components/ui/icon';
import { ToolLogo } from '@/components/tool/tool-logo';
import { useSnackbar } from '@/context/snackbar-context';
import { sendAdminRequest } from '@/hooks/use-admin-entry';
import { REPORTS_KEY, useReports } from '@/hooks/use-reports';
import { kindName } from '@/lib/kinds';
import { REPORT_REASONS } from '@/lib/reports';
import type { Report } from '@/types';

interface RowProps {
  report: Report;
  onClear: (report: Report, needsUpdate: boolean) => Promise<void>;
}

function Row({ report, onClear }: RowProps) {
  const { tool, reason, note, sent_at: sentAt } = report;
  const [isClearing, setIsClearing] = useState(false);

  const clear = async (needsUpdate: boolean) => {
    setIsClearing(true);
    await onClear(report, needsUpdate);
    setIsClearing(false);
  };

  return (
    <li className="flex items-start gap-4 border-t border-[var(--outline-variant)] py-4 first:border-t-0 first:pt-0">
      <ToolLogo tool={tool} size="small" />
      <div className="min-w-0 flex-1">
        <p className="body-large">
          {tool.url ? (
            <a href={tool.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{tool.name}</a>
          ) : (
            tool.name
          )}
        </p>
        <p className="text-muted">
          {kindName(tool)}, reported on <Day date={sentAt} />
        </p>
        <p className="suggestion-warning">
          <Icon name="error" className="!size-4 mt-0.5" />
          {REPORT_REASONS[reason]}
        </p>
        {note && <p className="mt-1 break-words whitespace-pre-line">{note}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn btn-tonal state" onClick={() => clear(true)} disabled={isClearing}>
            <Icon name="smart_toy" />
            Needs an update
          </button>
          <button type="button" className="btn btn-text state" onClick={() => clear(false)} disabled={isClearing}>
            Done
          </button>
        </div>
      </div>
    </li>
  );
}

/** What visitors reported. A report leaves the list once the admin dealt with it. */
export function ReportsList() {
  const { data, error, isPending, refetch } = useReports();
  const queryClient = useQueryClient();
  const showSnackbar = useSnackbar();

  if (isPending) {
    return (
      <div className="grid gap-2" role="status" aria-label="Loading reports">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="bone !h-28 !rounded-xl" />
        ))}
      </div>
    );
  }

  // Keeps showing the last list when only a refresh failed
  if (!data) {
    return (
      <div className="empty" role="alert">
        <h2 className="headline-small">Could not load the reports</h2>
        <p className="text-muted mt-2 mb-6">{error?.message}</p>
        <button type="button" className="btn btn-tonal state" onClick={() => refetch()}>
          Try again
        </button>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="empty">
        <h2 className="headline-small">No open reports</h2>
        <p className="text-muted mt-2">When a visitor reports a problem, it shows up here.</p>
      </div>
    );
  }

  const handleClear = async ({ id, tool }: Report, needsUpdate: boolean) => {
    try {
      await sendAdminRequest('/reports', 'POST', { id, needs_update: needsUpdate });
      showSnackbar(needsUpdate ? `${tool.name} is on the update list` : 'Report cleared');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: REPORTS_KEY }),
        queryClient.invalidateQueries({ queryKey: ['ai-tools', 'admin'] }),
      ]);
    } catch (err) {
      showSnackbar(err instanceof Error ? err.message : 'Could not save your choice');
    }
  };

  return (
    <ul>
      {data.map(report => (
        <Row key={report.id} report={report} onClear={handleClear} />
      ))}
    </ul>
  );
}
