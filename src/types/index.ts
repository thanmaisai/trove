export interface AITool {
  id: string;
  name: string;
  description: string;
  url: string;
  category: string;
  tags: string[];
  pricing: string;
  image?: string | null;
  features?: string[] | null;
  favicon?: string | null; // URL to the tool's favicon
  created_at?: string;
  updated_at?: string;
}
