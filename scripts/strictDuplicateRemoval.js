#!/usr/bin/env node

/**
 * Enhanced script to strictly remove duplicate AI tools from the Supabase database
 * 
 * This script:
 * 1. Connects to Supabase using environment variables
 * 2. Fetches all AI tools from the database
 * 3. Uses multiple strategies to identify duplicates with high precision
 * 4. Removes duplicates while keeping one instance (typically the oldest)
 * 5. Reports detailed results
 */

const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const path = require('path');
const readline = require('readline');

// Load environment variables from .env.local
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

// Get Supabase credentials from environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

// Validate environment variables
if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase environment variables. Please check your .env.local file.');
  process.exit(1);
}

// Create a Supabase client with the service role key for admin privileges
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Function to extract domain from URL with enhanced error handling
function extractDomain(url) {
  if (!url || typeof url !== 'string') return '';

  try {
    // Remove any leading/trailing whitespace
    url = url.trim();
    
    // Ensure URL has protocol
    const urlWithProtocol = url.startsWith('http') ? url : `https://${url}`;
    const urlObj = new URL(urlWithProtocol);
    
    // Remove 'www.' prefix for consistent comparison
    let hostname = urlObj.hostname;
    if (hostname.startsWith('www.')) {
      hostname = hostname.substring(4);
    }
    
    return hostname;
  } catch {
    // If URL parsing fails, try a simple regex approach
    try {
      const match = url.match(/^(?:https?:\/\/)?(?:[^@\n]+@)?(?:www\.)?([^:/\n?]+)/i);
      return match ? match[1] : '';
    } catch {
      return '';
    }
  }
}

// Function to normalize URL for comparison with enhanced handling
function normalizeUrl(url) {
  if (!url || typeof url !== 'string') return '';

  try {
    // Remove any leading/trailing whitespace
    let normalizedUrl = url.trim().toLowerCase();
    
    // Ensure URL has protocol
    if (!normalizedUrl.startsWith('http://') && !normalizedUrl.startsWith('https://')) {
      normalizedUrl = 'https://' + normalizedUrl;
    }

    // Create URL object to standardize format
    const urlObj = new URL(normalizedUrl);

    // Remove 'www.' prefix for consistent comparison
    let hostname = urlObj.hostname;
    if (hostname.startsWith('www.')) {
      hostname = hostname.substring(4);
    }

    // Remove trailing slashes and common parameters
    let path = urlObj.pathname;
    if (path.endsWith('/')) {
      path = path.slice(0, -1);
    }
    
    // Handle common redirects and URL variations
    if (hostname === 'github.com' && path.includes('/tree/')) {
      path = path.split('/tree/')[0]; // Remove branch information
    }
    
    // Handle futurepedia.io and similar directory sites
    if (hostname === 'futurepedia.io' || 
        hostname === 'toolify.ai' || 
        hostname === 'theresanaiforthat.com') {
      // Just keep the tool name part if possible
      const parts = path.split('/');
      if (parts.length > 1) {
        return parts[parts.length - 1].toLowerCase();
      }
    }

    // Reconstruct URL without query parameters and fragments
    return `${urlObj.protocol}//${hostname}${path}`;
  } catch {
    // If URL parsing fails, return the original URL cleaned
    return url.trim().toLowerCase();
  }
}

// Function to normalize tool name for comparison
function normalizeName(name) {
  if (!name || typeof name !== 'string') return '';
  
  // Convert to lowercase, remove spaces, hyphens, underscores, and common suffixes
  return name.toLowerCase()
    .replace(/\s+/g, '')
    .replace(/-/g, '')
    .replace(/_/g, '')
    .replace(/\.ai$/i, '')
    .replace(/\.com$/i, '')
    .replace(/\.io$/i, '');
}

// Function to check if two tools are duplicates using multiple strategies
function areDuplicates(tool1, tool2) {
  if (!tool1 || !tool2) return false;
  
  // Strategy 1: Exact URL match after normalization
  const normalizedUrl1 = normalizeUrl(tool1.url);
  const normalizedUrl2 = normalizeUrl(tool2.url);
  
  if (normalizedUrl1 && normalizedUrl2 && normalizedUrl1 === normalizedUrl2) {
    return {
      reason: 'Exact URL match',
      confidence: 'high',
      details: `${tool1.url} ≈ ${tool2.url}`
    };
  }
  
  // Strategy 2: Domain match with similar name
  const domain1 = extractDomain(tool1.url);
  const domain2 = extractDomain(tool2.url);
  
  if (domain1 && domain2 && domain1 === domain2) {
    const normalizedName1 = normalizeName(tool1.name);
    const normalizedName2 = normalizeName(tool2.name);
    
    // Check for exact normalized name match
    if (normalizedName1 && normalizedName2 && normalizedName1 === normalizedName2) {
      return {
        reason: 'Same domain with identical normalized name',
        confidence: 'high',
        details: `Domain: ${domain1}, Names: ${tool1.name} ≈ ${tool2.name}`
      };
    }
    
    // Check if one name contains the other
    if (normalizedName1 && normalizedName2 && 
        (normalizedName1.includes(normalizedName2) || normalizedName2.includes(normalizedName1))) {
      return {
        reason: 'Same domain with similar name',
        confidence: 'medium',
        details: `Domain: ${domain1}, Names: ${tool1.name} ~ ${tool2.name}`
      };
    }
  }
  
  // Strategy 3: Different domains but identical normalized names
  // This catches tools that have the same name but are hosted on different domains
  // (like GitHub vs. the tool's official website)
  const normalizedName1 = normalizeName(tool1.name);
  const normalizedName2 = normalizeName(tool2.name);
  
  if (normalizedName1 && normalizedName2 && normalizedName1 === normalizedName2) {
    // Check if one domain is github.com or similar repository
    const isRepo1 = domain1.includes('github.com') || domain1.includes('gitlab.com');
    const isRepo2 = domain2.includes('github.com') || domain2.includes('gitlab.com');
    
    // If one is a repo and the other isn't, likely the same tool
    if ((isRepo1 && !isRepo2) || (!isRepo1 && isRepo2)) {
      return {
        reason: 'Same tool on different platforms',
        confidence: 'medium',
        details: `Names: ${tool1.name} = ${tool2.name}, Domains: ${domain1} vs ${domain2}`
      };
    }
    
    // If neither is a repo but names match exactly, might be the same tool
    if (!isRepo1 && !isRepo2) {
      return {
        reason: 'Identical names on different domains',
        confidence: 'low',
        details: `Names: ${tool1.name} = ${tool2.name}, Domains: ${domain1} vs ${domain2}`
      };
    }
  }
  
  // Strategy 4: Check for directory site duplicates
  // Many tools are listed on directory sites like futurepedia.io
  const isDirectorySite1 = domain1.includes('futurepedia.io') || 
                          domain1.includes('toolify.ai') || 
                          domain1.includes('theresanaiforthat.com');
  
  const isDirectorySite2 = domain2.includes('futurepedia.io') || 
                          domain2.includes('toolify.ai') || 
                          domain2.includes('theresanaiforthat.com');
  
  // If one is a directory site and names are similar, likely the same tool
  if ((isDirectorySite1 && !isDirectorySite2) || (!isDirectorySite1 && isDirectorySite2)) {
    if (normalizedName1 && normalizedName2 && 
        (normalizedName1.includes(normalizedName2) || normalizedName2.includes(normalizedName1))) {
      return {
        reason: 'Directory site duplicate',
        confidence: 'high',
        details: `Names: ${tool1.name} ~ ${tool2.name}, One is a directory site`
      };
    }
  }
  
  return false;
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

// Main function to remove duplicates
async function removeDuplicates() {
  console.log('Starting enhanced duplicate removal process...');

  try {
    // Fetch all AI tools from the database
    console.log('Fetching all AI tools from the database...');
    const { data: tools, error } = await supabase
      .from('ai_tools')
      .select('*')
      // MCP servers and skills can share a name or website with an app, and are not duplicates of it
      .eq('kind', 'app')
      .order('created_at', { ascending: true }); // Oldest first, we'll keep these

    if (error) {
      throw new Error(`Failed to fetch AI tools: ${error.message}`);
    }

    console.log(`Found ${tools.length} total AI tools in the database.`);

    // Find all potential duplicates using pairwise comparison
    const duplicateGroups = [];
    const processedPairs = new Set();
    
    // Compare each tool with every other tool
    for (let i = 0; i < tools.length; i++) {
      for (let j = i + 1; j < tools.length; j++) {
        const tool1 = tools[i];
        const tool2 = tools[j];
        
        // Skip if we've already processed this pair
        const pairKey = `${tool1.id}:${tool2.id}`;
        if (processedPairs.has(pairKey)) continue;
        processedPairs.add(pairKey);
        
        // Check if they're duplicates
        const duplicateResult = areDuplicates(tool1, tool2);
        if (duplicateResult) {
          // Find if either tool is already in a group
          let foundGroup = false;
          for (const group of duplicateGroups) {
            if (group.tools.some(t => t.id === tool1.id || t.id === tool2.id)) {
              // Add the other tool to this group if not already present
              if (!group.tools.some(t => t.id === tool1.id)) {
                group.tools.push(tool1);
              }
              if (!group.tools.some(t => t.id === tool2.id)) {
                group.tools.push(tool2);
              }
              // Add this detection reason
              group.reasons.push({
                tool1: tool1.name,
                tool2: tool2.name,
                ...duplicateResult
              });
              foundGroup = true;
              break;
            }
          }
          
          // If neither tool is in a group yet, create a new group
          if (!foundGroup) {
            duplicateGroups.push({
              tools: [tool1, tool2],
              reasons: [{
                tool1: tool1.name,
                tool2: tool2.name,
                ...duplicateResult
              }]
            });
          }
        }
      }
    }
    
    // Process duplicate groups to determine which to keep and which to remove
    const duplicatesToRemove = [];
    const duplicateDetails = [];
    
    for (const group of duplicateGroups) {
      // Sort tools by creation date (oldest first)
      group.tools.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      
      // Keep the oldest one, mark the rest as duplicates
      const toKeep = group.tools[0];
      const toRemove = group.tools.slice(1);
      
      // Add to our list of duplicates to remove
      duplicatesToRemove.push(...toRemove);
      
      // Add details for reporting
      duplicateDetails.push({
        keeping: toKeep,
        removing: toRemove,
        reasons: group.reasons
      });
    }
    
    // Remove any duplicates from our list (a tool might be in multiple groups)
    const uniqueDuplicatesToRemove = Array.from(
      new Map(duplicatesToRemove.map(tool => [tool.id, tool])).values()
    );
    
    console.log(`Found ${duplicateGroups.length} duplicate groups with ${uniqueDuplicatesToRemove.length} total duplicates to remove.`);
    
    if (uniqueDuplicatesToRemove.length === 0) {
      console.log('No duplicates found. Database is clean!');
      return;
    }
    
    // Show detailed report of duplicates
    console.log('\n=== DUPLICATE DETECTION REPORT ===');
    duplicateDetails.forEach((detail, groupIndex) => {
      console.log(`\nGroup ${groupIndex + 1}:`);
      console.log(`Keeping: ${detail.keeping.name} (${detail.keeping.url}) - ID: ${detail.keeping.id} - Created: ${detail.keeping.created_at}`);
      console.log('Removing:');
      detail.removing.forEach((tool, index) => {
        console.log(`  ${index + 1}. ${tool.name} (${tool.url}) - ID: ${tool.id} - Created: ${tool.created_at}`);
      });
      console.log('Detection reasons:');
      detail.reasons.forEach((reason, index) => {
        console.log(`  ${index + 1}. ${reason.tool1} & ${reason.tool2}: ${reason.reason} (${reason.confidence} confidence)`);
        console.log(`     Details: ${reason.details}`);
      });
    });
    
    // Show summary of duplicates to be removed
    console.log('\n=== SUMMARY OF DUPLICATES TO REMOVE ===');
    uniqueDuplicatesToRemove.forEach((tool, index) => {
      console.log(`${index + 1}. ${tool.name} (${tool.url}) - ID: ${tool.id}`);
    });

    // Ask for confirmation
    const confirmation = await promptUser('\nDo you want to remove these duplicates? (yes/no): ');
    if (confirmation.toLowerCase() !== 'yes') {
      console.log('Operation cancelled by user.');
      return;
    }

    // Remove duplicates
    console.log('\nRemoving duplicates...');
    const duplicateIds = uniqueDuplicatesToRemove.map(tool => tool.id);
    
    // Delete in batches to avoid hitting API limits
    const batchSize = 10;
    for (let i = 0; i < duplicateIds.length; i += batchSize) {
      const batch = duplicateIds.slice(i, i + batchSize);
      const { error: deleteError } = await supabase
        .from('ai_tools')
        .delete()
        .in('id', batch);
      
      if (deleteError) {
        console.error(`Error deleting batch ${Math.floor(i/batchSize) + 1}:`, deleteError);
      } else {
        console.log(`Successfully deleted batch ${Math.floor(i/batchSize) + 1} (${batch.length} items)`);
      }
    }

    console.log(`\nSuccessfully removed ${uniqueDuplicatesToRemove.length} duplicates from the database.`);
  } catch (error) {
    console.error('Error removing duplicates:', error);
    process.exit(1);
  }
}

// Run the duplicate removal process
removeDuplicates();
