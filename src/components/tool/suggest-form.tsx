'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { EmptyState } from '@/components/ui/empty-state';
import { Choice, Field } from '@/components/ui/form-fields';
import { useAuth } from '@/context/auth-context';
import { KIND_LIST, KINDS, kindName } from '@/lib/kinds';
import { noteError } from '@/lib/reports';
import { isSupabaseAvailable, supabase } from '@/lib/supabase';
import type { Kind } from '@/types';

/** The entry with this link, when Trove has it already. */
async function findListed(url: string) {
  const bare = url.replace(/\/+$/, '');
  const { data } = await supabase
    .from('ai_tools')
    .select('name')
    .in('url', [bare, `${bare}/`])
    .limit(1);
  return data?.[0];
}

// The button that had the focus is gone by then, and screen readers read what gets it next
const focus = (element: HTMLElement | null) => element?.focus();

/** Lets a visitor suggest an entry. It waits for the admin and never goes live by itself. */
export function SuggestForm() {
  const { user, openSignIn } = useAuth();
  const [kind, setKind] = useState<Kind>('app');
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState('');
  const [sent, setSent] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // What is filled in stays on the page
    if (!user) return openSignIn();

    const data = new FormData(event.currentTarget);
    const text = (field: string) => String(data.get(field) ?? '').trim();
    const [name, url, description] = [text('name'), text('url'), text('description')];
    setIsSending(true);
    setProblem('');

    const listed = await findListed(url);
    if (listed) {
      setProblem(`We already have ${listed.name}.`);
    } else {
      // The database checks all of this again
      const { error } = await supabase.from('tool_suggestions').insert({
        url,
        tool: { kind, name, description, url, category: 'Other', tags: [], ...(kind === 'skill' && { format: 'Skill' }) },
        verdict: 'check',
        signals: ['Suggested by a visitor'],
        sent_by: user.id,
      });
      if (error) setProblem(noteError(error.code, 'Somebody suggested this link before. Thank you anyway!'));
      else setSent(name);
    }
    setIsSending(false);
  };

  if (sent) {
    return (
      <div ref={focus} tabIndex={-1} className="outline-none">
        <EmptyState title="Thank you!" text={`We will look at ${sent}. If it fits, it shows up on Trove.`}>
          <div className="flex justify-center gap-2">
            <button type="button" className="btn btn-tonal state" onClick={() => setSent('')}>
              Suggest another
            </button>
            <Link href="/" className="btn btn-text state">Browse Trove</Link>
          </div>
        </EmptyState>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5">
      <Choice
        name="kind"
        label="What is it?"
        options={KIND_LIST.map(value => ({ value, label: kindName({ kind: value }) }))}
        value={kind}
        onChange={setKind}
      />
      <p className="-mt-3 text-muted">{KINDS[kind].intro}</p>
      <Field name="name" label="Name" minLength={2} maxLength={80} required />
      <Field
        name="url"
        label="Link"
        type="url"
        hint="The official website, or the project on GitHub."
        pattern="\s*https://[^\s'&quot;<>]+\s*"
        title="Start with https:// and leave out spaces."
        maxLength={300}
        required
      />
      <Field
        name="description"
        label="What does it do?"
        hint="One or two sentences, in plain words."
        minLength={15}
        maxLength={300}
        multiline
        required
      />
      {problem && <p className="alert" role="alert">{problem}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-filled state" disabled={isSending || !isSupabaseAvailable}>
          {isSending ? 'Sending…' : user ? 'Send suggestion' : 'Sign in to send'}
        </button>
        {!user && <p className="text-muted">Signing in keeps spam out.</p>}
      </div>
    </form>
  );
}
