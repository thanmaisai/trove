'use client';

import { ChangeEvent, FocusEvent, FormEvent, useId, useState } from 'react';
import { Icon } from '@/components/icon';
import { sendAdminRequest } from '@/hooks/use-admin-entry';
import { ALL_KINDS, kindName, priceLabel } from '@/lib/kinds';
import type { AdminTool, Kind } from '@/types';

interface AdminToolFormProps {
  /** The entry to edit, or null to add a new one. */
  tool: AdminTool | null;
  /** What a new entry starts as. A website is always a favorite. */
  startKind?: Kind;
  onSaved: (name: string) => void;
}

/** What the form holds. Fields of the other kinds are not on the page, so they come out empty and get cleared. */
function readPayload(form: HTMLFormElement) {
  const data = new FormData(form);
  const text = (field: string) => String(data.get(field) ?? '').trim();
  const list = (field: string, separator: string) =>
    text(field).split(separator).map(item => item.trim()).filter(Boolean);
  const features = list('features', '\n');
  const optional = [
    'url', 'image', 'favicon', 'pricing', 'price_note', 'student_offer', 'author', 'format', 'prompt',
    'slug', 'address', 'command', 'sign_in', 'token_url', 'source_url', 'checked_at', 'update_note',
  ];

  return {
    kind: text('kind'),
    name: text('name'),
    description: text('description'),
    category: text('category'),
    tags: list('tags', ','),
    features: features.length ? features : null,
    is_favorite: data.has('is_favorite'),
    needs_update: data.has('needs_update'),
    ...Object.fromEntries(optional.map(field => [field, text(field) || null])),
  };
}

type FieldElement = HTMLInputElement | HTMLTextAreaElement;

interface FieldProps {
  name: string;
  label: string;
  defaultValue?: string | null;
  type?: 'text' | 'url' | 'date';
  multiline?: boolean;
  required?: boolean;
  hint?: string;
  pattern?: string;
  /** Says what the pattern allows. Shows with the error. */
  title?: string;
  /** For values that are not words: keeps the keyboard from changing them. */
  exact?: boolean;
}

const EXACT = { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false };

/** The browser's own error text. It does not say what a pattern allows, so that comes from the title. */
function errorText({ validationMessage, validity, title }: FieldElement): string {
  return validity.patternMismatch ? `${validationMessage} ${title}` : validationMessage;
}

/** Text field that shows the browser's own error text below it, first after leaving the field or on save. */
function Field({ label, multiline = false, type = 'text', hint, exact = type === 'url', ...props }: FieldProps) {
  const id = useId();
  const defaultValue = props.defaultValue ?? '';
  const [error, setError] = useState('');
  const shared = {
    ...props,
    ...(exact && EXACT),
    defaultValue,
    placeholder: ' ',
    'aria-invalid': error ? true : undefined,
    'aria-describedby': [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined,
    onInvalid: (event: FormEvent<FieldElement>) => setError(errorText(event.currentTarget)),
    onBlur: ({ currentTarget }: FocusEvent<FieldElement>) => {
      if (currentTarget.value !== defaultValue) setError(errorText(currentTarget));
    },
    // While typing, an error can only go away
    onChange: ({ currentTarget }: ChangeEvent<FieldElement>) => {
      if (error) setError(errorText(currentTarget));
    },
  };

  return (
    <div>
      {/* Above the field, where suggestions from the browser do not cover it */}
      {hint && <p id={`${id}-hint`} className="field-hint">{hint}</p>}
      <label className="field">
        {multiline ? <textarea {...shared} /> : <input type={type} {...shared} />}
        <span>{label}{!props.required && ' (optional)'}</span>
      </label>
      {error && <p id={`${id}-error`} className="field-error">Error: {error}</p>}
    </div>
  );
}

interface ChoiceProps<Value extends string> {
  name: string;
  label: string;
  options: { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
}

function Choice<Value extends string>({ name, label, options, value, onChange }: ChoiceProps<Value>) {
  return (
    <fieldset className="choice">
      <legend className="title-small">{label}</legend>
      {options.map(option => (
        <label key={option.value}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

interface SwitchProps {
  name: string;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function Switch({ name, label, hint, checked, onChange }: SwitchProps) {
  const id = useId();
  return (
    <label className="switch-row">
      <span className="flex-1">
        <span className="body-large block">{label}</span>
        <span id={id} className="block text-muted">{hint}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        className="switch"
        name={name}
        checked={checked}
        onChange={event => onChange(event.target.checked)}
        aria-describedby={id}
      />
    </label>
  );
}

const NO_PRICE = '';

export function AdminToolForm({ tool, startKind = 'app', onSaved }: AdminToolFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [kind, setKind] = useState(tool?.kind ?? startKind);
  const [pricing, setPricing] = useState(tool?.pricing ?? NO_PRICE);
  const [format, setFormat] = useState(tool?.format ?? 'Skill');
  const [runs, setRuns] = useState<'online' | 'local'>(tool?.command ? 'local' : 'online');
  const [isFavorite, setIsFavorite] = useState(!!tool?.is_favorite);
  // A new entry often holds only the basics, and this keeps it from being forgotten
  const [needsUpdate, setNeedsUpdate] = useState(tool ? !!tool.update : startKind !== 'site');
  // A date without its page says nothing, so filling in one asks for the other
  const [isChecked, setIsChecked] = useState(!!tool?.checked_at);

  const isPrompt = kind === 'skill' && format === 'Prompt';
  const isSite = kind === 'site';
  const prices = [...new Set([NO_PRICE, 'Free', 'Freemium', 'Paid', pricing])];

  const handleInput = ({ currentTarget }: FormEvent<HTMLFormElement>) => {
    const data = new FormData(currentTarget);
    setIsChecked(!!data.get('source_url') || !!data.get('checked_at'));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = readPayload(event.currentTarget);
    setIsSubmitting(true);
    setError('');

    try {
      await sendAdminRequest(tool ? `/${tool.id}` : '', tool ? 'PUT' : 'POST', payload);
      onSaved(payload.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the entry');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      onInput={handleInput}
      // The browser cannot point at a wrong field while the section around it is closed
      onInvalidCapture={event => {
        const section = (event.target as Element).closest('details');
        if (section) section.open = true;
      }}
      className="grid gap-5 pt-2"
    >
      <Choice
        name="kind"
        label="Type"
        options={ALL_KINDS.map(value => ({ value, label: kindName({ kind: value }) }))}
        value={kind}
        onChange={setKind}
      />
      {isSite && <p className="-mt-3 text-muted">Websites show among your favorites only.</p>}
      {kind === 'skill' && (
        <Choice
          name="format"
          label="Format"
          options={[
            { value: 'Skill', label: 'Skill to install' },
            { value: 'Prompt', label: 'Prompt to copy' },
          ]}
          value={format}
          onChange={setFormat}
        />
      )}

      <Field name="name" label="Name" defaultValue={tool?.name} required />
      {!isPrompt && <Field name="url" label="Link" type="url" defaultValue={tool?.url} required />}
      <Field name="description" label="Description" defaultValue={tool?.description} multiline required />
      {isPrompt && (
        <Field
          name="prompt"
          label="Prompt"
          defaultValue={tool?.prompt}
          hint="Put the parts to fill in between square brackets, for example: [your topic]"
          multiline
          required
        />
      )}

      <div className="switches">
        {!isSite && (
          <Switch
            name="is_favorite"
            label="Developer favorite"
            hint="Adds a star that everybody sees."
            checked={isFavorite}
            onChange={setIsFavorite}
          />
        )}
        <Switch
          name="needs_update"
          label="Update later with AI"
          hint="Puts it on a list that only you see, for an AI agent to complete."
          checked={needsUpdate}
          onChange={setNeedsUpdate}
        />
      </div>
      {needsUpdate && <Field name="update_note" label="What is missing" defaultValue={tool?.update?.note} />}

      <details className="more" open={!!tool}>
        <summary className="state">
          <span className="flex-1">
            <span className="title-medium block">More details</span>
            <span className="text-muted">All optional. You can add them later.</span>
          </span>
          <Icon name="arrow_forward" />
        </summary>
        <div className="grid gap-5 pt-4">
          <Field name="category" label="Category" defaultValue={tool?.category} />
          {(kind === 'mcp' || kind === 'skill') && <Field name="author" label="Made by" defaultValue={tool?.author} />}

          {kind === 'app' && (
            <>
              <Choice
                name="pricing"
                label="Price"
                options={prices.map(value => ({ value, label: value ? priceLabel(value) : 'Not known yet' }))}
                value={pricing}
                onChange={setPricing}
              />
              <Field
                name="price_note"
                label="Price details"
                defaultValue={tool?.price_note}
                hint="For example: Free plan. Paid plans start at $10 a month."
              />
              <Field name="student_offer" label="Student offer" defaultValue={tool?.student_offer} />
            </>
          )}

          {kind === 'mcp' && (
            <>
              <Choice
                name="runs"
                label="Runs"
                options={[
                  { value: 'online', label: 'Online' },
                  { value: 'local', label: 'On your computer' },
                ]}
                value={runs}
                onChange={setRuns}
              />
              <Field
                name="slug"
                label="Short name"
                defaultValue={tool?.slug}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                title="Use small letters, numbers and single dashes."
                hint="The name in setup commands. Leave it empty to make one from the name."
                exact
              />
              {runs === 'online' && (
                <Field
                  name="address"
                  label="Server address"
                  type="url"
                  defaultValue={tool?.address}
                  pattern="https://[^\s'&quot;]+"
                  title="Start with https:// and leave out spaces and quotes."
                />
              )}
              {runs === 'online' && (
                <Field
                  name="token_url"
                  label="Page to create a token"
                  type="url"
                  defaultValue={tool?.token_url}
                  pattern="https://.+"
                  title="Start with https://."
                  hint="Only for servers that Claude Code and Cursor cannot sign in to."
                />
              )}
              <Field
                name="sign_in"
                label="Account needed"
                defaultValue={tool?.sign_in}
                hint="For example: your GitHub account. Leave empty if people need none."
              />
            </>
          )}
          {((kind === 'mcp' && runs === 'local') || (kind === 'skill' && !isPrompt)) && (
            <Field
              name="command"
              label={kind === 'mcp' ? 'Command that starts it' : 'Command that installs it'}
              defaultValue={tool?.command}
              pattern="[^'&quot;]+"
              title="Leave out quotes."
              exact
            />
          )}

          <Field name="tags" label="Tags" defaultValue={tool?.tags.join(', ')} hint="Separate them with commas." />
          {!isPrompt && !isSite && (
            <>
              <Field
                name="features"
                label={kind === 'app' ? 'Features' : 'What it can do'}
                defaultValue={tool?.features?.join('\n')}
                hint="One on each line."
                multiline
              />
              <Field
                name="source_url"
                label="Page you checked this on"
                type="url"
                defaultValue={tool?.source_url}
                required={isChecked}
              />
              <Field
                name="checked_at"
                label="Day you checked it"
                type="date"
                defaultValue={tool?.checked_at}
                required={isChecked}
              />
            </>
          )}
          <Field
            name="favicon"
            label="Logo"
            type="url"
            defaultValue={tool?.favicon}
            hint="The address of an image, or of a website whose logo to use."
          />
          {kind === 'app' && <Field name="image" label="Image address" type="url" defaultValue={tool?.image} />}
        </div>
      </details>

      {error && <p className="alert" role="alert">{error}</p>}

      <button type="submit" className="btn btn-filled state justify-self-end" disabled={isSubmitting}>
        {isSubmitting ? 'Saving…' : 'Save'}
      </button>
    </form>
  );
}
