export interface AITool {
  id: string;
  name: string;
  description: string;
  url: string;
  category: string;
  tags: string[];
  pricing: string;
  image?: string;
  favicon?: string;
  features?: string[];
}
