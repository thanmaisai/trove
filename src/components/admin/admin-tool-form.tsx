'use client';

import { useState } from 'react';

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

export function AdminToolForm() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState('');
  const [pricing, setPricing] = useState('');
  const [image, setImage] = useState('');
  const [features, setFeatures] = useState('');
  const [favicon, setFavicon] = useState('');
  const [submitted, setSubmitted] = useState<AdminToolPayload | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Parse comma separated values
    const parsedTags = tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const parsedFeatures = features
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload: AdminToolPayload = {
      name,
      description,
      url,
      category,
      tags: parsedTags,
      pricing,
      image: image || null,
      features: parsedFeatures.length ? parsedFeatures : null,
      favicon: favicon || null,
    };

    try {
      const res = await fetch('/api/admin/ai-tools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const info = await res.json().catch(() => ({}));
        throw new Error(info.error || `Request failed (${res.status})`);
      }

      setSubmitted(payload);
      alert('Tool saved (admin only).');
      onReset();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save tool';
      alert(message);
    }
  };

  const onReset = () => {
    setName('');
    setDescription('');
    setUrl('');
    setCategory('');
    setTags('');
    setPricing('');
    setImage('');
    setFeatures('');
    setFavicon('');
    setSubmitted(null);
  };

  return (
    <div className="glass-card p-6 rounded-xl">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full rounded-md border border-border bg-background px-3 py-2"
            placeholder="Tool name"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            className="w-full rounded-md border border-border bg-background px-3 py-2"
            placeholder="Short description"
            rows={3}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">URL</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
              className="w-full rounded-md border border-border bg-background px-3 py-2"
              placeholder="https://example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Category</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
              className="w-full rounded-md border border-border bg-background px-3 py-2"
              placeholder="e.g., Productivity"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Tags (comma separated)</label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full rounded-md border border-border bg-background px-3 py-2"
              placeholder="chatbot, ai, helper"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Pricing</label>
            <input
              type="text"
              value={pricing}
              onChange={(e) => setPricing(e.target.value)}
              required
              className="w-full rounded-md border border-border bg-background px-3 py-2"
              placeholder="Free/Paid/Tiered"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Image URL (optional)</label>
            <input
              type="url"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              className="w-full rounded-md border border-border bg-background px-3 py-2"
              placeholder="https://..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Favicon URL (optional)</label>
            <input
              type="url"
              value={favicon}
              onChange={(e) => setFavicon(e.target.value)}
              className="w-full rounded-md border border-border bg-background px-3 py-2"
              placeholder="https://logo.clearbit.com/domain.com"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Features (comma separated, optional)</label>
          <input
            type="text"
            value={features}
            onChange={(e) => setFeatures(e.target.value)}
            className="w-full rounded-md border border-border bg-background px-3 py-2"
            placeholder="feature one, feature two"
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary-hover"
          >
            Submit (no-op)
          </button>
          <button
            type="button"
            onClick={onReset}
            className="px-4 py-2 rounded-md border border-border hover:bg-muted"
          >
            Reset
          </button>
        </div>
      </form>

      {submitted && (
        <div className="mt-6 p-4 rounded-md border border-border bg-muted text-sm overflow-auto">
          <div className="font-medium mb-2">Payload (not saved):</div>
          <pre className="whitespace-pre-wrap break-words">{JSON.stringify(submitted, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}

