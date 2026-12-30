// What the weekly job trusts, and how popular something has to be. Safe to change.

/** The most suggestions that wait at the same time. */
export const LIST_SIZE = 20;
/** The most entries of one maker in a week, so that one company does not fill the list. */
export const PER_MAKER = 2;

/** The most entries that the weekly check looks at in one run, the longest unchecked first. */
export const LINK_CHECKS = 3_000;
/** The most of them that need GitHub, which allows 1,000 questions an hour and is also asked for new entries. */
export const GITHUB_CHECKS = 300;

export const BARS = {
  serverStars: 2_000,
  skillStars: 5_000,
  /** Installs from npm in the last week. */
  downloads: 20_000,
  /** Place in the Tranco ranking of the most visited websites. */
  siteRank: 60_000,
  /** Points on Hacker News. */
  launchPoints: 150,
  /** Projects without a change for this long count as abandoned. */
  freshDays: 120,
};

/**
 * Makers whose entries count as official. Each account was compared with the maker's website in December 2026.
 * Check a new one the same way: a wrong account here would put a stranger's entry among the official ones.
 * The first site is also the one whose name the MCP Registry verified.
 */
export const MAKERS = [
  { name: 'Anthropic', github: ['anthropics'], sites: ['anthropic.com', 'claude.com', 'claude.ai'] },
  { name: 'Model Context Protocol', github: ['modelcontextprotocol'], sites: ['modelcontextprotocol.io'] },
  { name: 'OpenAI', github: ['openai'], sites: ['openai.com', 'chatgpt.com'] },
  {
    name: 'Google',
    github: ['google', 'google-gemini', 'googleworkspace', 'googlechrome', 'chromedevtools', 'googlecloudplatform', 'googleapis'],
    sites: ['google.com'],
  },
  { name: 'Microsoft', github: ['microsoft', 'azure'], sites: ['microsoft.com'] },
  { name: 'GitHub', github: ['github'], sites: ['github.com'] },
  { name: 'Vercel', github: ['vercel', 'vercel-labs'], sites: ['vercel.com'] },
  { name: 'Supabase', github: ['supabase'], sites: ['supabase.com'] },
  { name: 'Stripe', github: ['stripe'], sites: ['stripe.com'] },
  { name: 'Notion', github: ['makenotion'], sites: ['notion.com'] },
  { name: 'Figma', github: ['figma'], sites: ['figma.com'] },
  { name: 'Linear', github: ['linear'], sites: ['linear.app'] },
  { name: 'Sentry', github: ['getsentry'], sites: ['sentry.io', 'sentry.dev'] },
  { name: 'Cloudflare', github: ['cloudflare'], sites: ['cloudflare.com'] },
  { name: 'Hugging Face', github: ['huggingface'], sites: ['huggingface.co'] },
  { name: 'NVIDIA', github: ['nvidia'], sites: ['nvidia.com'] },
  { name: 'AWS', github: ['aws', 'awslabs'], sites: ['amazon.com'] },
  { name: 'Atlassian', github: ['atlassian'], sites: ['atlassian.com'] },
  { name: 'Upstash', github: ['upstash'], sites: ['upstash.com', 'context7.com'] },
  { name: 'Firecrawl', github: ['firecrawl'], sites: ['firecrawl.dev'] },
  { name: 'Apify', github: ['apify'], sites: ['apify.com'] },
  { name: 'MongoDB', github: ['mongodb', 'mongodb-js'], sites: ['mongodb.com'] },
  { name: 'Redis', github: ['redis'], sites: ['redis.io'] },
  { name: 'Neon', github: ['neondatabase'], sites: ['neon.com'] },
  { name: 'Shopify', github: ['shopify'], sites: ['shopify.com'] },
  { name: 'Canva', github: ['canva'], sites: ['canva.com'] },
  { name: 'Zapier', github: ['zapier'], sites: ['zapier.com'] },
  { name: 'Airtable', github: ['airtable'], sites: ['airtable.com'] },
  { name: 'Postman', github: ['postmanlabs'], sites: ['postman.com'] },
  { name: 'Expo', github: ['expo'], sites: ['expo.dev'] },
  { name: 'Elastic', github: ['elastic'], sites: ['elastic.co'] },
  { name: 'Grafana', github: ['grafana'], sites: ['grafana.com'] },
  { name: 'Docker', github: ['docker'], sites: ['docker.com'] },
  { name: 'HashiCorp', github: ['hashicorp'], sites: ['hashicorp.com'] },
  { name: 'JetBrains', github: ['jetbrains'], sites: ['jetbrains.com'] },
  { name: 'Slack', github: ['slackapi'], sites: ['slack.com'] },
  { name: 'PayPal', github: ['paypal'], sites: ['paypal.com'] },
  { name: 'Perplexity', github: ['perplexityai'], sites: ['perplexity.ai'] },
  { name: 'ElevenLabs', github: ['elevenlabs'], sites: ['elevenlabs.io'] },
  { name: 'Mistral AI', github: ['mistralai'], sites: ['mistral.ai'] },
  { name: 'HeyGen', github: ['heygen-com'], sites: ['heygen.com'] },
  { name: 'Replicate', github: ['replicate'], sites: ['replicate.com'] },
  { name: 'Exa', github: ['exa-labs'], sites: ['exa.ai'] },
  { name: 'Tavily', github: ['tavily-ai'], sites: ['tavily.com'] },
  { name: 'Browserbase', github: ['browserbase'], sites: ['browserbase.com'] },
  { name: 'Remotion', github: ['remotion-dev'], sites: ['remotion.dev'] },
  { name: 'LangChain', github: ['langchain-ai'], sites: ['langchain.com'] },
  { name: 'Netlify', github: ['netlify'], sites: ['netlify.com'] },
  { name: 'Prisma', github: ['prisma'], sites: ['prisma.io'] },
  { name: 'Resend', github: ['resend'], sites: ['resend.com'] },
];

/** AI apps are easy to find by an address that ends in .ai. These well-known ones end in something else. */
export const MORE_SITES = [
  'cursor.com', 'lovable.dev', 'bolt.new', 'v0.app', 'replit.com', 'windsurf.com', 'deepseek.com', 'grok.com',
  'poe.com', 'manus.im', 'suno.com', 'udio.com', 'heygen.com', 'ollama.com', 'opusclip.com', 'captions.ai',
];
