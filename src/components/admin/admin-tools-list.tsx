'use client';

import { useState, useEffect } from 'react';
import { Trash2, Edit, ExternalLink, Loader2 } from 'lucide-react';

interface AITool {
  id: string;
  name: string;
  description: string;
  url: string;
  category: string;
  tags: string[];
  pricing: string;
  image?: string;
  features?: string[];
  favicon?: string;
  created_at: string;
}

interface AdminToolsListProps {
  onEdit: (tool: AITool) => void;
  refreshTrigger: number;
}

export function AdminToolsList({ onEdit, refreshTrigger }: AdminToolsListProps) {
  const [tools, setTools] = useState<AITool[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchTools = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/admin/ai-tools');
      if (!response.ok) {
        throw new Error('Failed to fetch tools');
      }
      const data = await response.json();
      setTools(data.tools || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tools');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      setDeletingId(id);
      const response = await fetch(`/api/admin/ai-tools/${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const info = await response.json().catch(() => ({}));
        throw new Error(info.error || 'Failed to delete tool');
      }

      // Remove from local state
      setTools(tools.filter(tool => tool.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete tool');
    } finally {
      setDeletingId(null);
    }
  };

  useEffect(() => {
    fetchTools();
  }, [refreshTrigger]);

  if (loading) {
    return (
      <div className="glass-card p-6 rounded-xl">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          <span>Loading tools...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card p-6 rounded-xl">
        <div className="text-center py-8">
          <p className="text-red-400 mb-4">{error}</p>
          <button
            onClick={fetchTools}
            className="px-4 py-2 rounded-md bg-primary text-primary-foreground hover:bg-primary-hover"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card p-6 rounded-xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">Existing AI Tools ({tools.length})</h2>
        <button
          onClick={fetchTools}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          Refresh
        </button>
      </div>

      {tools.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <p>No tools found. Add your first tool using the form above.</p>
        </div>
      ) : (
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {tools.map((tool) => (
            <div
              key={tool.id}
              className="border border-border rounded-lg p-4 hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    {tool.favicon && (
                      <img
                        src={tool.favicon}
                        alt=""
                        className="w-4 h-4 rounded"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    )}
                    <h3 className="font-medium truncate">{tool.name}</h3>
                    <span className="text-xs bg-muted px-2 py-1 rounded">
                      {tool.category}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                    {tool.description}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>{tool.pricing}</span>
                    <span>{tool.tags.join(', ')}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <a
                    href={tool.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-md hover:bg-muted"
                    title="Visit website"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <button
                    onClick={() => onEdit(tool)}
                    className="p-2 rounded-md hover:bg-muted"
                    title="Edit tool"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(tool.id, tool.name)}
                    disabled={deletingId === tool.id}
                    className="p-2 rounded-md hover:bg-red-500/10 text-red-400 disabled:opacity-50"
                    title="Delete tool"
                  >
                    {deletingId === tool.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
