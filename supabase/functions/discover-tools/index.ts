// @ts-nocheck
// This file is meant to be run in a Deno environment, not in the Next.js build
import { createClient } from '@supabase/supabase-js';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Define tool discovery sources
const toolDiscoverySources = [
  'producthunt.com/topics/artificial-intelligence',
  'producthunt.com/topics/productivity',
  'producthunt.com/topics/developer-tools',
  'futurepedia.io',
  'toolify.ai',
  'supertools.therundown.ai',
  'theresanaiforthat.com'
];

// Function to extract domain from URL
function extractDomain(url: string): string {
  if (!url) return '';

  try {
    // Ensure URL has protocol
    const urlWithProtocol = url.startsWith('http') ? url : `https://${url}`;
    const urlObj = new URL(urlWithProtocol);
    return urlObj.hostname;
  } catch {
    // If URL parsing fails, try a simple regex approach
    const match = url.match(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?([^:/\n?]+)/i);
    return match ? match[1] : '';
  }
}

// Function to get favicon URL
function getFaviconUrl(domain: string): string {
  if (!domain) return '';
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}

// Initialize the Gemini API client
function initGemini(apiKey: string) {
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI;
}

// Function to search for agentic tools on a specific website
async function searchForAgenticTools(genAI: any, sourceUrl: string): Promise<{ name: string; url: string }[]> {
  try {
    const model = genAI.getGenerativeModel({ model: Deno.env.get('GEMINI_MODEL') || 'gemini-flash-latest' });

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
async function verifyAndExtractToolData(genAI: any, url: string): Promise<any | null> {
  try {
    const model = genAI.getGenerativeModel({ model: Deno.env.get('GEMINI_MODEL') || 'gemini-flash-latest' });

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

// Main function to discover and add new agentic tools
async function discoverAndAddAgenticTools(supabase: any, genAI: any): Promise<{
  sourcesChecked: string[];
  candidatesFound: number;
  duplicatesFiltered: number;
  verifiedAgentic: number;
  addedToDatabase: number;
  errors: string[];
}> {
  // Initialize tracking metrics
  const result: {
    sourcesChecked: string[];
    candidatesFound: number;
    duplicatesFiltered: number;
    verifiedAgentic: number;
    addedToDatabase: number;
    errors: string[];
  } = {
    sourcesChecked: [],
    candidatesFound: 0,
    duplicatesFiltered: 0,
    verifiedAgentic: 0,
    addedToDatabase: 0,
    errors: []
  };

  try {
    // Step 1: Fetch existing tool URLs from Supabase
    const { data: existingTools, error: fetchError } = await supabase
      .from('ai_tools')
      .select('url');

    if (fetchError) {
      throw new Error(`Failed to fetch existing tools: ${fetchError.message}`);
    }

    // Create a Set of existing URLs for efficient lookup
    const existingUrls = new Set(existingTools.map((tool: any) => tool.url.toLowerCase()));

    // Step 2: Iterate through each source and find candidate tools
    let candidateTools: any[] = [];
    for (const source of toolDiscoverySources) {
      result.sourcesChecked.push(source);
      try {
        const toolsFromSource = await searchForAgenticTools(genAI, source);
        candidateTools = [...candidateTools, ...toolsFromSource];
      } catch (error: any) {
        result.errors.push(`Error searching source ${source}: ${error.message}`);
      }
    }

    result.candidatesFound = candidateTools.length;

    // Step 3: Filter out duplicates
    const uniqueCandidates = candidateTools.filter(tool => {
      const normalizedUrl = tool.url.toLowerCase();
      return !existingUrls.has(normalizedUrl);
    });

    result.duplicatesFiltered = candidateTools.length - uniqueCandidates.length;

    // Step 4: Verify each candidate and extract data
    const verifiedTools = [];
    for (const candidate of uniqueCandidates) {
      try {
        const toolData = await verifyAndExtractToolData(genAI, candidate.url);
        if (toolData) {
          verifiedTools.push(toolData);
          result.verifiedAgentic++;
        }
      } catch (error: any) {
        result.errors.push(`Error verifying tool ${candidate.name}: ${error.message}`);
      }
    }

    // Step 5: Add verified tools to the database
    for (const tool of verifiedTools) {
      try {
        // Final check to prevent race conditions
        const { data: existingTool, error: checkError } = await supabase
          .from('ai_tools')
          .select('id')
          .eq('url', tool.url)
          .maybeSingle();

        if (checkError) {
          result.errors.push(`Error checking for existing tool ${tool.name}: ${checkError.message}`);
          continue;
        }

        if (existingTool) {
          // Tool was added since we started the process
          continue;
        }

        // Generate timestamps
        const now = new Date().toISOString();

        // Insert the tool into Supabase
        const { error: insertError } = await supabase
          .from('ai_tools')
          .insert([{
            name: tool.name,
            description: tool.description,
            url: tool.url,
            category: tool.category,
            tags: tool.tags || [],
            pricing: tool.pricing || 'Unknown',
            features: tool.features || [],
            favicon: null, // Will be updated by the frontend's dynamic favicon retrieval
            created_at: now,
            updated_at: now
          }]);

        if (insertError) {
          result.errors.push(`Error inserting tool ${tool.name}: ${insertError.message}`);
          continue;
        }

        // Tool successfully added
        result.addedToDatabase++;

        // Optional: Update favicon immediately
        try {
          const domain = extractDomain(tool.url);
          if (domain) {
            const favicon = getFaviconUrl(domain);

            // Update the tool with the favicon URL
            await supabase
              .from('ai_tools')
              .update({ favicon })
              .eq('url', tool.url);
          }
        } catch (faviconError: any) {
          // Non-critical error, just log it
          result.errors.push(`Error updating favicon for ${tool.name}: ${faviconError.message}`);
        }
      } catch (error: any) {
        result.errors.push(`Error processing tool ${tool.name}: ${error.message}`);
      }
    }

    return result;
  } catch (error: any) {
    result.errors.push(`Critical error in discovery process: ${error.message}`);
    return result;
  }
}

// This is a Supabase Edge Function that will be triggered by a cron schedule
Deno.serve(async (req) => {
  try {
    // Create a Supabase client with the service role key
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY') || '';

    if (!supabaseUrl || !supabaseKey) {
      return new Response(
        JSON.stringify({ error: 'Missing Supabase credentials' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!geminiApiKey) {
      return new Response(
        JSON.stringify({ error: 'Missing Gemini API key' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Initialize Gemini client
    const genAI = initGemini(geminiApiKey);

    // Run the discovery process
    const result = await discoverAndAddAgenticTools(supabase, genAI);

    return new Response(
      JSON.stringify({ success: true, result }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
