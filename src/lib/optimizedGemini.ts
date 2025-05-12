import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import pThrottle from 'p-throttle';
import { v4 as uuidv4 } from 'uuid';
import { LRUCache } from 'lru-cache';

// Cache configuration
const CACHE_SIZE = 100;
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

// Rate limiting configuration
const REQUESTS_PER_MINUTE = 10; // Conservative limit
const CONCURRENT_REQUESTS = 2;

// Models configuration
const MODELS = {
  FLASH: 'gemini-1.5-flash', // Higher throughput, lower quality
  PRO: 'gemini-1.5-pro',     // Higher quality, lower throughput
  FALLBACK: 'gemini-1.0-pro' // Fallback model
};

// Initialize the Gemini API client
const apiKey = process.env.GEMINI_API_KEY || '';
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

// Create a cache for API responses
const responseCache = new LRUCache<string, any>({
  max: CACHE_SIZE,
  ttl: CACHE_TTL
});

// Create a throttled request function to respect rate limits
const throttledRequest = pThrottle({
  limit: REQUESTS_PER_MINUTE,
  interval: 60 * 1000, // 1 minute
  concurrency: CONCURRENT_REQUESTS
});

// Function to check if Gemini API is configured
export const isGeminiAvailable = !!apiKey;

// Mock data for testing without API calls
const MOCK_AGENTIC_TOOLS = [
  {
    name: "AutoGPT",
    url: "https://autogpt.net/",
    description: "An autonomous AI agent that can perform tasks with minimal human intervention",
    category: "Automation",
    tags: ["AI Agent", "Autonomous", "Task Automation"],
    pricing: "Open Source",
    features: ["Goal-oriented tasks", "Self-prompting", "Memory management"]
  },
  {
    name: "BabyAGI",
    url: "https://github.com/yoheinakajima/babyagi",
    description: "A simple framework for managing AI agents to perform tasks autonomously",
    category: "Development",
    tags: ["AI Agent", "Task Management", "Open Source"],
    pricing: "Free",
    features: ["Task creation", "Task prioritization", "Execution"]
  },
  {
    name: "AgentGPT",
    url: "https://agentgpt.reworkd.ai/",
    description: "Autonomous AI agents in your browser that can accomplish any goal",
    category: "Productivity",
    tags: ["AI Agent", "Browser-based", "Goal-oriented"],
    pricing: "Freemium",
    features: ["Custom goals", "Web browsing", "Task decomposition"]
  }
];

/**
 * Get a Gemini model with fallback options
 * @param preferredModel The preferred model to use
 * @returns A Gemini model instance
 */
function getModel(preferredModel: string = MODELS.FLASH): GenerativeModel | null {
  if (!genAI) return null;
  
  try {
    return genAI.getGenerativeModel({ model: preferredModel });
  } catch (error) {
    console.warn(`Failed to get model ${preferredModel}, trying fallback model`);
    try {
      return genAI.getGenerativeModel({ model: MODELS.FALLBACK });
    } catch (fallbackError) {
      console.error('Failed to get fallback model:', fallbackError);
      return null;
    }
  }
}

/**
 * Execute a Gemini API request with caching, throttling, and error handling
 * @param cacheKey Unique key for caching
 * @param operation Function that performs the actual API call
 * @param mockData Mock data to use if API is unavailable or in mock mode
 * @returns The result of the operation or mock data
 */
async function executeGeminiRequest<T>(
  cacheKey: string,
  operation: () => Promise<T>,
  mockData: T
): Promise<T> {
  // Check if mock mode is enabled
  if (process.env.USE_MOCK_DATA === 'true' || process.env.SKIP_API_CALLS === 'true') {
    console.log('Using mock data for Gemini request');
    return mockData;
  }
  
  // Check if API is available
  if (!isGeminiAvailable) {
    console.warn('Gemini API not available, using mock data');
    return mockData;
  }
  
  // Check cache first
  const cachedResult = responseCache.get(cacheKey);
  if (cachedResult) {
    console.log(`Cache hit for key: ${cacheKey}`);
    return cachedResult;
  }
  
  // Execute the throttled request
  try {
    const throttled = throttledRequest(async () => {
      try {
        const result = await operation();
        // Cache the successful result
        responseCache.set(cacheKey, result);
        return result;
      } catch (error) {
        // Handle rate limiting errors
        if (error instanceof Error && error.message.includes('Too Many Requests')) {
          console.warn('Rate limit hit, using mock data');
          return mockData;
        }
        throw error;
      }
    });
    
    return await throttled();
  } catch (error) {
    console.error('Error executing Gemini request:', error);
    return mockData;
  }
}

/**
 * Search for agentic tools on a specific website
 * @param sourceUrl The website URL to search
 * @returns Array of tool names and URLs
 */
export async function searchForAgenticTools(sourceUrl: string): Promise<{ name: string; url: string }[]> {
  const cacheKey = `search:${sourceUrl}`;
  
  return executeGeminiRequest(
    cacheKey,
    async () => {
      // Try to use the faster model first
      const model = getModel(MODELS.FLASH);
      if (!model) throw new Error('Failed to initialize Gemini model');
      
      const prompt = `Search ${sourceUrl} for new AI tools launched in the past 7-10 days that are described as 'agentic', 'autonomous agents', or involve 'task automation'. List their names and direct URLs in JSON format like this: [{"name": "Tool Name", "url": "https://tool-url.com"}]`;
      
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      // Extract JSON from the response
      const jsonMatch = text.match(/\[.*\]/s);
      if (!jsonMatch) return [];
      
      try {
        const tools = JSON.parse(jsonMatch[0]);
        return tools;
      } catch (e) {
        console.error('Failed to parse JSON from Gemini response:', e);
        return [];
      }
    },
    // Mock data for this function
    MOCK_AGENTIC_TOOLS.map(tool => ({ name: tool.name, url: tool.url }))
  );
}

/**
 * Verify if a tool is agentic and extract its data
 * @param url The URL of the tool to verify
 * @returns Structured data about the tool if it's agentic, null otherwise
 */
export async function verifyAndExtractToolData(url: string): Promise<AIToolData | null> {
  const cacheKey = `verify:${url}`;
  
  return executeGeminiRequest(
    cacheKey,
    async () => {
      // Use the more capable model for detailed analysis
      const model = getModel(MODELS.PRO);
      if (!model) throw new Error('Failed to initialize Gemini model');
      
      const prompt = `Analyze the content at the URL: ${url}.
      1. Confirm if this tool primarily functions as an 'agentic' AI (can it understand goals, plan steps, execute tasks autonomously across multiple interactions or applications?). Answer Yes/No.
      2. If Yes, extract the following information based *only* on the website content, format it as JSON:
         - name: [Tool Name]
         - description: [Concise description of what the tool does]
         - url: [The provided URL]
         - category: [Suggest the most relevant category from this list: 'Automation', 'Productivity', 'Development', 'Marketing', 'Writing', 'Research', 'Image Generation', 'Video Generation', 'Audio Generation', 'Chatbot', 'Customer Support', 'Data Analysis', 'Other']
         - tags: [Suggest 3-5 relevant keyword tags as a JSON array of strings]
         - pricing: [Briefly mention pricing model if obvious, e.g., 'Free Trial', 'Subscription', 'Freemium', 'Contact Sales', or 'Unknown']
         - features: [List 2-3 key features as a JSON array of strings, if available]
      If No to question 1, or if extraction fails, return null or an empty JSON object.`;
      
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      // Check if the tool is not agentic
      if (text.toLowerCase().includes('no') && !text.toLowerCase().includes('yes')) {
        return null;
      }
      
      // Extract JSON from the response
      const jsonMatch = text.match(/\{.*\}/s);
      if (!jsonMatch) return null;
      
      try {
        const toolData = JSON.parse(jsonMatch[0]);
        
        // Validate required fields
        if (!toolData.name || !toolData.description || !toolData.url || !toolData.category) {
          return null;
        }
        
        return toolData;
      } catch (e) {
        console.error('Failed to parse JSON from Gemini response:', e);
        return null;
      }
    },
    // Find a matching mock tool or return null
    MOCK_AGENTIC_TOOLS.find(tool => tool.url === url) || null
  );
}

// Interface for tool data
export interface AIToolData {
  name: string;
  description: string;
  url: string;
  category: string;
  tags?: string[];
  pricing?: string;
  features?: string[];
}
