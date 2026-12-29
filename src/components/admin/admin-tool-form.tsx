'use client';

import { useState } from 'react';
import { Loader2, Plus, RotateCcw, Save, X } from 'lucide-react';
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
  editingTool?: AITool | null;
  onEditComplete?: () => void;
  onToolAdded?: () => void;
}

export function AdminToolForm({ editingTool, onEditComplete, onToolAdded }: AdminToolFormProps = {}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState('');
  const [pricing, setPricing] = useState('');
  const [image, setImage] = useState('');
  const [features, setFeatures] = useState('');
  const [favicon, setFavicon] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Fill the form when another tool is picked for editing
  const [loadedTool, setLoadedTool] = useState<AITool | null>(null);
  if (editingTool !== undefined && editingTool !== loadedTool) {
    setLoadedTool(editingTool);
    if (editingTool) {
      setName(editingTool.name);
      setDescription(editingTool.description);
      setUrl(editingTool.url);
      setCategory(editingTool.category);
      setTags(editingTool.tags.join(', '));
      setPricing(editingTool.pricing);
      setImage(editingTool.image || '');
      setFeatures(editingTool.features?.join(', ') || '');
      setFavicon(editingTool.favicon || '');
      setSubmitMessage(null);
    }
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitMessage(null);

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
      const isEditing = !!editingTool;
      const url = isEditing ? `/api/admin/ai-tools/${editingTool.id}` : '/api/admin/ai-tools';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const info = await res.json().catch(() => ({}));
        throw new Error(info.error || `Request failed (${res.status})`);
      }

      const action = isEditing ? 'updated' : 'added';
      onReset();
      setSubmitMessage({ type: 'success', text: `Tool "${name}" has been successfully ${action}!` });

      if (isEditing) {
        onEditComplete?.();
      } else {
        onToolAdded?.();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save tool';
      setSubmitMessage({ type: 'error', text: message });
    } finally {
      setIsSubmitting(false);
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
    setSubmitMessage(null);
  };

  const isEditing = !!editingTool;

  return (
    <div className="glass-card p-6 rounded-xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">
          {isEditing ? `Edit Tool: ${editingTool.name}` : 'Add New AI Tool'}
        </h2>
        {isEditing && onEditComplete && (
          <button
            onClick={() => {
              onReset();
              onEditComplete();
            }}
            className="p-2 rounded-md hover:bg-muted"
            title="Cancel editing"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Success/Error Message */}
      {submitMessage && (
        <div className={`mb-6 p-4 rounded-xl border ${
          submitMessage.type === 'success'
            ? 'bg-green-500/10 border-green-500/20 text-green-400'
            : 'bg-red-500/10 border-red-500/20 text-red-400'
        }`}>
          <p className="text-sm font-medium">{submitMessage.text}</p>
        </div>
      )}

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
              placeholder="https://example.com/icon.png"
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
            disabled={isSubmitting}
            className="flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {isEditing ? 'Updating...' : 'Adding Tool...'}
              </>
            ) : (
              <>
                {isEditing ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {isEditing ? 'Update Tool' : 'Add AI Tool'}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onReset}
            disabled={isSubmitting}
            className="flex items-center gap-2 px-4 py-2 rounded-md border border-border hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
        </div>
      </form>


    </div>
  );
}

