import { mcpServers } from '@/data/mcp-servers';
import { skills } from '@/data/skills';
import type { AITool } from '@/types';

const apps: Omit<AITool, 'kind'>[] = [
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
  },
  {
    id: '11',
    name: 'DALL-E',
    description: 'AI system by OpenAI that creates realistic images and art from natural language descriptions.',
    url: 'https://openai.com/dall-e-3',
    category: 'Image Generation',
    tags: ['Art', 'Design', 'Creative'],
    pricing: 'Paid',
    features: ['Text-to-image', 'Editing', 'Variations']
  },
  {
    id: '12',
    name: 'GitHub Copilot',
    description: 'AI pair programmer that helps you write code faster with suggestions based on comments and context.',
    url: 'https://github.com/features/copilot',
    category: 'Development',
    tags: ['Coding', 'Productivity', 'Autocomplete'],
    pricing: 'Freemium',
    price_note: 'Free plan. Paid plans start at $10 a month.',
    student_offer: 'Free Student plan for verified students.',
    source_url: 'https://github.com/features/copilot/plans',
    checked_at: '2026-12-29',
    features: ['Code completion', 'Function generation', 'Comment-to-code']
  },
  {
    id: '13',
    name: 'Grammarly',
    description: 'AI-powered writing assistant that helps with grammar, clarity, engagement, and delivery.',
    url: 'https://www.grammarly.com',
    category: 'Productivity',
    tags: ['Writing', 'Grammar', 'Editing'],
    pricing: 'Freemium',
    features: ['Grammar checking', 'Style suggestions', 'Tone detection']
  },
  {
    id: '14',
    name: 'Otter.ai',
    description: 'AI-powered meeting assistant that records, transcribes, and summarizes conversations in real-time.',
    url: 'https://otter.ai',
    category: 'Productivity',
    tags: ['Transcription', 'Meetings', 'Notes'],
    pricing: 'Freemium',
    features: ['Real-time transcription', 'Meeting summaries', 'Speaker identification']
  },
  {
    id: '15',
    name: 'Descript',
    description: 'All-in-one audio/video editing platform with AI-powered transcription and editing tools.',
    url: 'https://www.descript.com',
    category: 'Content Creation',
    tags: ['Audio', 'Video', 'Editing'],
    pricing: 'Freemium',
    features: ['Transcription', 'Text-based editing', 'Voice cloning']
  },
  {
    id: '16',
    name: 'Gemini',
    description: 'Google\'s multimodal AI model that can understand and generate text, images, audio, and more.',
    url: 'https://gemini.google.com',
    category: 'Chatbot',
    tags: ['Multimodal', 'Research', 'Conversation'],
    pricing: 'Freemium',
    features: ['Text generation', 'Image understanding', 'Code assistance']
  },
  {
    id: '17',
    name: 'Replicate',
    description: 'Platform for running machine learning models in the cloud with a simple API.',
    url: 'https://replicate.com',
    category: 'Development',
    tags: ['API', 'Machine Learning', 'Deployment'],
    pricing: 'Paid',
    features: ['Model hosting', 'API access', 'Custom deployments']
  },
  {
    id: '18',
    name: 'Eleven Labs',
    description: 'AI voice technology platform for generating realistic and emotional text-to-speech.',
    url: 'https://elevenlabs.io',
    category: 'Content Creation',
    tags: ['Voice', 'Audio', 'Text-to-Speech'],
    pricing: 'Freemium',
    features: ['Voice cloning', 'Multilingual', 'Emotional speech']
  },
  {
    id: '19',
    name: 'Tome',
    description: 'AI-powered storytelling format that helps create beautiful, interactive presentations.',
    url: 'https://tome.app',
    category: 'Productivity',
    tags: ['Presentations', 'Design', 'Storytelling'],
    pricing: 'Freemium',
    features: ['AI-generated content', 'Interactive design', 'Collaboration']
  },
  {
    id: '20',
    name: 'Pika Labs',
    description: 'AI video generation platform that transforms text and images into high-quality videos.',
    url: 'https://pika.art',
    category: 'Video Generation',
    tags: ['Video', 'Animation', 'Creative'],
    pricing: 'Freemium',
    features: ['Text-to-video', 'Image-to-video', 'Style transfer']
  },
  {
    id: '21',
    name: 'Krea AI',
    description: 'Creative AI platform for generating and editing images with intuitive tools.',
    url: 'https://www.krea.ai',
    category: 'Image Generation',
    tags: ['Design', 'Creative', 'Editing'],
    pricing: 'Freemium',
    features: ['Text-to-image', 'Image editing', 'Variations']
  },
  {
    id: '22',
    name: 'Codeium',
    description: 'Free AI-powered code completion and chat tool for developers.',
    url: 'https://codeium.com',
    category: 'Development',
    tags: ['Coding', 'Productivity', 'Autocomplete'],
    pricing: 'Freemium',
    features: ['Code completion', 'Code chat', 'Multiple IDEs support']
  },
  {
    id: '23',
    name: 'Murf AI',
    description: 'AI voice generator that creates studio-quality voiceovers for videos and presentations.',
    url: 'https://murf.ai',
    category: 'Content Creation',
    tags: ['Voice', 'Audio', 'Text-to-Speech'],
    pricing: 'Freemium',
    features: ['Voice cloning', 'Multiple languages', 'Voice styles']
  },
  {
    id: '24',
    name: 'You.com',
    description: 'AI search engine with chat capabilities and app integrations.',
    url: 'https://you.com',
    category: 'Search',
    tags: ['Search', 'Chat', 'Research'],
    pricing: 'Freemium',
    features: ['Web search', 'AI chat', 'App integrations']
  },
  {
    id: '25',
    name: 'Gamma',
    description: 'AI-powered presentation platform that creates beautiful slides from simple text prompts.',
    url: 'https://gamma.app',
    category: 'Productivity',
    tags: ['Presentations', 'Design', 'Content Creation'],
    pricing: 'Freemium',
    features: ['AI-generated slides', 'Templates', 'Collaboration']
  },
  {
    id: '26',
    name: 'Leonardo.AI',
    description: 'AI-powered creative platform for generating and editing images with advanced controls.',
    url: 'https://leonardo.ai',
    category: 'Image Generation',
    tags: ['Art', 'Design', 'Creative'],
    pricing: 'Freemium',
    features: ['Text-to-image', 'Fine-tuning', 'Canvas editing']
  },
  {
    id: '27',
    name: 'Firefly',
    description: 'Adobe\'s AI image generation tool integrated with Creative Cloud applications.',
    url: 'https://firefly.adobe.com',
    category: 'Image Generation',
    tags: ['Design', 'Creative', 'Adobe'],
    pricing: 'Paid',
    features: ['Text-to-image', 'Style transfer', 'Creative Cloud integration']
  },
  {
    id: '28',
    name: 'Whisper',
    description: 'OpenAI\'s speech recognition system that can transcribe and translate audio with high accuracy.',
    url: 'https://openai.com/research/whisper',
    category: 'Productivity',
    tags: ['Transcription', 'Translation', 'Audio'],
    pricing: 'Free/Self-hosted',
    features: ['Multilingual', 'Transcription', 'Translation']
  },
  {
    id: '29',
    name: 'Luma AI',
    description: 'AI platform for creating 3D objects, scenes, and videos from text or images.',
    url: 'https://lumalabs.ai',
    category: 'Video Generation',
    tags: ['3D', 'Video', 'Creative'],
    pricing: 'Freemium',
    features: ['Text-to-3D', 'Text-to-video', 'Dream Machine']
  },
  {
    id: '30',
    name: 'Cohere',
    description: 'AI platform providing large language models for text generation, classification, and embedding.',
    url: 'https://cohere.com',
    category: 'Development',
    tags: ['NLP', 'API', 'Text Generation'],
    pricing: 'Freemium',
    features: ['Text generation', 'Embeddings', 'Classification']
  }
];

export const aiTools: AITool[] = [
  ...apps.map(app => ({ ...app, kind: 'app' as const })),
  ...mcpServers,
  ...skills,
];
