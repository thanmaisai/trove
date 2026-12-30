'use client';

import { MouseEvent, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '@/components/ui/icon';
import { closeModal, Modal } from '@/components/ui/modal';
import { ToolLogo } from '@/components/tool/tool-logo';
import { useSnackbar } from '@/context/snackbar-context';
import { sendAdminRequest } from '@/hooks/use-admin-entry';
import { SUGGESTIONS_KEY, useSuggestions } from '@/hooks/use-suggestions';
import { categoryLabel } from '@/lib/categories';
import { kindName } from '@/lib/kinds';
import type { Suggestion, Verdict } from '@/types';

const GROUPS: { verdict: Verdict; title: string; hint: string }[] = [
  { verdict: 'official', title: 'Official', hint: 'From makers on your trusted list. Ticked for you.' },
  { verdict: 'good', title: 'Looks good', hint: 'Popular, with no warning signs.' },
  { verdict: 'check', title: 'Check first', hint: 'Has a warning sign. Open it before you add it.' },
];

const count = (number: number) => `${number} ${number === 1 ? 'suggestion' : 'suggestions'}`;

interface RowProps {
  suggestion: Suggestion;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function Row({ suggestion: { tool, signals, warnings }, checked, onChange }: RowProps) {
  const facts = [kindName(tool), categoryLabel(tool.category).toLowerCase(), tool.author && `by ${tool.author}`];

  return (
    <li className="suggestion">
      <label className="suggestion-label">
        <input type="checkbox" className="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} />
        <ToolLogo tool={tool} size="small" />
        <span className="min-w-0 flex-1">
          <span className="body-large block">{tool.name}</span>
          <span className="block text-muted">{facts.filter(Boolean).join(', ')}</span>
          <span className="mt-1 block">{tool.description}</span>
          <span className="mt-1 flex flex-wrap gap-x-4 text-muted">
            {signals.map(signal => (
              <span key={signal}>{signal}</span>
            ))}
          </span>
          {warnings.map(warning => (
            <span key={warning} className="suggestion-warning">
              <Icon name="error" className="!size-4 mt-0.5" />
              {warning}
            </span>
          ))}
        </span>
      </label>
      {tool.url && (
        <a
          href={tool.url}
          target="_blank"
          rel="noopener noreferrer"
          className="icon-btn state"
          aria-label={`Open the ${tool.name} website`}
        >
          <Icon name="open_in_new" />
        </a>
      )}
    </li>
  );
}

function SkipDialog({ amount, onSkip, onClose }: { amount: number; onSkip: () => Promise<void>; onClose: () => void }) {
  const [isSkipping, setIsSkipping] = useState(false);

  const handleSkip = async ({ currentTarget }: MouseEvent<HTMLButtonElement>) => {
    setIsSkipping(true);
    await onSkip();
    await closeModal(currentTarget);
  };

  return (
    <Modal
      className="dialog"
      role="alertdialog"
      aria-labelledby="skip-title"
      aria-describedby="skip-text"
      onClose={onClose}
    >
      <h2 id="skip-title" className="headline-small">Skip {count(amount)}?</h2>
      <p id="skip-text" className="text-muted mt-4">
        They leave this list and are not suggested again. You can still add them by hand.
      </p>
      <div className="flex justify-end gap-2 mt-6">
        <button type="button" className="btn btn-text state" onClick={event => closeModal(event.currentTarget)}>
          Cancel
        </button>
        <button type="button" className="btn btn-text state" onClick={handleSkip} disabled={isSkipping}>
          {isSkipping ? 'Skipping…' : 'Skip'}
        </button>
      </div>
    </Modal>
  );
}

/** Everything that waits for the admin. Only what is ticked gets published. */
export function SuggestionsList() {
  const { data, error, isPending, refetch } = useSuggestions();
  const queryClient = useQueryClient();
  const showSnackbar = useSnackbar();
  // What the admin ticked or unticked. Everything else keeps the tick it starts with
  const [changed, setChanged] = useState<Record<string, boolean>>({});
  const [isAdding, setIsAdding] = useState(false);
  const [isSkipOpen, setIsSkipOpen] = useState(false);

  if (isPending) {
    return (
      <div className="grid gap-2" role="status" aria-label="Loading suggestions">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="bone !h-28 !rounded-xl" />
        ))}
      </div>
    );
  }

  // Keeps showing the last list when only a refresh failed
  if (!data) {
    return (
      <div className="empty" role="alert">
        <h2 className="headline-small">Could not load the suggestions</h2>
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
        <h2 className="headline-small">Nothing to review</h2>
        <p className="text-muted mt-2">New suggestions arrive every Monday, and GitHub sends you an email.</p>
      </div>
    );
  }

  const isChecked = ({ id, verdict }: Suggestion) => changed[id] ?? verdict === 'official';
  const check = (suggestions: Suggestion[], checked: boolean) =>
    setChanged(last => ({ ...last, ...Object.fromEntries(suggestions.map(({ id }) => [id, checked])) }));
  const ticked = data.filter(isChecked);
  const rest = data.filter(suggestion => !isChecked(suggestion));

  const review = async (body: { add?: string[]; skip?: string[] }, done: string) => {
    try {
      await sendAdminRequest('/suggestions', 'POST', body);
      showSnackbar(done);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: SUGGESTIONS_KEY }),
        // Refreshes the list of entries and the public pages
        queryClient.invalidateQueries({ queryKey: ['ai-tools'] }),
      ]);
    } catch (err) {
      showSnackbar(err instanceof Error ? err.message : 'Could not save your choice');
    }
  };

  const handleAdd = async () => {
    setIsAdding(true);
    await review({ add: ticked.map(({ id }) => id) }, `Added ${count(ticked.length)}`);
    setIsAdding(false);
  };

  return (
    <>
      {GROUPS.map(({ verdict, title, hint }) => {
        const group = data.filter(suggestion => suggestion.verdict === verdict);
        if (group.length === 0) return null;
        const checkedCount = group.filter(isChecked).length;
        return (
          <section key={verdict} className="mb-8" aria-labelledby={`group-${verdict}`}>
            <label className="suggestion-label items-center">
              <input
                type="checkbox"
                className="checkbox"
                aria-label={`Select all in ${title}`}
                checked={checkedCount === group.length}
                // Only the DOM has this state, there is no attribute for it
                ref={input => {
                  if (input) input.indeterminate = checkedCount > 0 && checkedCount < group.length;
                }}
                onChange={event => check(group, event.target.checked)}
              />
              <span>
                <h2 id={`group-${verdict}`} className="title-large">{title}</h2>
                <span className="block text-muted">{hint}</span>
              </span>
            </label>
            <ul>
              {group.map(suggestion => (
                <Row
                  key={suggestion.id}
                  suggestion={suggestion}
                  checked={isChecked(suggestion)}
                  onChange={checked => check([suggestion], checked)}
                />
              ))}
            </ul>
          </section>
        );
      })}

      <div className="review-bar">
        {rest.length > 0 && (
          <button type="button" className="btn btn-text state" onClick={() => setIsSkipOpen(true)} disabled={isAdding}>
            {ticked.length ? 'Skip the rest' : 'Skip all'}
          </button>
        )}
        <button type="button" className="btn btn-filled state" onClick={handleAdd} disabled={isAdding || !ticked.length}>
          {isAdding ? 'Adding…' : `Add ${ticked.length} selected`}
        </button>
      </div>

      {isSkipOpen && (
        <SkipDialog
          amount={rest.length}
          onSkip={() => review({ skip: rest.map(({ id }) => id) }, `Skipped ${count(rest.length)}`)}
          onClose={() => setIsSkipOpen(false)}
        />
      )}
    </>
  );
}
