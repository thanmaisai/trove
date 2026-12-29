'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AITool } from '@/types';
import { AdminToolForm } from './admin-tool-form';
import { AdminToolsList } from './admin-tools-list';

export function AdminDashboard() {
  const [editingTool, setEditingTool] = useState<AITool | null>(null);
  const queryClient = useQueryClient();

  // Refreshes the admin list and the public pages
  const refreshTools = () => queryClient.invalidateQueries({ queryKey: ['ai-tools'] });

  const handleEdit = (tool: AITool) => {
    setEditingTool(tool);
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditComplete = () => {
    setEditingTool(null);
    refreshTools();
  };

  return (
    <div className="space-y-8">
      {/* Form Section */}
      <AdminToolForm
        editingTool={editingTool}
        onEditComplete={handleEditComplete}
        onToolAdded={refreshTools}
      />
      
      {/* Tools List Section */}
      <AdminToolsList onEdit={handleEdit} />
    </div>
  );
}
