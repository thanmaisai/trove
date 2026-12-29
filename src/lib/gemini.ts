import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize the Gemini API client
const apiKey = process.env.GEMINI_API_KEY || '';
const genAI = new GoogleGenerativeAI(apiKey);
const modelName = process.env.GEMINI_MODEL || 'gemini-flash-latest';

// Function to check if Gemini API is configured
export const isGeminiAvailable = !!apiKey;

// Function to search for agentic tools on a specific website
export async function searchForAgenticTools(sourceUrl: string): Promise<{ name: string; url: string }[]> {
  try {
    const model = genAI.getGenerativeModel({ model: modelName });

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
  } catch (error) {
    console.error('Error searching for agentic tools:', error);
    return [];
  }
}

// Function to verify if a tool is agentic and extract its data
export interface AIToolData {
  name: string;
  description: string;
  url: string;
  category: string;
  tags?: string[];
  pricing?: string;
  features?: string[];
}

export async function verifyAndExtractToolData(url: string): Promise<AIToolData | null> {
  try {
    const model = genAI.getGenerativeModel({ model: modelName });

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
  } catch (error) {
    console.error('Error verifying and extracting tool data:', error);
    return null;
  }
}
