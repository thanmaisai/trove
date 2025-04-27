export interface AITool {
  id: string;
  name: string;
  description: string;
  url: string;
  category: string;
  tags: string[];
  pricing: string;
  image?: string;
  features?: string[];
  favicon?: string; // URL to the tool's favicon
}
