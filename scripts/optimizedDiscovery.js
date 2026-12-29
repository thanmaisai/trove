/**
 * Optimized Standalone Discovery Script
 *
 * This script discovers new agentic AI tools and adds them to the Supabase database.
 * It includes advanced error handling, rate limiting, caching, and performance optimizations.
 */

// Load environment variables
require('dotenv').config({ path: '.env.local' });
const path = require('path');
const fs = require('fs');

// Check if required packages are installed
try {
  require('@supabase/supabase-js');
  require('@google/generative-ai');
  require('p-limit');
  require('p-retry');
  require('lru-cache');
  require('uuid');
} catch (error) {
  console.error('Missing required dependencies. Please run:');
  console.error('npm install @supabase/supabase-js @google/generative-ai p-limit p-retry lru-cache uuid');
  process.exit(1);
}

// Import required modules
const { createClient } = require('@supabase/supabase-js');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const pLimit = require('p-limit');
const pRetry = require('p-retry');
const { LRUCache } = require('lru-cache');
const { v4: uuidv4 } = require('uuid');

// Configuration
const CONFIG = {
  // API rate limits
  MAX_CONCURRENT_SEARCHES: 2,
  MAX_CONCURRENT_VERIFICATIONS: 3,
  REQUESTS_PER_MINUTE: 10,

  // Retry configuration
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000, // 1 second

  // Cache configuration
  CACHE_SIZE: 100,
  CACHE_TTL: 5 * 60 * 1000, // 5 minutes

  // Batch processing
  BATCH_SIZE: 5,

  // Models
  MODELS: {
    FLASH: process.env.GEMINI_MODEL || 'gemini-flash-latest',
    PRO: process.env.GEMINI_MODEL || 'gemini-flash-latest',
    FALLBACK: process.env.GEMINI_MODEL || 'gemini-flash-latest'
  },

  // Duplicate detection
  DUPLICATE_DETECTION: {
    // Similarity thresholds (0-1, where 1 is exact match)
    NAME_SIMILARITY_THRESHOLD: 0.8,
    DESCRIPTION_SIMILARITY_THRESHOLD: 0.7,

    // URL comparison options
    NORMALIZE_URLS: true,
    COMPARE_DOMAINS: true,

    // Strict mode (enables all checks)
    STRICT_MODE: true,

    // Logging
    DETAILED_LOGGING: true
  }
};

// Tool discovery sources - prioritized by reliability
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

// Initialize cache
const responseCache = new LRUCache({
  max: CONFIG.CACHE_SIZE,
  ttl: CONFIG.CACHE_TTL
});

// Load environment variables
console.log('Loading environment variables...');
const envPath = path.resolve(process.cwd(), '.env.local');

if (fs.existsSync(envPath)) {
  console.log(`Found environment file at: ${envPath}`);
} else {
  console.warn(`Environment file not found at: ${envPath}`);
}

// Print loaded environment variables (redacted for security)
console.log('Checking environment variables:');
console.log(`NEXT_PUBLIC_SUPABASE_URL: ${process.env.NEXT_PUBLIC_SUPABASE_URL ? '✓ Set' : '✗ Not set'}`);
console.log(`NEXT_PUBLIC_SUPABASE_ANON_KEY: ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? '✓ Set' : '✗ Not set'}`);
console.log(`SUPABASE_SERVICE_ROLE_KEY: ${process.env.SUPABASE_SERVICE_ROLE_KEY ? '✓ Set' : '✗ Not set'}`);
console.log(`GEMINI_API_KEY: ${process.env.GEMINI_API_KEY ? '✓ Set' : '✗ Not set'}`);

// Initialize Supabase client
function initSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Supabase credentials are not properly set');
  }

  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}

// Initialize Gemini client
function initGemini() {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey) {
    throw new Error('Gemini API key is not set');
  }

  return new GoogleGenerativeAI(apiKey);
}

// Helper function to sleep for a specified number of milliseconds
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Function to shuffle an array
function shuffle(array) {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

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

// Function to get favicon URL
function getFaviconUrl(domain) {
  if (!domain) return '';
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}

// Function to normalize URL for comparison
function normalizeUrl(url) {
  if (!url) return '';

  try {
    // Ensure URL has protocol
    let normalizedUrl = url.toLowerCase().trim();

    // Remove trailing slashes
    normalizedUrl = normalizedUrl.replace(/\/+$/, '');

    // Add protocol if missing
    if (!normalizedUrl.startsWith('http')) {
      normalizedUrl = `https://${normalizedUrl}`;
    }

    // Parse URL to standardize format
    const urlObj = new URL(normalizedUrl);

    // Remove 'www.' prefix from hostname
    let hostname = urlObj.hostname.replace(/^www\./, '');

    // Reconstruct URL with normalized hostname
    normalizedUrl = `${urlObj.protocol}//${hostname}${urlObj.pathname}`;

    // Remove common tracking parameters
    const url = new URL(normalizedUrl);
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref', 'source', 'fbclid', 'gclid'].forEach(param => {
      url.searchParams.delete(param);
    });

    // Return normalized URL
    return url.toString();
  } catch (error) {
    // If URL parsing fails, return original URL
    console.warn(`Failed to normalize URL: ${url}`, error.message);
    return url.toLowerCase().trim();
  }
}

// Function to calculate Levenshtein distance between two strings
function levenshteinDistance(str1, str2) {
  const m = str1.length;
  const n = str2.length;

  // Create a matrix of size (m+1) x (n+1)
  const dp = Array(m + 1).fill().map(() => Array(n + 1).fill(0));

  // Initialize the matrix
  for (let i = 0; i <= m; i++) {
    dp[i][0] = i;
  }

  for (let j = 0; j <= n; j++) {
    dp[0][j] = j;
  }

  // Fill the matrix
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(
          dp[i - 1][j],     // deletion
          dp[i][j - 1],     // insertion
          dp[i - 1][j - 1]  // substitution
        );
      }
    }
  }

  return dp[m][n];
}

// Function to calculate similarity between two strings (0-1, where 1 is exact match)
function calculateStringSimilarity(str1, str2) {
  if (!str1 && !str2) return 1; // Both empty strings are identical
  if (!str1 || !str2) return 0; // One empty string means no similarity

  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();

  if (s1 === s2) return 1; // Exact match

  const maxLength = Math.max(s1.length, s2.length);
  if (maxLength === 0) return 1; // Both empty strings

  const distance = levenshteinDistance(s1, s2);
  return 1 - (distance / maxLength);
}

// Function to check if two tools are likely duplicates
function areLikelyDuplicates(tool1, tool2, config = CONFIG.DUPLICATE_DETECTION) {
  // Track reasons for duplicate detection
  const reasons = [];

  // 1. URL comparison (exact match after normalization)
  if (config.NORMALIZE_URLS) {
    const normalizedUrl1 = normalizeUrl(tool1.url);
    const normalizedUrl2 = normalizeUrl(tool2.url);

    if (normalizedUrl1 === normalizedUrl2) {
      reasons.push('Exact URL match after normalization');
      return { isDuplicate: true, reasons };
    }
  }

  // 2. Domain comparison
  if (config.COMPARE_DOMAINS) {
    const domain1 = extractDomain(tool1.url);
    const domain2 = extractDomain(tool2.url);

    if (domain1 && domain2 && domain1 === domain2) {
      // Same domain - check if paths are similar or one is root
      const url1 = new URL(tool1.url.startsWith('http') ? tool1.url : `https://${tool1.url}`);
      const url2 = new URL(tool2.url.startsWith('http') ? tool2.url : `https://${tool2.url}`);

      const path1 = url1.pathname.replace(/\/$/, '');
      const path2 = url2.pathname.replace(/\/$/, '');

      if (path1 === path2) {
        reasons.push('Same domain with identical paths');
        return { isDuplicate: true, reasons };
      }

      if (path1 === '' || path2 === '') {
        reasons.push('Same domain with one URL being the root domain');
        return { isDuplicate: true, reasons };
      }
    }
  }

  // 3. Name similarity check
  if (tool1.name && tool2.name) {
    const nameSimilarity = calculateStringSimilarity(tool1.name, tool2.name);
    if (nameSimilarity >= config.NAME_SIMILARITY_THRESHOLD) {
      reasons.push(`High name similarity: ${(nameSimilarity * 100).toFixed(1)}%`);

      // If in strict mode, this is enough to consider it a duplicate
      if (config.STRICT_MODE) {
        return { isDuplicate: true, reasons };
      }
    }
  }

  // 4. Description similarity check (if available and in strict mode)
  if (config.STRICT_MODE && tool1.description && tool2.description) {
    const descSimilarity = calculateStringSimilarity(tool1.description, tool2.description);
    if (descSimilarity >= config.DESCRIPTION_SIMILARITY_THRESHOLD) {
      reasons.push(`High description similarity: ${(descSimilarity * 100).toFixed(1)}%`);
      return { isDuplicate: true, reasons };
    }
  }

  // If we have multiple weak signals, consider it a duplicate in strict mode
  if (config.STRICT_MODE && reasons.length >= 1) {
    return { isDuplicate: true, reasons };
  }

  return { isDuplicate: false, reasons };
}

// Function to search for agentic tools on a specific website
async function searchForAgenticTools(genAI, sourceUrl) {
  // Check if mock mode is enabled
  if (process.env.USE_MOCK_DATA === 'true') {
    console.log(`Using mock data for source: ${sourceUrl}`);
    return MOCK_AGENTIC_TOOLS.map(tool => ({ name: tool.name, url: tool.url }));
  }

  // Check cache first
  const cacheKey = `search:${sourceUrl}`;
  const cachedResult = responseCache.get(cacheKey);
  if (cachedResult) {
    console.log(`Cache hit for source: ${sourceUrl}`);
    return cachedResult;
  }

  return pRetry(async () => {
    try {
      // Try to use the faster model first
      let model;
      try {
        model = genAI.getGenerativeModel({ model: CONFIG.MODELS.FLASH });
      } catch (modelError) {
        console.warn(`Failed to get model ${CONFIG.MODELS.FLASH}, trying fallback model`);
        model = genAI.getGenerativeModel({ model: CONFIG.MODELS.FALLBACK });
      }

      const prompt = `Search ${sourceUrl} for new AI tools launched in the past 7-10 days that are described as 'agentic', 'autonomous agents', or involve 'task automation'. List their names and direct URLs in JSON format like this: [{"name": "Tool Name", "url": "https://tool-url.com"}]`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      // Extract JSON from the response
      const jsonMatch = text.match(/\[.*\]/s);
      if (!jsonMatch) return [];

      try {
        const tools = JSON.parse(jsonMatch[0]);
        // Cache the successful result
        responseCache.set(cacheKey, tools);
        return tools;
      } catch (e) {
        console.error('Failed to parse JSON from Gemini response:', e);
        return [];
      }
    } catch (error) {
      // Handle rate limiting errors
      if (error.message && error.message.includes('Too Many Requests')) {
        console.warn(`Rate limit hit for source: ${sourceUrl}`);
        // Extract retry delay if available
        const retryInfoMatch = error.message.match(/retryDelay":"(\d+)s"/);
        if (retryInfoMatch && retryInfoMatch[1]) {
          const retryDelay = parseInt(retryInfoMatch[1]) * 1000 + 2000; // Add 2 second buffer
          console.log(`Waiting for ${retryDelay/1000} seconds before retrying...`);
          await sleep(retryDelay);
        }
      }
      throw error; // Rethrow for retry mechanism
    }
  }, {
    retries: CONFIG.MAX_RETRIES,
    minTimeout: CONFIG.RETRY_DELAY,
    onFailedAttempt: error => {
      console.warn(`Search attempt failed (${error.attemptNumber}/${CONFIG.MAX_RETRIES + 1}): ${error.message}`);
    }
  });
}

// Function to verify if a tool is agentic and extract its data
async function verifyAndExtractToolData(genAI, url) {
  // Check if mock mode is enabled
  if (process.env.USE_MOCK_DATA === 'true') {
    console.log(`Using mock data for verification: ${url}`);
    return MOCK_AGENTIC_TOOLS.find(tool => tool.url === url) || null;
  }

  // Check cache first
  const cacheKey = `verify:${url}`;
  const cachedResult = responseCache.get(cacheKey);
  if (cachedResult) {
    console.log(`Cache hit for verification: ${url}`);
    return cachedResult;
  }

  return pRetry(async () => {
    try {
      // Try to use the more capable model for detailed analysis
      let model;
      try {
        model = genAI.getGenerativeModel({ model: CONFIG.MODELS.PRO });
      } catch (modelError) {
        console.warn(`Failed to get model ${CONFIG.MODELS.PRO}, trying fallback model`);
        model = genAI.getGenerativeModel({ model: CONFIG.MODELS.FALLBACK });
      }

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

        // Cache the successful result
        responseCache.set(cacheKey, toolData);
        return toolData;
      } catch (e) {
        console.error('Failed to parse JSON from Gemini response:', e);
        return null;
      }
    } catch (error) {
      // Handle rate limiting errors
      if (error.message && error.message.includes('Too Many Requests')) {
        console.warn(`Rate limit hit for verification: ${url}`);
        // Extract retry delay if available
        const retryInfoMatch = error.message.match(/retryDelay":"(\d+)s"/);
        if (retryInfoMatch && retryInfoMatch[1]) {
          const retryDelay = parseInt(retryInfoMatch[1]) * 1000 + 2000; // Add 2 second buffer
          console.log(`Waiting for ${retryDelay/1000} seconds before retrying...`);
          await sleep(retryDelay);
        }
      }
      throw error; // Rethrow for retry mechanism
    }
  }, {
    retries: CONFIG.MAX_RETRIES,
    minTimeout: CONFIG.RETRY_DELAY,
    onFailedAttempt: error => {
      console.warn(`Verification attempt failed (${error.attemptNumber}/${CONFIG.MAX_RETRIES + 1}): ${error.message}`);
    }
  });
}

// Main function to discover and add new agentic tools
async function discoverAndAddAgenticTools(options = {}) {
  // Default options
  const config = {
    maxSourcesToProcess: process.env.MAX_SOURCES ? parseInt(process.env.MAX_SOURCES) : 3,
    skipDuplicateCheck: false,
    mockMode: process.env.USE_MOCK_DATA === 'true',
    ...options
  };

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
    console.log('Starting agentic tool discovery process...');
    console.log(`Configuration: Process up to ${config.maxSourcesToProcess} sources`);
    console.log(`Mock mode: ${config.mockMode ? 'Enabled' : 'Disabled'}`);

    // Initialize Supabase client
    console.log('Initializing Supabase client');
    const supabase = initSupabase();

    // Initialize Gemini client
    console.log('Initializing Gemini client');
    const genAI = initGemini();

    // Step 1: Fetch existing tools from Supabase for duplicate checking
    let existingTools = [];

    if (!config.skipDuplicateCheck) {
      try {
        console.log('Fetching existing tools from Supabase for duplicate checking...');
        const { data: tools, error: fetchError } = await supabase
          .from('ai_tools')
          .select('id, name, url, description, category')
          .eq('kind', 'app');

        if (fetchError) {
          throw new Error(`Failed to fetch existing tools: ${fetchError.message}`);
        }

        existingTools = tools || [];

        // Create a set of normalized URLs for quick lookups
        const existingUrlsSet = new Set(existingTools.map(tool => normalizeUrl(tool.url)));

        console.log(`Found ${existingTools.length} existing tools in the database`);
        console.log(`Normalized ${existingUrlsSet.size} unique URLs for quick duplicate detection`);
      } catch (error) {
        result.errors.push(`Failed to fetch existing tools: ${error.message}`);
        console.error('Error fetching existing tools:', error);
      }
    }

    // Step 2: Select and shuffle sources to process
    const sourcesToProcess = shuffle(toolDiscoverySources)
      .slice(0, config.maxSourcesToProcess);

    console.log(`Processing ${sourcesToProcess.length} out of ${toolDiscoverySources.length} sources`);

    // Step 3: Search for candidate tools from each source (with concurrency limit)
    const searchLimiter = pLimit(CONFIG.MAX_CONCURRENT_SEARCHES);
    const searchPromises = sourcesToProcess.map(source =>
      searchLimiter(async () => {
        result.sourcesChecked.push(source);
        try {
          console.log(`Searching source: ${source}`);
          const toolsFromSource = await searchForAgenticTools(genAI, source);
          console.log(`Found ${toolsFromSource.length} potential tools from ${source}`);
          return toolsFromSource;
        } catch (error) {
          result.errors.push(`Error searching source ${source}: ${error.message}`);
          console.error(`Error searching source ${source}:`, error);
          return [];
        }
      })
    );

    const searchResults = await Promise.all(searchPromises);
    const candidateTools = searchResults.flat();
    result.candidatesFound = candidateTools.length;

    console.log(`Found ${candidateTools.length} total candidate tools`);

    // Step 4: Filter out duplicates using strict comparison
    const duplicateDetectionConfig = CONFIG.DUPLICATE_DETECTION;
    const duplicateLog = [];
    const processedUrls = new Set(); // Track URLs we've already processed in this batch

    // Create a function to check if a tool is a duplicate
    const isDuplicate = (candidateTool) => {
      // Skip tools with no URL
      if (!candidateTool.url) {
        return { isDuplicate: false, reasons: ['No URL provided'] };
      }

      // First, check if we've already processed this URL in the current batch
      const normalizedCandidateUrl = normalizeUrl(candidateTool.url);
      if (processedUrls.has(normalizedCandidateUrl)) {
        return {
          isDuplicate: true,
          reasons: ['Duplicate within current batch (exact URL match)']
        };
      }

      // Check against existing tools in the database
      for (const existingTool of existingTools) {
        const result = areLikelyDuplicates(
          candidateTool,
          existingTool,
          duplicateDetectionConfig
        );

        if (result.isDuplicate) {
          return {
            isDuplicate: true,
            existingTool,
            reasons: result.reasons
          };
        }
      }

      return { isDuplicate: false };
    };

    // Filter out duplicates
    const uniqueCandidates = [];

    for (const candidate of candidateTools) {
      const dupeCheck = isDuplicate(candidate);

      if (dupeCheck.isDuplicate) {
        // Log duplicate for reporting
        duplicateLog.push({
          candidate,
          existingTool: dupeCheck.existingTool,
          reasons: dupeCheck.reasons
        });
      } else {
        // Add to unique candidates
        uniqueCandidates.push(candidate);

        // Add to processed URLs to avoid duplicates within batch
        if (candidate.url) {
          processedUrls.add(normalizeUrl(candidate.url));
        }
      }
    }

    result.duplicatesFiltered = candidateTools.length - uniqueCandidates.length;

    // Log detailed duplicate information if enabled
    if (duplicateDetectionConfig.DETAILED_LOGGING && duplicateLog.length > 0) {
      console.log('\n=== Duplicate Detection Details ===');
      duplicateLog.forEach((dupe, index) => {
        console.log(`\nDuplicate #${index + 1}:`);
        console.log(`Candidate: ${dupe.candidate.name} (${dupe.candidate.url})`);

        if (dupe.existingTool) {
          console.log(`Existing: ${dupe.existingTool.name} (${dupe.existingTool.url})`);
        }

        console.log('Reasons:');
        dupe.reasons.forEach(reason => console.log(`- ${reason}`));
      });
      console.log('===================================\n');
    }

    console.log(`Filtered out ${result.duplicatesFiltered} duplicate tools`);
    console.log(`Processing ${uniqueCandidates.length} unique candidate tools`);

    // Step 5: Verify each candidate and extract data (with concurrency limit)
    const verificationLimiter = pLimit(CONFIG.MAX_CONCURRENT_VERIFICATIONS);

    // Process candidates in batches to avoid overwhelming the API
    const verifiedTools = [];

    for (let i = 0; i < uniqueCandidates.length; i += CONFIG.BATCH_SIZE) {
      const batch = uniqueCandidates.slice(i, i + CONFIG.BATCH_SIZE);
      console.log(`Processing batch ${Math.floor(i/CONFIG.BATCH_SIZE) + 1} of ${Math.ceil(uniqueCandidates.length/CONFIG.BATCH_SIZE)}`);

      const batchPromises = batch.map(candidate =>
        verificationLimiter(async () => {
          try {
            console.log(`Verifying tool: ${candidate.name} (${candidate.url})`);
            const toolData = await verifyAndExtractToolData(genAI, candidate.url);

            if (toolData) {
              console.log(`✓ Verified as agentic: ${candidate.name}`);
              result.verifiedAgentic++;
              return toolData;
            } else {
              console.log(`✗ Not agentic: ${candidate.name}`);
              return null;
            }
          } catch (error) {
            result.errors.push(`Error verifying tool ${candidate.name}: ${error.message}`);
            console.error(`Error verifying tool ${candidate.name}:`, error);
            return null;
          }
        })
      );

      const batchResults = await Promise.all(batchPromises);
      verifiedTools.push(...batchResults.filter(tool => tool !== null));

      // Add a small delay between batches to avoid rate limits
      if (i + CONFIG.BATCH_SIZE < uniqueCandidates.length) {
        console.log('Waiting 5 seconds before processing next batch...');
        await sleep(5000);
      }
    }

    console.log(`Verified ${result.verifiedAgentic} tools as agentic`);

    // Step 6: Add verified tools to the database
    for (const tool of verifiedTools) {
      try {
        // Final strict duplicate check before insertion
        console.log(`Final duplicate check for tool: ${tool.name} (${tool.url})`);

        // First, check for exact URL match (most common case)
        const { data: exactUrlMatch, error: urlCheckError } = await supabase
          .from('ai_tools')
          .select('id, name, url')
          .eq('url', tool.url)
          .maybeSingle();

        if (urlCheckError) {
          result.errors.push(`Error checking for existing tool ${tool.name}: ${urlCheckError.message}`);
          continue;
        }

        if (exactUrlMatch) {
          console.log(`Tool with exact URL already exists: ${tool.name} (${tool.url})`);
          continue;
        }

        // Next, perform a more comprehensive check using normalized URL
        const normalizedUrl = normalizeUrl(tool.url);
        const { data: recentTools, error: recentCheckError } = await supabase
          .from('ai_tools')
          .select('id, name, url, description, category')
          .eq('kind', 'app')
          .order('created_at', { ascending: false })
          .limit(50); // Check against the 50 most recent tools

        if (recentCheckError) {
          result.errors.push(`Error checking recent tools for ${tool.name}: ${recentCheckError.message}`);
          continue;
        }

        // Check for duplicates using our enhanced detection
        let isDuplicate = false;
        let duplicateReason = '';

        for (const existingTool of recentTools || []) {
          const dupeCheck = areLikelyDuplicates(tool, existingTool, CONFIG.DUPLICATE_DETECTION);

          if (dupeCheck.isDuplicate) {
            isDuplicate = true;
            duplicateReason = dupeCheck.reasons.join(', ');
            console.log(`Duplicate detected: ${tool.name} matches ${existingTool.name}`);
            console.log(`Reason: ${duplicateReason}`);
            break;
          }
        }

        if (isDuplicate) {
          console.log(`Skipping duplicate tool: ${tool.name}`);
          continue;
        }

        // Generate timestamps and UUID
        const now = new Date().toISOString();
        const id = uuidv4();

        console.log(`Inserting tool into database: ${tool.name}`);

        // Insert the tool into Supabase
        const { error: insertError } = await supabase
          .from('ai_tools')
          .insert([{
            id,
            name: tool.name,
            description: tool.description,
            url: tool.url,
            category: tool.category,
            tags: tool.tags || [],
            pricing: tool.pricing || 'Unknown',
            features: tool.features || [],
            favicon: null, // Will be updated separately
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

        // Update favicon in a non-blocking way
        try {
          const domain = extractDomain(tool.url);
          if (domain) {
            const favicon = getFaviconUrl(domain);

            // Update the tool with the favicon URL
            await supabase
              .from('ai_tools')
              .update({ favicon })
              .eq('url', tool.url);

            console.log(`Updated favicon for ${tool.name}`);
          }
        } catch (faviconError) {
          // Non-critical error, just log it
          console.warn(`Error updating favicon for ${tool.name}: ${faviconError.message}`);
        }
      } catch (error) {
        result.errors.push(`Error processing tool ${tool.name}: ${error.message}`);
        console.error(`Error processing tool ${tool.name}:`, error);
      }
    }

    console.log(`Added ${result.addedToDatabase} tools to the database`);
    return result;
  } catch (error) {
    result.errors.push(`Critical error in discovery process: ${error.message}`);
    console.error('Critical error in discovery process:', error);
    return result;
  }
}

// Main execution function
async function main() {
  try {
    // Parse command line arguments
    const args = process.argv.slice(2);
    const options = {
      maxSourcesToProcess: args.includes('--all-sources') ? toolDiscoverySources.length : undefined,
      skipDuplicateCheck: args.includes('--skip-duplicate-check'),
      mockMode: args.includes('--mock'),
      strictDuplicateDetection: args.includes('--strict-dupes')
    };

    // Apply strict duplicate detection if specified
    if (options.strictDuplicateDetection) {
      CONFIG.DUPLICATE_DETECTION.STRICT_MODE = true;
      CONFIG.DUPLICATE_DETECTION.DETAILED_LOGGING = true;
      CONFIG.DUPLICATE_DETECTION.NAME_SIMILARITY_THRESHOLD = 0.7; // More aggressive threshold
      console.log('Strict duplicate detection enabled');
    }

    // Override with environment variables if present
    if (process.env.MAX_SOURCES) {
      options.maxSourcesToProcess = parseInt(process.env.MAX_SOURCES);
    }

    if (process.env.USE_MOCK_DATA === 'true') {
      options.mockMode = true;
    }

    // Run the discovery process
    const result = await discoverAndAddAgenticTools(options);

    // Print summary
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

    if (result.errors.some(error => error.startsWith('Critical error'))) {
      throw new Error('A critical error stopped the run, see above');
    }

    console.log('\nDiscovery process completed successfully!');
  } catch (error) {
    console.error('Discovery process failed:', error);
    process.exit(1);
  }
}

// Run the main function
main();
