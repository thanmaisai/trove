import { createClient } from '@supabase/supabase-js';
// No need to import AIToolData as it's not used directly in this file
import { searchForAgenticTools, verifyAndExtractToolData, isGeminiAvailable } from '../lib/gemini';
import { toolDiscoverySources } from '../../src/config/sources';
import { extractDomain, getFaviconUrl } from '../lib/favicon';

// Create a Supabase client directly for the discovery service
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Initialize Supabase client
const supabase = createClient(supabaseUrl, supabaseKey);

// Main function to discover and add new agentic tools
export async function discoverAndAddAgenticTools(): Promise<{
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
    // Check if Gemini API is available
    if (!isGeminiAvailable) {
      throw new Error('Gemini API key is not configured');
    }

    // Step 1: Fetch existing tool URLs from Supabase
    const { data: existingTools, error: fetchError } = await supabase
      .from('ai_tools')
      .select('url');

    if (fetchError) {
      const errorMessage = fetchError instanceof Error ? fetchError.message : String(fetchError);
      throw new Error(`Failed to fetch existing tools: ${errorMessage}`);
    }

    // Create a Set of existing URLs for efficient lookup
    const existingUrls = new Set(existingTools.map(tool => tool.url.toLowerCase()));

    // Step 2: Iterate through each source and find candidate tools
    let candidateTools: { name: string; url: string }[] = [];
    for (const source of toolDiscoverySources) {
      result.sourcesChecked.push(source);
      try {
        const toolsFromSource = await searchForAgenticTools(source);
        candidateTools = [...candidateTools, ...toolsFromSource];
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        result.errors.push(`Error searching source ${source}: ${errorMessage}`);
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
        const toolData = await verifyAndExtractToolData(candidate.url);
        if (toolData) {
          verifiedTools.push(toolData);
          result.verifiedAgentic++;
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        result.errors.push(`Error verifying tool ${candidate.name}: ${errorMessage}`);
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
          const errorMessage = checkError instanceof Error ? checkError.message : String(checkError);
          result.errors.push(`Error checking for existing tool ${tool.name}: ${errorMessage}`);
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
          const errorMessage = insertError instanceof Error ? insertError.message : String(insertError);
          result.errors.push(`Error inserting tool ${tool.name}: ${errorMessage}`);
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
        } catch (faviconError) {
          // Non-critical error, just log it
          const errorMessage = faviconError instanceof Error ? faviconError.message : String(faviconError);
          result.errors.push(`Error updating favicon for ${tool.name}: ${errorMessage}`);
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        result.errors.push(`Error processing tool ${tool.name}: ${errorMessage}`);
      }
    }

    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    result.errors.push(`Critical error in discovery process: ${errorMessage}`);
    return result;
  }
}