const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Load environment variables from .env.local
const envPath = path.resolve(process.cwd(), '.env.local');
console.log(`Looking for environment file at: ${envPath}`);

if (fs.existsSync(envPath)) {
  console.log(`Loading environment variables from ${envPath}`);
  const result = dotenv.config({ path: envPath });

  if (result.error) {
    console.error(`Error loading .env.local file: ${result.error.message}`);
  } else {
    console.log('Environment variables loaded successfully');
  }
} else {
  console.warn(`Environment file not found at ${envPath}`);
}

// Print loaded environment variables (redacted for security)
console.log('Loaded environment variables:');
console.log(`NEXT_PUBLIC_SUPABASE_URL: ${process.env.NEXT_PUBLIC_SUPABASE_URL ? '✓ Set' : '✗ Not set'}`);
console.log(`NEXT_PUBLIC_SUPABASE_ANON_KEY: ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? '✓ Set' : '✗ Not set'}`);
console.log(`SUPABASE_SERVICE_ROLE_KEY: ${process.env.SUPABASE_SERVICE_ROLE_KEY ? '✓ Set' : '✗ Not set'}`);
console.log(`GEMINI_API_KEY: ${process.env.GEMINI_API_KEY ? '✓ Set' : '✗ Not set'}`);

// Define tool discovery sources - prioritized by reliability
const toolDiscoverySources = [
  // Most reliable sources first
  'https://www.futurepedia.io',
  'https://www.producthunt.com',
  'https://www.toolify.ai',

  // Secondary sources
  'https://theresanaiforthat.com',
  'https://supertools.therundown.ai',

  // Additional sources if needed
  'https://www.aiagentlist.com',
  'https://www.aicollection.io'
];

// Function to extract domain from URL
function extractDomain(url) {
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

// Function to normalize URL for comparison
function normalizeUrl(url) {
  if (!url) return '';

  try {
    // Ensure URL has protocol
    let normalizedUrl = url.trim().toLowerCase();
    if (!normalizedUrl.startsWith('http://') && !normalizedUrl.startsWith('https://')) {
      normalizedUrl = 'https://' + normalizedUrl;
    }

    // Create URL object to standardize format
    const urlObj = new URL(normalizedUrl);

    // Remove trailing slashes and common parameters
    let path = urlObj.pathname;
    if (path.endsWith('/')) {
      path = path.slice(0, -1);
    }

    // Reconstruct URL without query parameters and fragments
    return `${urlObj.protocol}//${urlObj.hostname}${path}`;
  } catch {
    // If URL parsing fails, return the original URL
    return url.trim().toLowerCase();
  }
}

// Function to check if a tool is a duplicate
function isDuplicate(tool, existingTools) {
  if (!tool || !tool.url) return true;

  const normalizedUrl = normalizeUrl(tool.url);

  // Check for exact URL match after normalization
  const exactUrlMatch = existingTools.some(existingTool =>
    normalizeUrl(existingTool.url) === normalizedUrl
  );

  if (exactUrlMatch) {
    console.log(`Found exact URL match for ${tool.url}`);
    return true;
  }

  // Check for domain match with similar name
  if (tool.name) {
    const toolDomain = extractDomain(tool.url);
    const similarNameAndDomain = existingTools.some(existingTool => {
      // If domain matches and name is similar
      const existingDomain = extractDomain(existingTool.url);
      if (toolDomain === existingDomain && existingTool.name) {
        // Check for name similarity (case insensitive)
        const toolName = tool.name.toLowerCase().trim();
        const existingName = existingTool.name.toLowerCase().trim();

        // Check if one name contains the other
        return toolName.includes(existingName) || existingName.includes(toolName);
      }
      return false;
    });

    if (similarNameAndDomain) {
      console.log(`Found similar name and domain match for ${tool.name} (${tool.url})`);
      return true;
    }
  }

  return false;
}

// Function to get favicon URL
function getFaviconUrl(domain) {
  if (!domain) return '';
  return `https://logo.clearbit.com/${encodeURIComponent(domain)}`;
}

// Function to check if a URL is accessible and follow redirects
async function isUrlAccessible(url) {
  try {
    // Normalize the URL
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }

    // Handle directory site URLs - they often point to listing pages rather than actual tool URLs

    // Special case for directory sites - they often have URLs that point to listing pages
    if (url.includes('futurepedia.io/') ||
        url.includes('toolify.ai/') ||
        url.includes('theresanaiforthat.com/') ||
        url.includes('aiagentlist.com/') ||
        url.includes('producthunt.com/') ||
        url.includes('supertools.therundown.ai/')) {

      // Extract the tool name from the URL
      let toolName = '';

      // Different extraction patterns for different sites
      if (url.includes('futurepedia.io/')) {
        toolName = url.split('/').pop();
      } else if (url.includes('producthunt.com/posts/')) {
        toolName = url.split('/posts/').pop();
      } else if (url.includes('toolify.ai/tools/')) {
        toolName = url.split('/tools/').pop();
      } else if (url.includes('theresanaiforthat.com/ai/')) {
        toolName = url.split('/ai/').pop();
      } else {
        // Generic extraction for other sites
        const pathParts = new URL(url).pathname.split('/').filter(Boolean);
        toolName = pathParts[pathParts.length - 1];
      }

      // Clean up the tool name
      toolName = toolName.replace(/-/g, '').toLowerCase();

      // For directory URLs, we'll try to construct the actual tool URL
      // This is a heuristic based on common patterns
      if (toolName) {
        // Try some common domains for popular tools
        const possibleUrls = [
          `https://${toolName}.ai`,
          `https://${toolName}.com`,
          `https://${toolName}.io`,
          `https://www.${toolName}.ai`,
          `https://www.${toolName}.com`,
          `https://www.${toolName}.io`,
          `https://github.com/significant-gravitas/${toolName}`,
          `https://${toolName}.dev`,
          `https://app.${toolName}.ai`
        ];

        console.log(`Directory site URL detected. Trying to find actual URL for ${toolName}...`);

        // Try each possible URL
        for (const possibleUrl of possibleUrls) {
          const isAccessible = await checkUrlAccessibility(possibleUrl);
          if (isAccessible) {
            console.log(`Found accessible URL for ${toolName}: ${possibleUrl}`);
            return true;
          }
        }
      }
    }

    // For regular URLs, just check accessibility
    return await checkUrlAccessibility(url);
  } catch (error) {
    console.error(`Error checking URL accessibility for ${url}:`, error);
    return false;
  }
}

// Helper function to check if a URL is accessible
async function checkUrlAccessibility(url) {
  // Use node-fetch to check if the URL is accessible
  const https = require('https');
  const http = require('http');

  // Create a promise that resolves with the status code
  return new Promise((resolve) => {
    const client = url.startsWith('https://') ? https : http;
    const req = client.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    }, (res) => {
      // Check if the status code indicates success or a redirect
      const statusCode = res.statusCode;
      console.log(`URL ${url} returned status code: ${statusCode}`);

      // If it's a redirect, follow it
      if (statusCode >= 300 && statusCode < 400 && res.headers.location) {
        console.log(`Following redirect to: ${res.headers.location}`);

        // Resolve the redirect URL (it might be relative)
        let redirectUrl = res.headers.location;
        if (!redirectUrl.startsWith('http')) {
          const urlObj = new URL(url);
          redirectUrl = `${urlObj.protocol}//${urlObj.host}${redirectUrl}`;
        }

        // Check the redirect URL
        checkUrlAccessibility(redirectUrl).then(resolve);
      } else {
        // Consider 2xx status codes as accessible
        const isAccessible = statusCode >= 200 && statusCode < 300;
        resolve(isAccessible);
      }

      // Consume response data to free up memory
      res.resume();
    });

    req.on('error', (err) => {
      console.log(`Error checking URL ${url}: ${err.message}`);
      resolve(false);
    });

    req.on('timeout', () => {
      console.log(`Timeout checking URL ${url}`);
      req.destroy();
      resolve(false);
    });
  });
}

// Initialize the Gemini API client
function initGemini() {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey) {
    throw new Error('Gemini API key is not set');
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI;
}

// Helper function to sleep for a specified number of milliseconds
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Function to retry an async operation with exponential backoff
async function retryWithBackoff(operation, maxRetries = 5, initialDelay = 1000) {
  let retries = 0;
  let delay = initialDelay;

  while (retries < maxRetries) {
    try {
      return await operation();
    } catch (error) {
      retries++;

      // If it's a rate limit error, extract the retry delay if available
      let retryDelay = delay;
      if (error.message && error.message.includes('Too Many Requests')) {
        // Try to extract the retry delay from the error message
        const retryInfoMatch = error.message.match(/retryDelay":"(\d+)s"/);
        if (retryInfoMatch && retryInfoMatch[1]) {
          retryDelay = parseInt(retryInfoMatch[1]) * 1000 + 2000; // Add 2 second buffer
        } else {
          // If no specific delay is provided, use a longer default for rate limits
          retryDelay = 30000; // 30 seconds
        }
        console.log(`Rate limit hit. Waiting for ${retryDelay/1000} seconds before retrying...`);
      }

      if (retries >= maxRetries) {
        if (error.message && error.message.includes('Too Many Requests')) {
          console.log('Maximum retries reached for rate limit. Returning empty result to continue processing.');
          return null; // Return null instead of throwing to allow the process to continue
        }
        throw error;
      }

      console.log(`Retry ${retries}/${maxRetries} after ${retryDelay/1000} seconds...`);
      await sleep(retryDelay);

      // Exponential backoff with a cap
      delay = Math.min(delay * 2, 60000); // Cap at 1 minute
    }
  }
}

// Function to search for agentic tools on a specific website
async function searchForAgenticTools(genAI, sourceUrl) {
  return retryWithBackoff(async () => {
    try {
      // Try to use gemini-1.5-flash which has higher rate limits
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

      // Customize the prompt based on the source
      let prompt = '';

      if (sourceUrl.includes('futurepedia.io')) {
        prompt = `Visit the website ${sourceUrl} and find AI tools that are described as 'agentic', 'autonomous agents', 'AI agents', or involve 'task automation'.
Focus on the "AI Agents" category if available.

Look for tools that can:
- Perform tasks autonomously
- Execute multi-step workflows
- Act on behalf of users
- Understand and complete goals with minimal human intervention

Return a list of at least 10 tools you find on this website in JSON format like this:
[
  {"name": "Tool Name 1", "url": "https://tool-url1.com"},
  {"name": "Tool Name 2", "url": "https://tool-url2.com"}
]

Make sure to include the direct URL to each tool, not just the listing page. Don't make up tools that don't exist on the website.`;
      } else if (sourceUrl.includes('producthunt.com')) {
        prompt = `Visit the website ${sourceUrl} and search for AI tools that are described as 'agentic', 'autonomous agents', 'AI agents', or involve 'task automation'.
Look in the "AI" or "Artificial Intelligence" categories.

Look for tools that can:
- Perform tasks autonomously
- Execute multi-step workflows
- Act on behalf of users
- Understand and complete goals with minimal human intervention

Return a list of at least 10 tools you find on this website in JSON format like this:
[
  {"name": "Tool Name 1", "url": "https://tool-url1.com"},
  {"name": "Tool Name 2", "url": "https://tool-url2.com"}
]

Make sure to include the direct URL to each tool, not just the Product Hunt listing page. Don't make up tools that don't exist on the website.`;
      } else if (sourceUrl.includes('toolify.ai')) {
        prompt = `Visit the website ${sourceUrl} and find AI tools that are described as 'agentic', 'autonomous agents', 'AI agents', or involve 'task automation'.
Look in the "AI Agents" or "Automation" categories if available.

Look for tools that can:
- Perform tasks autonomously
- Execute multi-step workflows
- Act on behalf of users
- Understand and complete goals with minimal human intervention

Return a list of at least 10 tools you find on this website in JSON format like this:
[
  {"name": "Tool Name 1", "url": "https://tool-url1.com"},
  {"name": "Tool Name 2", "url": "https://tool-url2.com"}
]

Make sure to include the direct URL to each tool, not just the listing page. Don't make up tools that don't exist on the website.`;
      } else {
        // Generic prompt for other sources
        prompt = `Visit the website ${sourceUrl} and find AI tools that are described as 'agentic', 'autonomous agents', 'AI agents', or involve 'task automation'.

Look for tools that can:
- Perform tasks autonomously
- Execute multi-step workflows
- Act on behalf of users
- Understand and complete goals with minimal human intervention

Return a list of at least 10 tools you find on this website in JSON format like this:
[
  {"name": "Tool Name 1", "url": "https://tool-url1.com"},
  {"name": "Tool Name 2", "url": "https://tool-url2.com"}
]

Make sure to include the direct URL to each tool, not just the listing page. Don't make up tools that don't exist on the website.`;
      }

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      // Extract JSON from the response
      const jsonMatch = text.match(/\[.*\]/s);
      if (!jsonMatch) {
        console.log('No JSON array found in response. Trying to extract tools manually...');

        // Try to extract tool information using various regex patterns
        console.log('Attempting to extract tools using multiple regex patterns...');

        // Try to find name-url pairs in various formats
        const tools = [];

        // Pattern 1: Look for name/url pairs in standard format
        const nameMatches = text.match(/name: ?"?([^",\n]+)"?/gi);
        const urlMatches = text.match(/url: ?"?(https?:\/\/[^",\n]+)"?/gi);

        if (nameMatches && urlMatches && nameMatches.length === urlMatches.length) {
          console.log(`Found ${nameMatches.length} tools using standard regex extraction`);

          for (let i = 0; i < nameMatches.length; i++) {
            const name = nameMatches[i].replace(/name: ?"?/i, '').replace(/"$/, '').trim();
            const url = urlMatches[i].replace(/url: ?"?/i, '').replace(/"$/, '').trim();
            tools.push({ name, url });
          }
        }

        // Pattern 2: Look for numbered lists with URLs
        const numberedItems = text.match(/\d+\.\s+([^:\n]+)(?::|-)?\s+(https?:\/\/[^\s\n]+)/g);
        if (numberedItems) {
          console.log(`Found ${numberedItems.length} tools using numbered list extraction`);

          numberedItems.forEach(item => {
            const match = item.match(/\d+\.\s+([^:\n]+)(?::|-)?\s+(https?:\/\/[^\s\n]+)/);
            if (match) {
              tools.push({
                name: match[1].trim(),
                url: match[2].trim()
              });
            }
          });
        }

        // Pattern 3: Look for markdown links [name](url)
        const markdownLinks = text.match(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g);
        if (markdownLinks) {
          console.log(`Found ${markdownLinks.length} tools using markdown link extraction`);

          markdownLinks.forEach(link => {
            const match = link.match(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/);
            if (match) {
              tools.push({
                name: match[1].trim(),
                url: match[2].trim()
              });
            }
          });
        }

        // Pattern 4: Look for "Tool Name - URL" format
        const dashSeparated = text.match(/([^-\n]+)\s+-\s+(https?:\/\/[^\s\n]+)/g);
        if (dashSeparated) {
          console.log(`Found ${dashSeparated.length} tools using dash-separated extraction`);

          dashSeparated.forEach(item => {
            const match = item.match(/([^-\n]+)\s+-\s+(https?:\/\/[^\s\n]+)/);
            if (match) {
              tools.push({
                name: match[1].trim(),
                url: match[2].trim()
              });
            }
          });
        }

        // Remove duplicates based on URL
        const uniqueTools = [];
        const seenUrls = new Set();

        tools.forEach(tool => {
          if (!seenUrls.has(tool.url.toLowerCase())) {
            seenUrls.add(tool.url.toLowerCase());
            uniqueTools.push(tool);
          }
        });

        if (uniqueTools.length > 0) {
          console.log(`Found ${uniqueTools.length} unique tools after deduplication`);
          return uniqueTools;
        }

        // If we still couldn't find any tools, check if we should use mock data for testing
        if (process.env.USE_MOCK_DATA === 'true') {
          console.log('Using mock data for testing purposes');
          return [
            {
              name: "AutoGPT",
              url: "https://autogpt.net/"
            },
            {
              name: "BabyAGI",
              url: "https://github.com/yoheinakajima/babyagi"
            },
            {
              name: "AgentGPT",
              url: "https://agentgpt.reworkd.ai/"
            },
            {
              name: "Aider",
              url: "https://aider.chat/"
            },
            {
              name: "Devin",
              url: "https://www.cognition.ai/"
            }
          ];
        }

        return [];
      }

      try {
        const tools = JSON.parse(jsonMatch[0]);
        return tools;
      } catch (e) {
        console.error('Failed to parse JSON from Gemini response:', e);

        // Try to clean up the JSON string and parse again
        try {
          const cleanedJson = jsonMatch[0]
            .replace(/\/\/.*$/gm, '') // Remove comments
            .replace(/,\s*}/g, '}')   // Remove trailing commas
            .replace(/,\s*\]/g, ']')  // Remove trailing commas in arrays
            .replace(/(['"])?([a-zA-Z0-9_]+)(['"])?\s*:/g, '"$2":'); // Ensure property names are quoted

          console.log('Attempting to parse cleaned JSON...');
          const tools = JSON.parse(cleanedJson);
          return tools;
        } catch (cleanError) {
          console.error('Failed to parse cleaned JSON:', cleanError);
          return [];
        }
      }
    } catch (error) {
      console.error('Error searching for agentic tools:', error);
      throw error; // Rethrow for retry mechanism
    }
  });
}

// Function to verify if a tool is agentic and extract its data
async function verifyAndExtractToolData(genAI, url) {
  // First, check if the URL is accessible
  console.log(`Checking if URL is accessible: ${url}`);
  const isAccessible = await isUrlAccessible(url);
  if (!isAccessible) {
    console.log(`URL is not accessible: ${url}`);
    return null;
  }
  console.log(`URL is accessible: ${url}`);

  return retryWithBackoff(async () => {
    try {
      // Try to use gemini-1.5-flash which has higher rate limits
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

      const prompt = `Visit and analyze the website at URL: ${url}.

TASK: Determine if this tool is an 'agentic AI' and extract structured information.

DEFINITION OF AGENTIC AI:
An agentic AI tool must have MOST of these characteristics:
- Can understand and pursue goals autonomously
- Can plan and execute multi-step tasks with minimal human intervention
- Can make decisions based on context and adapt to new information
- Can interact with other systems or applications to complete tasks
- Acts as an autonomous assistant that performs actions on behalf of users

STRICT REQUIREMENTS:
1. The tool MUST be AI-powered, not just a regular software tool
2. The tool MUST be agentic (autonomous) as defined above
3. The tool MUST be currently available (not just a concept or coming soon)
4. The tool MUST have a clear purpose and functionality

INSTRUCTIONS:
1. First, carefully examine the website to determine if this is an agentic AI tool.
2. If it IS an agentic AI tool, respond with "YES" followed by a JSON object with the extracted information.
3. If it is NOT an agentic AI tool, respond with "NO" and briefly explain why.

JSON FORMAT (if agentic):
{
  "name": "The official name of the tool",
  "description": "A clear, concise description of what the tool does (1-2 sentences)",
  "url": "${url}",
  "category": "Choose ONE from: Automation, Productivity, Development, Marketing, Writing, Research, Image Generation, Video Generation, Audio Generation, Chatbot, Customer Support, Data Analysis, Other",
  "tags": ["tag1", "tag2", "tag3"],
  "pricing": "Free, Freemium, Subscription, One-time purchase, Contact Sales, or Unknown",
  "features": ["feature1", "feature2", "feature3"],
  "is_ai_powered": true,
  "is_agentic": true
}

IMPORTANT: Base your analysis ONLY on the actual website content. Do not make assumptions or add information not present on the site.
If you're unsure if it's an agentic AI tool, respond with "NO".`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      // Check if the tool is agentic (look for YES at the beginning of the response)
      const isAgentic = /^\s*YES\b/i.test(text);

      if (!isAgentic) {
        console.log('Tool is not agentic based on analysis');
        return null;
      }

      console.log('Tool IS agentic! Extracting data...');

      // Extract JSON from the response
      const jsonMatch = text.match(/\{.*\}/s);
      if (!jsonMatch) {
        console.log('No JSON object found in response. Trying to extract tool data manually...');

        // Try to extract tool information using regex patterns
        const nameMatch = text.match(/name:?\s*["']?([^"'\n,]+)["']?/i);
        const descriptionMatch = text.match(/description:?\s*["']?([^"'\n][^"']+)["']?/i);
        const urlMatch = text.match(/url:?\s*["']?(https?:\/\/[^"'\n,]+)["']?/i);
        const categoryMatch = text.match(/category:?\s*["']?([^"'\n,]+)["']?/i);

        if (nameMatch && descriptionMatch && urlMatch && categoryMatch) {
          console.log('Successfully extracted tool data using regex');

          const toolData = {
            name: nameMatch[1].trim(),
            description: descriptionMatch[1].trim(),
            url: urlMatch[1].trim(),
            category: categoryMatch[1].trim(),
            tags: [],
            pricing: 'Unknown',
            features: [],
            is_ai_powered: true,
            is_agentic: true
          };

          // Try to extract tags
          const tagsMatch = text.match(/tags:?\s*\[(.*?)\]/s);
          if (tagsMatch) {
            toolData.tags = tagsMatch[1]
              .split(',')
              .map(tag => tag.trim().replace(/^["']|["']$/g, ''))
              .filter(tag => tag);
          }

          // Try to extract pricing
          const pricingMatch = text.match(/pricing:?\s*["']?([^"'\n,]+)["']?/i);
          if (pricingMatch) {
            toolData.pricing = pricingMatch[1].trim();
          }

          // Try to extract features
          const featuresMatch = text.match(/features:?\s*\[(.*?)\]/s);
          if (featuresMatch) {
            toolData.features = featuresMatch[1]
              .split(',')
              .map(feature => feature.trim().replace(/^["']|["']$/g, ''))
              .filter(feature => feature);
          }

          // Validate the extracted data
          if (!validateToolData(toolData)) {
            console.log('Tool data validation failed');
            return null;
          }

          return toolData;
        }

        return null;
      }

      try {
        const toolData = JSON.parse(jsonMatch[0]);

        // Validate the tool data
        if (!validateToolData(toolData)) {
          console.log('Tool data validation failed');
          return null;
        }

        return toolData;
      } catch (e) {
        console.error('Failed to parse JSON from Gemini response:', e);

        // Try to clean up the JSON string and parse again
        try {
          const cleanedJson = jsonMatch[0]
            .replace(/\/\/.*$/gm, '') // Remove comments
            .replace(/,\s*}/g, '}')   // Remove trailing commas
            .replace(/(['"])?([a-zA-Z0-9_]+)(['"])?\s*:/g, '"$2":'); // Ensure property names are quoted

          console.log('Attempting to parse cleaned JSON...');
          const toolData = JSON.parse(cleanedJson);

          // Validate the tool data
          if (!validateToolData(toolData)) {
            console.log('Tool data validation failed');
            return null;
          }

          return toolData;
        } catch (cleanError) {
          console.error('Failed to parse cleaned JSON:', cleanError);
          return null;
        }
      }
    } catch (error) {
      console.error('Error verifying and extracting tool data:', error);
      throw error; // Rethrow for retry mechanism
    }
  });
}

// Function to validate tool data
function validateToolData(toolData) {
  // Check required fields
  if (!toolData.name || !toolData.description || !toolData.url || !toolData.category) {
    console.log('Missing required fields in tool data');
    return false;
  }

  // Validate name (not too short, not generic)
  if (toolData.name.length < 2 || /^(tool|ai|agent|assistant|bot)$/i.test(toolData.name.trim())) {
    console.log(`Invalid tool name: ${toolData.name}`);
    return false;
  }

  // Validate description (not too short, contains meaningful content)
  if (toolData.description.length < 10 || toolData.description.length > 500) {
    console.log(`Invalid description length: ${toolData.description.length} chars`);
    return false;
  }

  // Validate URL format
  try {
    new URL(toolData.url);
  } catch (e) {
    console.log(`Invalid URL format: ${toolData.url}`);
    return false;
  }

  // Validate category
  const validCategories = [
    'Automation', 'Productivity', 'Development', 'Marketing',
    'Writing', 'Research', 'Image Generation', 'Video Generation',
    'Audio Generation', 'Chatbot', 'Customer Support', 'Data Analysis', 'Other'
  ];
  if (!validCategories.includes(toolData.category)) {
    console.log(`Invalid category: ${toolData.category}`);
    return false;
  }

  // Ensure AI-powered and agentic flags are set
  if (toolData.is_ai_powered !== true || toolData.is_agentic !== true) {
    console.log('Tool is not marked as AI-powered or agentic');
    return false;
  }

  // Check for inappropriate content in any text field
  const allText = [
    toolData.name,
    toolData.description,
    ...(toolData.tags || []),
    ...(toolData.features || [])
  ].join(' ').toLowerCase();

  const inappropriateTerms = [
    'porn', 'xxx', 'sex', 'adult', 'gambling', 'casino', 'bet',
    'drug', 'illegal', 'hack', 'crack', 'pirate', 'torrent'
  ];

  if (inappropriateTerms.some(term => allText.includes(term))) {
    console.log('Tool contains inappropriate content');
    return false;
  }

  return true;
}

// Main function to discover and add new agentic tools
async function discoverAndAddAgenticTools(options = {}) {
  // Default options
  const config = {
    maxSourcesToProcess: process.env.MAX_SOURCES || 3, // Process only the first 3 sources by default
    delayBetweenSources: 30000, // 30 seconds
    delayBetweenVerifications: 45000, // 45 seconds
    ...options
  };

  console.log(`Configuration: Process up to ${config.maxSourcesToProcess} sources`);
  console.log(`Delay between sources: ${config.delayBetweenSources/1000} seconds`);
  console.log(`Delay between verifications: ${config.delayBetweenVerifications/1000} seconds`);
  // Initialize tracking metrics
  const result = {
    sourcesChecked: [],
    candidatesFound: 0,
    duplicatesFiltered: 0,
    verifiedAgentic: 0,
    addedToDatabase: 0,
    errors: []
  };

  try {
    // Initialize Supabase client - use hardcoded values if environment variables fail
    let supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    let supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    // Fallback to hardcoded values if environment variables are not set
    if (!supabaseUrl) {
      console.warn('NEXT_PUBLIC_SUPABASE_URL not found in environment variables, using hardcoded value');
      supabaseUrl = 'https://lhldtbywlnzxksfxnjeu.supabase.co';
    }

    if (!supabaseKey) {
      console.warn('Supabase key not found in environment variables, using hardcoded value');
      // Try service role key first, then anon key
      supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxobGR0Ynl3bG56eGtzZnhuamV1Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NTc2ODM0MCwiZXhwIjoyMDYxMzQ0MzQwfQ.7g4omddDRGDrwLV4uZ6zNLaGbrU7VPePgX_0aNOhtSM';
    }

    console.log(`Initializing Supabase client with URL: ${supabaseUrl}`);
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });

    // Initialize Gemini client
    console.log('Initializing Gemini client');
    const genAI = initGemini();

    // Step 1: Fetch only necessary fields from existing tools for duplicate detection
    // This is more efficient than fetching all fields
    console.log('Fetching existing tools from Supabase (optimized query)...');
    const { data: existingTools, error: fetchError } = await supabase
      .from('ai_tools')
      .select('id, name, url');

    if (fetchError) {
      throw new Error(`Failed to fetch existing tools: ${fetchError.message}`);
    }

    console.log(`Found ${existingTools.length} existing tools in the database`);

    // Step 2: Iterate through each source and find candidate tools
    let candidateTools = [];

    // Limit the number of sources to process
    const sourcesToProcess = toolDiscoverySources.slice(0, config.maxSourcesToProcess);
    console.log(`Processing ${sourcesToProcess.length} out of ${toolDiscoverySources.length} sources`);

    // Shuffle the sources to get more variety
    const shuffledSources = [...sourcesToProcess].sort(() => Math.random() - 0.5);

    for (const source of shuffledSources) {
      result.sourcesChecked.push(source);
      try {
        console.log(`Searching source: ${source}`);
        const toolsFromSource = await searchForAgenticTools(genAI, source);
        console.log(`Found ${toolsFromSource ? toolsFromSource.length : 0} potential tools from ${source}`);

        if (toolsFromSource && Array.isArray(toolsFromSource)) {
          candidateTools = [...candidateTools, ...toolsFromSource];
        }

        // Add a delay between sources to avoid rate limits
        console.log(`Waiting ${config.delayBetweenSources/1000} seconds before processing the next source...`);
        await sleep(config.delayBetweenSources);
      } catch (error) {
        result.errors.push(`Error searching source ${source}: ${error.message}`);
        // Still add a delay even after an error
        await sleep(5000);
      }
    }

    result.candidatesFound = candidateTools.length;
    console.log(`Total candidate tools found: ${result.candidatesFound}`);

    // Step 3: Filter out duplicates using enhanced duplicate detection
    const uniqueCandidates = candidateTools.filter(tool => {
      return !isDuplicate(tool, existingTools);
    });

    result.duplicatesFiltered = candidateTools.length - uniqueCandidates.length;
    console.log(`Filtered out ${result.duplicatesFiltered} duplicate tools`);
    console.log(`Unique candidates to verify: ${uniqueCandidates.length}`);

    // Step 4: Verify each candidate and extract data
    const verifiedTools = [];
    for (const candidate of uniqueCandidates) {
      try {
        console.log(`Verifying tool: ${candidate.name} (${candidate.url})`);
        const toolData = await verifyAndExtractToolData(genAI, candidate.url);
        if (toolData) {
          verifiedTools.push(toolData);
          result.verifiedAgentic++;
          console.log(`✓ Verified as agentic: ${candidate.name}`);
        } else {
          console.log(`✗ Not agentic: ${candidate.name}`);
        }

        // Add a delay between verifying tools to avoid rate limits
        console.log(`Waiting ${config.delayBetweenVerifications/1000} seconds before verifying the next tool...`);
        await sleep(config.delayBetweenVerifications);
      } catch (error) {
        result.errors.push(`Error verifying tool ${candidate.name}: ${error.message}`);
        // Still add a delay even after an error
        await sleep(5000);
      }
    }

    console.log(`Verified agentic tools: ${result.verifiedAgentic}`);

    // Step 5: Add verified tools to the database
    for (const tool of verifiedTools) {
      try {
        // Final check to prevent race conditions
        console.log(`Final check for tool: ${tool.name} (${tool.url})`);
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
          console.log(`Tool was added since we started: ${tool.name}`);
          continue;
        }

        // Generate timestamps
        const now = new Date().toISOString();

        console.log(`Inserting tool into database: ${tool.name}`);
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
        console.log(`✓ Successfully added tool: ${tool.name}`);

        // Optional: Update favicon immediately
        try {
          // Try to get the actual tool domain rather than the directory site
          let domain = extractDomain(tool.url);

          // If the URL is from a directory site like futurepedia.io, try to extract the actual tool URL
          if (domain.includes('futurepedia.io') || domain.includes('toolify.ai') ||
              domain.includes('theresanaiforthat.com') || domain.includes('aiagentlist.com')) {

            // Try to find the actual tool URL in the description or elsewhere
            const actualUrlMatch = tool.description && tool.description.match(/https?:\/\/[^\s)"]+/);
            if (actualUrlMatch) {
              const actualUrl = actualUrlMatch[0];
              domain = extractDomain(actualUrl);
              console.log(`Found actual tool domain in description: ${domain}`);
            }
          }

          // If domain is GitHub, try to extract the repository owner as a better favicon
          if (domain === 'github.com' && tool.url.includes('github.com/')) {
            const repoMatch = tool.url.match(/github\.com\/([^\/]+)/);
            if (repoMatch && repoMatch[1]) {
              const repoOwner = repoMatch[1];
              if (!repoOwner.includes('.') && !repoOwner.includes('?')) {
                domain = `${repoOwner}.github.io`;
                console.log(`Using GitHub Pages domain for favicon: ${domain}`);
              }
            }
          }

          if (domain) {
            const favicon = getFaviconUrl(domain);

            console.log(`Updating favicon for ${tool.name}: ${favicon}`);
            // Update the tool with the favicon URL
            await supabase
              .from('ai_tools')
              .update({ favicon })
              .eq('url', tool.url);
          }
        } catch (faviconError) {
          // Non-critical error, just log it
          result.errors.push(`Error updating favicon for ${tool.name}: ${faviconError.message}`);
        }
      } catch (error) {
        result.errors.push(`Error processing tool ${tool.name}: ${error.message}`);
      }
    }

    return result;
  } catch (error) {
    result.errors.push(`Critical error in discovery process: ${error.message}`);
    return result;
  }
}

// Run the discovery process
async function main() {
  console.log('Starting agentic tool discovery process...');

  try {
    const result = await discoverAndAddAgenticTools();

    console.log('\n=== Tool Discovery Summary ===');
    console.log(`Sources checked: ${result.sourcesChecked.length}`);
    console.log(`Candidate tools found: ${result.candidatesFound}`);
    console.log(`Duplicates filtered out: ${result.duplicatesFiltered}`);
    console.log(`Tools verified as agentic: ${result.verifiedAgentic}`);
    console.log(`Tools added to database: ${result.addedToDatabase}`);

    if (result.errors.length > 0) {
      console.log('\n=== Errors ===');
      result.errors.forEach((error, index) => {
        console.log(`${index + 1}. ${error}`);
      });
    }

    console.log('\nDiscovery process completed successfully!');
  } catch (error) {
    console.error('Discovery process failed:', error);
    process.exit(1);
  }
}

main();
