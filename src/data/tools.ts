import { AITool } from '@/types';

export const aiTools: AITool[] = [
  {
    id: '1',
    name: 'ChatGPT',
    description: 'An AI chatbot developed by OpenAI, based on the GPT architecture.',
    url: 'https://chat.openai.com',
    category: 'Chatbot',
    tags: ['Text Generation', 'Conversation', 'Writing Assistant'],
    pricing: 'Freemium',
    features: ['Text generation', 'Code assistance', 'Creative writing']
  },
  {
    id: '2',
    name: 'Midjourney',
    description: 'An AI art generator that creates images from textual descriptions.',
    url: 'https://www.midjourney.com',
    category: 'Image Generation',
    tags: ['Art', 'Design', 'Creative'],
    pricing: 'Paid',
    features: ['Image generation', 'Style customization', 'High-resolution output']
  },
  {
    id: '3',
    name: 'Notion AI',
    description: 'AI writing assistant integrated with Notion workspace.',
    url: 'https://www.notion.so/product/ai',
    category: 'Productivity',
    tags: ['Writing', 'Summarization', 'Brainstorming'],
    pricing: 'Paid',
    features: ['Text completion', 'Summarization', 'Translation']
  },
  {
    id: '4',
    name: 'Jasper',
    description: 'AI content platform for marketing teams to create content.',
    url: 'https://www.jasper.ai',
    category: 'Content Creation',
    tags: ['Marketing', 'Copywriting', 'SEO'],
    pricing: 'Paid',
    features: ['Blog writing', 'Ad copy', 'Social media content']
  },
  {
    id: '5',
    name: 'Runway',
    description: 'Creative toolkit powered by AI for video editing and generation.',
    url: 'https://runwayml.com',
    category: 'Video Generation',
    tags: ['Video', 'Editing', 'Creative'],
    pricing: 'Freemium',
    features: ['Video generation', 'Motion tracking', 'Green screen']
  },
  {
    id: '6',
    name: 'Anthropic Claude',
    description: 'A conversational AI assistant focused on helpfulness, harmlessness, and honesty.',
    url: 'https://www.anthropic.com/claude',
    category: 'Chatbot',
    tags: ['Text Generation', 'Conversation', 'Research'],
    pricing: 'Freemium',
    features: ['Long context window', 'Reduced hallucinations', 'Document analysis']
  },
  {
    id: '7',
    name: 'Stable Diffusion',
    description: 'Open-source AI art generator capable of creating detailed images from text descriptions.',
    url: 'https://stability.ai',
    category: 'Image Generation',
    tags: ['Art', 'Open Source', 'Creative'],
    pricing: 'Free/Self-hosted',
    features: ['Text-to-image', 'Image-to-image', 'Inpainting']
  },
  {
    id: '8',
    name: 'Perplexity AI',
    description: 'AI search engine that provides answers with cited sources.',
    url: 'https://www.perplexity.ai',
    category: 'Search',
    tags: ['Research', 'Information', 'Citations'],
    pricing: 'Freemium',
    features: ['Web search', 'Citation tracking', 'Conversational interface']
  },
  {
    id: '9',
    name: 'Synthesia',
    description: 'AI video generation platform that creates videos with virtual avatars.',
    url: 'https://www.synthesia.io',
    category: 'Video Generation',
    tags: ['Video', 'Avatars', 'Presentations'],
    pricing: 'Paid',
    features: ['AI avatars', 'Text-to-video', 'Multiple languages']
  },
  {
    id: '10',
    name: 'Hugging Face',
    description: 'Platform for sharing and deploying machine learning models.',
    url: 'https://huggingface.co',
    category: 'Development',
    tags: ['Machine Learning', 'Models', 'Open Source'],
    pricing: 'Freemium',
    features: ['Model hosting', 'Datasets', 'Spaces for demos']
  }
];
