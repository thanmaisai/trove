import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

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
  const result = dotenv.config(); // Try loading from default .env
  if (result.error) {
    console.error(`Error loading default .env file: ${result.error.message}`);
  }
}

// Print loaded environment variables (redacted for security)
console.log('Loaded environment variables:');
console.log(`NEXT_PUBLIC_SUPABASE_URL: ${process.env.NEXT_PUBLIC_SUPABASE_URL ? '✓ Set' : '✗ Not set'}`);
console.log(`NEXT_PUBLIC_SUPABASE_ANON_KEY: ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? '✓ Set' : '✗ Not set'}`);
console.log(`SUPABASE_SERVICE_ROLE_KEY: ${process.env.SUPABASE_SERVICE_ROLE_KEY ? '✓ Set' : '✗ Not set'}`);
console.log(`GEMINI_API_KEY: ${process.env.GEMINI_API_KEY ? '✓ Set' : '✗ Not set'}`);

// Verify environment variables are loaded
if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  console.error('Supabase credentials are missing in environment variables');
  process.exit(1);
}

if (!process.env.GEMINI_API_KEY) {
  console.error('Gemini API key is missing in environment variables');
  process.exit(1);
}

async function main() {
  console.log('Starting agentic tool discovery process...');

  try {
    // Verify Supabase URL and key are set
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    console.log(`Supabase URL: ${supabaseUrl ? '✓ Set' : '✗ Not set'}`);
    console.log(`Supabase Key: ${supabaseKey ? '✓ Set' : '✗ Not set'}`);

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Supabase credentials are not properly set');
    }

    // Verify Gemini API key is set
    const geminiApiKey = process.env.GEMINI_API_KEY;
    console.log(`Gemini API Key: ${geminiApiKey ? '✓ Set' : '✗ Not set'}`);

    if (!geminiApiKey) {
      throw new Error('Gemini API key is not properly set');
    }

    console.log('All required environment variables are set, proceeding with discovery...');

    // Imported here because the service reads the environment when it loads
    const { discoverAndAddAgenticTools } = await import('../src/services/toolDiscoveryService');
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

    if (result.errors.some(error => error.startsWith('Critical error'))) {
      throw new Error('A critical error stopped the run, see above');
    }

    console.log('\nDiscovery process completed successfully!');
  } catch (error) {
    console.error('Discovery process failed:', error);
    process.exit(1);
  }
}

main();
