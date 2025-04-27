const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const readline = require('readline');
const crypto = require('crypto');

// Load environment variables from .env.local
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables. Please check your .env.local file.');
  process.exit(1);
}

// Create a Supabase client with the service role key for admin privileges
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Helper function to generate a UUID
function generateUUID() {
  return crypto.randomUUID();
}

// Create a hardcoded array of tools directly
// This avoids parsing issues with TypeScript syntax
const aiTools = [
  {
    name: 'ChatGPT',
    description: 'An AI chatbot developed by OpenAI, based on the GPT architecture.',
    url: 'https://chat.openai.com',
    category: 'Chatbot',
    tags: ['Text Generation', 'Conversation', 'Writing Assistant'],
    pricing: 'Freemium',
    features: ['Text generation', 'Code assistance', 'Creative writing']
  },
  {
    name: 'Midjourney',
    description: 'An AI art generator that creates images from textual descriptions.',
    url: 'https://www.midjourney.com',
    category: 'Image Generation',
    tags: ['Art', 'Design', 'Creative'],
    pricing: 'Paid',
    features: ['Image generation', 'Style customization', 'High-resolution output']
  },
  {
    name: 'Notion AI',
    description: 'AI writing assistant integrated with Notion workspace.',
    url: 'https://www.notion.so/product/ai',
    category: 'Productivity',
    tags: ['Writing', 'Summarization', 'Brainstorming'],
    pricing: 'Paid',
    features: ['Text completion', 'Summarization', 'Translation']
  },
  {
    name: 'Jasper',
    description: 'AI content platform for marketing teams to create content.',
    url: 'https://www.jasper.ai',
    category: 'Content Creation',
    tags: ['Marketing', 'Copywriting', 'SEO'],
    pricing: 'Paid',
    features: ['Blog writing', 'Ad copy', 'Social media content']
  },
  {
    name: 'Runway',
    description: 'Creative toolkit powered by AI for video editing and generation.',
    url: 'https://runwayml.com',
    category: 'Video Generation',
    tags: ['Video', 'Editing', 'Creative'],
    pricing: 'Freemium',
    features: ['Video generation', 'Motion tracking', 'Green screen']
  },
  {
    name: 'Anthropic Claude',
    description: 'A conversational AI assistant focused on helpfulness, harmlessness, and honesty.',
    url: 'https://www.anthropic.com/claude',
    category: 'Chatbot',
    tags: ['Text Generation', 'Conversation', 'Research'],
    pricing: 'Freemium',
    features: ['Long context window', 'Reduced hallucinations', 'Document analysis']
  },
  {
    name: 'Stable Diffusion',
    description: 'Open-source AI art generator capable of creating detailed images from text descriptions.',
    url: 'https://stability.ai',
    category: 'Image Generation',
    tags: ['Art', 'Open Source', 'Creative'],
    pricing: 'Free/Self-hosted',
    features: ['Text-to-image', 'Image-to-image', 'Inpainting']
  },
  {
    name: 'Perplexity AI',
    description: 'AI search engine that provides answers with cited sources.',
    url: 'https://www.perplexity.ai',
    category: 'Search',
    tags: ['Research', 'Information', 'Citations'],
    pricing: 'Freemium',
    features: ['Web search', 'Citation tracking', 'Conversational interface']
  },
  {
    name: 'Synthesia',
    description: 'AI video generation platform that creates videos with virtual avatars.',
    url: 'https://www.synthesia.io',
    category: 'Video Generation',
    tags: ['Video', 'Avatars', 'Presentations'],
    pricing: 'Paid',
    features: ['AI avatars', 'Text-to-video', 'Multiple languages']
  },
  {
    name: 'Hugging Face',
    description: 'Platform for sharing and deploying machine learning models.',
    url: 'https://huggingface.co',
    category: 'Development',
    tags: ['Machine Learning', 'Models', 'Open Source'],
    pricing: 'Freemium',
    features: ['Model hosting', 'Datasets', 'Spaces for demos']
  },
  {
    name: 'Dall-E 3',
    description: 'Advanced AI image generation model by OpenAI that creates detailed images from text descriptions.',
    url: 'https://openai.com/dall-e-3',
    category: 'Image Generation',
    tags: ['Art', 'Design', 'Creative'],
    pricing: 'Paid',
    features: ['Text-to-image', 'High detail', 'Creative interpretation']
  },
  {
    name: 'GitHub Copilot',
    description: 'AI pair programmer that helps write better code faster by suggesting whole lines or blocks of code.',
    url: 'https://github.com/features/copilot',
    category: 'Development',
    tags: ['Coding', 'Productivity', 'AI Assistant'],
    pricing: 'Paid',
    features: ['Code completion', 'Function suggestions', 'Documentation generation']
  },
  {
    name: 'Grammarly',
    description: 'AI-powered writing assistant that helps with grammar, clarity, engagement, and delivery.',
    url: 'https://www.grammarly.com',
    category: 'Writing',
    tags: ['Grammar', 'Editing', 'Productivity'],
    pricing: 'Freemium',
    features: ['Grammar checking', 'Style suggestions', 'Tone detection']
  },
  {
    name: 'Otter.ai',
    description: 'AI-powered meeting assistant that records, transcribes, and summarizes meetings in real-time.',
    url: 'https://otter.ai',
    category: 'Productivity',
    tags: ['Transcription', 'Meetings', 'Notes'],
    pricing: 'Freemium',
    features: ['Real-time transcription', 'Meeting summaries', 'Speaker identification']
  },
  {
    name: 'Replicate',
    description: 'Platform for running machine learning models in the cloud with a simple API.',
    url: 'https://replicate.com',
    category: 'Development',
    tags: ['API', 'Machine Learning', 'Cloud'],
    pricing: 'Pay-per-use',
    features: ['Model hosting', 'API access', 'Version control']
  },
  {
    name: 'Descript',
    description: 'All-in-one audio and video editing software powered by AI.',
    url: 'https://www.descript.com',
    category: 'Video Generation',
    tags: ['Audio', 'Video', 'Editing'],
    pricing: 'Freemium',
    features: ['Transcription', 'Overdub voice cloning', 'Studio sound']
  },
  {
    name: 'Copy.ai',
    description: 'AI-powered copywriting tool that generates high-quality content for marketing.',
    url: 'https://www.copy.ai',
    category: 'Content Creation',
    tags: ['Copywriting', 'Marketing', 'Content'],
    pricing: 'Freemium',
    features: ['Blog content', 'Social media posts', 'Email templates']
  },
  {
    name: 'Krisp',
    description: 'AI-powered noise cancellation app that removes background noise from calls.',
    url: 'https://krisp.ai',
    category: 'Audio',
    tags: ['Noise Cancellation', 'Meetings', 'Productivity'],
    pricing: 'Freemium',
    features: ['Noise cancellation', 'Echo removal', 'Voice enhancement']
  },
  {
    name: 'Lensa',
    description: 'AI-powered photo editing app that enhances portraits and creates artistic avatars.',
    url: 'https://prisma-ai.com/lensa',
    category: 'Image Generation',
    tags: ['Photo Editing', 'Portraits', 'Avatars'],
    pricing: 'Paid',
    features: ['Portrait enhancement', 'Magic avatars', 'Photo editing']
  },
  {
    name: 'Murf',
    description: 'AI voice generator that creates studio-quality voiceovers for videos and presentations.',
    url: 'https://murf.ai',
    category: 'Audio',
    tags: ['Voice', 'Text-to-Speech', 'Voiceover'],
    pricing: 'Freemium',
    features: ['Text-to-speech', 'Voice cloning', 'Multiple languages']
  },
  {
    name: 'Tome',
    description: 'AI-powered storytelling format that helps create beautiful, interactive presentations.',
    url: 'https://tome.app',
    category: 'Productivity',
    tags: ['Presentations', 'Storytelling', 'Design'],
    pricing: 'Freemium',
    features: ['AI-generated content', 'Interactive presentations', 'Responsive design']
  },
  {
    name: 'Fireflies.ai',
    description: 'AI meeting assistant that records, transcribes, and analyzes voice conversations.',
    url: 'https://fireflies.ai',
    category: 'Productivity',
    tags: ['Meetings', 'Transcription', 'Analysis'],
    pricing: 'Freemium',
    features: ['Meeting transcription', 'Search', 'Analytics']
  },
  {
    name: 'Gamma',
    description: 'AI-powered presentation platform that turns simple text into beautiful presentations.',
    url: 'https://gamma.app',
    category: 'Productivity',
    tags: ['Presentations', 'Design', 'Content Creation'],
    pricing: 'Freemium',
    features: ['AI-generated slides', 'Templates', 'Collaboration']
  },
  {
    name: 'Mem',
    description: 'AI-powered note-taking app that organizes your thoughts and knowledge.',
    url: 'https://mem.ai',
    category: 'Productivity',
    tags: ['Notes', 'Knowledge Management', 'Organization'],
    pricing: 'Freemium',
    features: ['AI organization', 'Smart search', 'Knowledge connections']
  },
  {
    name: 'Eleven Labs',
    description: 'AI voice generation platform that creates realistic and expressive voices.',
    url: 'https://elevenlabs.io',
    category: 'Audio',
    tags: ['Voice', 'Text-to-Speech', 'AI Voices'],
    pricing: 'Freemium',
    features: ['Voice cloning', 'Multilingual', 'Emotion control']
  },
  {
    name: 'Runway Gen-2',
    description: 'AI video generation model that creates videos from text prompts or images.',
    url: 'https://runwayml.com/gen-2',
    category: 'Video Generation',
    tags: ['Video', 'Text-to-Video', 'Creative'],
    pricing: 'Paid',
    features: ['Text-to-video', 'Image-to-video', 'Video editing']
  },
  {
    name: 'Anthropic Claude 3',
    description: 'Advanced AI assistant with strong reasoning capabilities and reduced hallucinations.',
    url: 'https://www.anthropic.com/claude',
    category: 'Chatbot',
    tags: ['AI Assistant', 'Research', 'Enterprise'],
    pricing: 'Paid',
    features: ['Long context window', 'Reasoning', 'Document analysis']
  },
  {
    name: 'Gemini',
    description: 'Google\'s multimodal AI model that can process text, images, audio, and video.',
    url: 'https://gemini.google.com',
    category: 'Chatbot',
    tags: ['Multimodal', 'Google', 'AI Assistant'],
    pricing: 'Freemium',
    features: ['Multimodal understanding', 'Code generation', 'Creative writing']
  },
  {
    name: 'Pika Labs',
    description: 'AI video generation platform that creates high-quality videos from text prompts.',
    url: 'https://pika.art',
    category: 'Video Generation',
    tags: ['Video', 'Text-to-Video', 'Creative'],
    pricing: 'Freemium',
    features: ['Text-to-video', 'Style customization', 'Animation']
  },
  {
    name: 'Caktus AI',
    description: 'AI-powered educational assistant for students and researchers.',
    url: 'https://www.caktus.ai',
    category: 'Education',
    tags: ['Learning', 'Research', 'Writing'],
    pricing: 'Freemium',
    features: ['Essay assistance', 'Research help', 'Study tools']
  },
  {
    name: 'Bing Chat',
    description: 'Microsoft\'s AI-powered chat assistant integrated with Bing search.',
    url: 'https://www.bing.com/chat',
    category: 'Chatbot',
    tags: ['Search', 'Microsoft', 'AI Assistant'],
    pricing: 'Free',
    features: ['Web search', 'Image generation', 'Citation']
  },
  {
    name: 'Bard',
    description: 'Google\'s conversational AI service powered by the PaLM language model.',
    url: 'https://bard.google.com',
    category: 'Chatbot',
    tags: ['Google', 'AI Assistant', 'Conversation'],
    pricing: 'Free',
    features: ['Real-time information', 'Creative writing', 'Coding assistance']
  },
  {
    name: 'Writesonic',
    description: 'AI writing platform for creating marketing copy, blog posts, and more.',
    url: 'https://writesonic.com',
    category: 'Content Creation',
    tags: ['Writing', 'Marketing', 'SEO'],
    pricing: 'Freemium',
    features: ['Blog writing', 'Ad copy', 'Product descriptions']
  }
];

// Helper function to extract domain from URL
function extractDomain(url) {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname;
  } catch {
    // If URL parsing fails, try a simple regex approach
    const match = url.match(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?([^:/\n?]+)/i);
    return match ? match[1] : url;
  }
}

// Helper function to get favicon URL
function getFaviconUrl(url) {
  const domain = extractDomain(url);
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
}

// Helper function to prompt user for input
function promptUser(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise(resolve => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

async function migrateData() {
  console.log('Starting migration of AI tools to Supabase...');

  try {
    // Initialize existingToolNames at the top level
    let existingToolNames = [];
    let skipExisting = false;

    // First, check if the table exists and has data
    const { count, error: countError } = await supabase
      .from('ai_tools')
      .select('*', { count: 'exact', head: true });

    if (countError) {
      throw countError;
    }

    if (count && count > 0) {
      console.log(`Found ${count} existing records in the ai_tools table.`);
      const proceed = await promptUser('Do you want to: \n1. Skip existing tools (by name) and add only new ones\n2. Proceed and potentially create duplicates\n3. Abort migration\nEnter your choice (1/2/3): ');

      if (proceed === '3') {
        console.log('Migration aborted by user.');
        process.exit(0);
      } else if (proceed !== '1' && proceed !== '2') {
        console.log('Invalid choice. Migration aborted.');
        process.exit(0);
      }

      // If user chose option 1, get existing tool names
      if (proceed === '1') {
        skipExisting = true;
        const { data: existingTools, error: fetchError } = await supabase
          .from('ai_tools')
          .select('name');

        if (fetchError) {
          console.error('Error fetching existing tools:', fetchError);
          process.exit(1);
        }

        existingToolNames = existingTools.map(tool => tool.name.toLowerCase());
        console.log(`Found ${existingToolNames.length} existing tool names to skip.`);
      }
    }

    // Process each AI tool
    for (const tool of aiTools) {
      console.log(`Processing ${tool.name}...`);

      // Skip if tool already exists and user chose to skip existing tools
      if (skipExisting && existingToolNames.includes(tool.name.toLowerCase())) {
        console.log(`Skipping ${tool.name} as it already exists.`);
        continue;
      }

      // Get favicon URL
      let favicon = tool.favicon;
      if (!favicon && tool.url) {
        favicon = getFaviconUrl(tool.url);
        console.log(`Using Google favicon for ${tool.name}: ${favicon}`);
      }

      // Add timestamps
      const now = new Date().toISOString();

      // Generate a UUID for the tool
      const id = generateUUID();

      // Insert the tool into Supabase
      const { error } = await supabase
        .from('ai_tools')
        .insert([{
          id,
          ...tool,
          favicon,
          created_at: now,
          updated_at: now
        }]);

      if (error) {
        console.error(`Error inserting ${tool.name}:`, error);
      } else {
        console.log(`Successfully inserted ${tool.name}`);
      }
    }

    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

// Run the migration
migrateData();
