import { createClient } from '@supabase/supabase-js';
import { aiTools } from '@/data/tools';
import { extractDomain, fetchDirectFavicon, getFaviconUrl } from '@/backend/lib/favicon';
import dotenv from 'dotenv';
import path from 'path';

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

async function migrateData() {
  console.log('Starting migration of AI tools to Supabase...');

  try {
    // First, check if the table exists and has data
    const { count, error: countError } = await supabase
      .from('ai_tools')
      .select('*', { count: 'exact', head: true });

    if (countError) {
      throw countError;
    }

    if (count && count > 0) {
      console.log(`Found ${count} existing records in the ai_tools table.`);
      const proceed = await promptUser('Table already has data. Do you want to proceed and potentially create duplicates? (y/n): ');

      if (proceed.toLowerCase() !== 'y') {
        console.log('Migration aborted by user.');
        process.exit(0);
      }
    }

    // Process each AI tool
    for (const tool of aiTools) {
      console.log(`Processing ${tool.name}...`);

      // Try to fetch favicon if not already present
      let favicon = tool.favicon;
      if (!favicon && tool.url) {
        try {
          const domain = extractDomain(tool.url);
          // First try direct favicon fetch
          const directFavicon = await fetchDirectFavicon(domain);
          if (directFavicon) {
            favicon = directFavicon;
            console.log(`Fetched direct favicon for ${tool.name}: ${favicon}`);
          } else {
            // Fallback to Google's favicon service
            favicon = getFaviconUrl(domain);
            console.log(`Using Google favicon for ${tool.name}: ${favicon}`);
          }
        } catch (error) {
          console.error(`Error fetching favicon for ${tool.name}:`, error);
          // Use Google's favicon service as a fallback
          if (tool.url) {
            favicon = getFaviconUrl(extractDomain(tool.url));
          }
        }
      }

      // Add timestamps
      const now = new Date().toISOString();

      // Insert the tool into Supabase
      const { error } = await supabase
        .from('ai_tools')
        .insert([{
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

// Helper function to prompt user for input
function promptUser(question: string): Promise<string> {
  const readline = require('readline').createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise(resolve => {
    readline.question(question, (answer: string) => {
      readline.close();
      resolve(answer);
    });
  });
}

// Run the migration
migrateData();
