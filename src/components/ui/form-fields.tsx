'use client';

import { ChangeEvent, FocusEvent, FormEvent, useId, useState } from 'react';

type FieldElement = HTMLInputElement | HTMLTextAreaElement;

interface FieldProps {
  name: string;
  label: string;
  defaultValue?: string | null;
  type?: 'text' | 'url' | 'date';
  multiline?: boolean;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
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
export function Field({ label, multiline = false, type = 'text', hint, exact = type === 'url', ...props }: FieldProps) {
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

export function Choice<Value extends string>({ name, label, options, value, onChange }: ChoiceProps<Value>) {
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
