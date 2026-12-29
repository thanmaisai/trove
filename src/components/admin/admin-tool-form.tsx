'use client';

import { FormEvent, useState } from 'react';
import { AITool } from '@/types';

interface AdminToolPayload {
  name: string;
  description: string;
  url: string;
  category: string;
  tags: string[];
  pricing: string;
  image: string | null;
  features: string[] | null;
  favicon: string | null;
}

interface AdminToolFormProps {
  /** The tool to edit, or null to add a new one. */
  tool: AITool | null;
  onSaved: (name: string) => void;
}

function readPayload(form: HTMLFormElement): AdminToolPayload {
  const data = new FormData(form);
  const text = (field: string) => String(data.get(field) ?? '').trim();
  const list = (field: string) => text(field).split(',').map(item => item.trim()).filter(Boolean);
  const features = list('features');

  return {
    name: text('name'),
    description: text('description'),
    url: text('url'),
    category: text('category'),
    tags: list('tags'),
    pricing: text('pricing'),
    image: text('image') || null,
    features: features.length ? features : null,
    favicon: text('favicon') || null,
  };
}

export function AdminToolForm({ tool, onSaved }: AdminToolFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = readPayload(event.currentTarget);
    setIsSubmitting(true);
    setError('');

    try {
      const response = await fetch(tool ? `/api/admin/ai-tools/${tool.id}` : '/api/admin/ai-tools', {
        method: tool ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const info = await response.json().catch(() => ({}));
        throw new Error(info.error || `Request failed (${response.status})`);
      }
      onSaved(payload.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the tool');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-5 pt-2">
      <label className="field">
        <input name="name" type="text" placeholder=" " defaultValue={tool?.name} required />
        <span>Name</span>
      </label>
      <label className="field">
        <input name="url" type="url" placeholder=" " defaultValue={tool?.url} required />
        <span>Website address</span>
      </label>
      <label className="field">
        <textarea name="description" placeholder=" " defaultValue={tool?.description} required />
        <span>Description</span>
      </label>
      <label className="field">
        <input name="category" type="text" placeholder=" " defaultValue={tool?.category} required />
        <span>Category</span>
      </label>
      <label className="field">
        <input name="pricing" type="text" placeholder=" " defaultValue={tool?.pricing} required />
        <span>Pricing</span>
      </label>
      <label className="field">
        <input name="tags" type="text" placeholder=" " defaultValue={tool?.tags.join(', ')} />
        <span>Tags, separated by commas</span>
      </label>
      <label className="field">
        <input name="features" type="text" placeholder=" " defaultValue={tool?.features?.join(', ')} />
        <span>Features, separated by commas</span>
      </label>
      <label className="field">
        <input name="image" type="url" placeholder=" " defaultValue={tool?.image ?? ''} />
        <span>Image address (optional)</span>
      </label>
      <label className="field">
        <input name="favicon" type="url" placeholder=" " defaultValue={tool?.favicon ?? ''} />
        <span>Logo address (optional)</span>
      </label>

      {error && <p className="alert" role="alert">{error}</p>}

      <button type="submit" className="btn btn-filled state justify-self-end" disabled={isSubmitting}>
        {isSubmitting ? 'Saving…' : 'Save'}
      </button>
    </form>
  );
}
