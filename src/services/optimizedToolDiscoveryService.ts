import { v4 as uuidv4 } from 'uuid';
import { 
  searchForAgenticTools, 
  verifyAndExtractToolData, 
  AIToolData 
} from '@/lib/optimizedGemini';
import { 
  fetchFromSupabase, 
  insertIntoSupabase, 
  updateInSupabase 
} from '@/lib/optimizedSupabase';
import { extractDomain, getFaviconUrl } from '@/lib/favicon';
import pLimit from 'p-limit';
import { shuffle } from '@/utils/array';

// Configuration
const MAX_CONCURRENT_SEARCHES = 2;
const MAX_CONCURRENT_VERIFICATIONS = 3;
const BATCH_SIZE = 5;

// Tool discovery sources - prioritized by reliability
export const toolDiscoverySources = [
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

// Result interface
export interface DiscoveryResult {
  sourcesChecked: string[];
  candidatesFound: number;
  duplicatesFiltered: number;
  verifiedAgentic: number;
  addedToDatabase: number;
  errors: string[];
}

/**
 * Main function to discover and add new agentic tools
 * @param options Configuration options
 * @returns Discovery result metrics
 */
export async function discoverAndAddAgenticTools(options: {
  maxSourcesToProcess?: number;
  skipDuplicateCheck?: boolean;
  mockMode?: boolean;
  sourcesToCheck?: string[];
} = {}): Promise<DiscoveryResult> {
  // Default options
  const config = {
    maxSourcesToProcess: process.env.MAX_SOURCES ? parseInt(process.env.MAX_SOURCES) : 3,
    skipDuplicateCheck: false,
    mockMode: process.env.USE_MOCK_DATA === 'true',
    sourcesToCheck: toolDiscoverySources,
    ...options
  };

  // Initialize tracking metrics
  const result: DiscoveryResult = {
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

    // Step 1: Fetch existing tool URLs from Supabase for duplicate checking
    let existingUrls = new Set<string>();
    
    if (!config.skipDuplicateCheck) {
      try {
        console.log('Fetching existing tools from Supabase...');
        const existingTools = await fetchFromSupabase<any[]>(
          'ai_tools',
          (client) => client.from('ai_tools').select('url'),
          'existing-tool-urls',
          []
        );
        
        existingUrls = new Set(existingTools.map(tool => tool.url.toLowerCase()));
        console.log(`Found ${existingUrls.size} existing tools in the database`);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        result.errors.push(`Failed to fetch existing tools: ${errorMessage}`);
        console.error('Error fetching existing tools:', errorMessage);
      }
    }

    // Step 2: Select and shuffle sources to process
    const sourcesToProcess = shuffle(config.sourcesToCheck)
      .slice(0, config.maxSourcesToProcess);
    
    console.log(`Processing ${sourcesToProcess.length} out of ${config.sourcesToCheck.length} sources`);

    // Step 3: Search for candidate tools from each source (with concurrency limit)
    const searchLimiter = pLimit(MAX_CONCURRENT_SEARCHES);
    const searchPromises = sourcesToProcess.map(source => 
      searchLimiter(async () => {
        result.sourcesChecked.push(source);
        try {
          console.log(`Searching source: ${source}`);
          const toolsFromSource = await searchForAgenticTools(source);
          console.log(`Found ${toolsFromSource.length} potential tools from ${source}`);
          return toolsFromSource;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error);
          result.errors.push(`Error searching source ${source}: ${errorMessage}`);
          console.error(`Error searching source ${source}:`, errorMessage);
          return [];
        }
      })
    );

    const searchResults = await Promise.all(searchPromises);
    const candidateTools = searchResults.flat();
    result.candidatesFound = candidateTools.length;
    
    console.log(`Found ${candidateTools.length} total candidate tools`);

    // Step 4: Filter out duplicates
    const uniqueCandidates = candidateTools.filter(tool => {
      // Normalize URL for comparison
      const normalizedUrl = tool.url.toLowerCase().trim();
      
      // Check if URL already exists in database
      if (existingUrls.has(normalizedUrl)) {
        return false;
      }
      
      // Add to set to check for duplicates within current batch
      existingUrls.add(normalizedUrl);
      return true;
    });

    result.duplicatesFiltered = candidateTools.length - uniqueCandidates.length;
    console.log(`Filtered out ${result.duplicatesFiltered} duplicate tools`);
    console.log(`Processing ${uniqueCandidates.length} unique candidate tools`);

    // Step 5: Verify each candidate and extract data (with concurrency limit)
    const verificationLimiter = pLimit(MAX_CONCURRENT_VERIFICATIONS);
    
    // Process candidates in batches to avoid overwhelming the API
    const verifiedTools: AIToolData[] = [];
    
    for (let i = 0; i < uniqueCandidates.length; i += BATCH_SIZE) {
      const batch = uniqueCandidates.slice(i, i + BATCH_SIZE);
      console.log(`Processing batch ${Math.floor(i/BATCH_SIZE) + 1} of ${Math.ceil(uniqueCandidates.length/BATCH_SIZE)}`);
      
      const batchPromises = batch.map(candidate => 
        verificationLimiter(async () => {
          try {
            console.log(`Verifying tool: ${candidate.name} (${candidate.url})`);
            const toolData = await verifyAndExtractToolData(candidate.url);
            
            if (toolData) {
              console.log(`✓ Verified as agentic: ${candidate.name}`);
              result.verifiedAgentic++;
              return toolData;
            } else {
              console.log(`✗ Not agentic: ${candidate.name}`);
              return null;
            }
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            result.errors.push(`Error verifying tool ${candidate.name}: ${errorMessage}`);
            console.error(`Error verifying tool ${candidate.name}:`, errorMessage);
            return null;
          }
        })
      );
      
      const batchResults = await Promise.all(batchPromises);
      verifiedTools.push(...batchResults.filter((tool): tool is AIToolData => tool !== null));
    }

    console.log(`Verified ${result.verifiedAgentic} tools as agentic`);

    // Step 6: Add verified tools to the database
    for (const tool of verifiedTools) {
      try {
        // Final check to prevent race conditions
        console.log(`Final check for tool: ${tool.name} (${tool.url})`);
        
        const existingTool = await fetchFromSupabase<any | null>(
          'ai_tools',
          (client) => client.from('ai_tools').select('id').eq('url', tool.url).maybeSingle(),
          `tool-exists-${tool.url}`,
          null
        );

        if (existingTool) {
          console.log(`Tool was added since we started: ${tool.name}`);
          continue;
        }

        // Generate timestamps and UUID
        const now = new Date().toISOString();
        const id = uuidv4();

        console.log(`Inserting tool into database: ${tool.name}`);
        
        // Insert the tool into Supabase
        await insertIntoSupabase(
          'ai_tools',
          {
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
          }
        );

        // Tool successfully added
        result.addedToDatabase++;
        console.log(`✓ Successfully added tool: ${tool.name}`);

        // Update favicon in a non-blocking way
        try {
          const domain = extractDomain(tool.url);
          if (domain) {
            const favicon = getFaviconUrl(domain);
            
            // Update the tool with the favicon URL
            await updateInSupabase(
              'ai_tools',
              { favicon },
              { column: 'url', value: tool.url }
            );
            
            console.log(`Updated favicon for ${tool.name}`);
          }
        } catch (faviconError) {
          // Non-critical error, just log it
          const errorMessage = faviconError instanceof Error ? faviconError.message : String(faviconError);
          console.warn(`Error updating favicon for ${tool.name}: ${errorMessage}`);
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        result.errors.push(`Error processing tool ${tool.name}: ${errorMessage}`);
        console.error(`Error processing tool ${tool.name}:`, errorMessage);
      }
    }

    console.log(`Added ${result.addedToDatabase} tools to the database`);
    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    result.errors.push(`Critical error in discovery process: ${errorMessage}`);
    console.error('Critical error in discovery process:', errorMessage);
    return result;
  }
}
