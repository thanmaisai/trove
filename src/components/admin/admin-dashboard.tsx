'use client';

import { useState } from 'react';
import { AdminToolForm } from './admin-tool-form';
import { AdminToolsList } from './admin-tools-list';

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

export function AdminDashboard() {
  const [editingTool, setEditingTool] = useState<AITool | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleEdit = (tool: AITool) => {
    setEditingTool(tool);
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditComplete = () => {
    setEditingTool(null);
    // Trigger refresh of the tools list
    setRefreshTrigger(prev => prev + 1);
  };

  const handleToolAdded = () => {
    // Trigger refresh of the tools list when a new tool is added
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="space-y-8">
      {/* Form Section */}
      <AdminToolForm
        editingTool={editingTool}
        onEditComplete={handleEditComplete}
        onToolAdded={handleToolAdded}
      />
      
      {/* Tools List Section */}
      <AdminToolsList 
        onEdit={handleEdit}
        refreshTrigger={refreshTrigger}
      />
    </div>
  );
}
