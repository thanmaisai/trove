**Agentic Flow: Aura Tool Discovery & Integration**

**Goal:** Automatically discover newly released agentic AI tools from specified web sources (e.g., Product Hunt, Superhuman, AI newsletters, specific blogs) each week, extract relevant information, and add them to the Aura Supabase database, avoiding duplicates.

**Core Technologies:**
*   **Scheduling:** A mechanism to run the flow weekly (e.g., GitHub Actions schedule, Vercel Cron Jobs, Supabase Scheduled Edge Functions, or a simple cron job on a server).
*   **AI Model:** Google Gemini 1.5 Pro (via AI Studio API key) for web searching, content analysis, and data extraction.
*   **Database:** Supabase (using the Supabase client library).
*   **Execution Environment:** A serverless function, a dedicated script host, or potentially Supabase Edge Functions.

**Detailed Steps:**

1.  **Trigger (Weekly Schedule):**
    *   The process is initiated automatically once a week by the chosen scheduling mechanism.

2.  **Initialization:**
    *   Load necessary configurations: Supabase URL/API key, Gemini API key, list of target websites/sources (e.g., `['producthunt.com/newest', 'superhuman.ai/updates', 'specific-ai-blog.com']`).
    *   Fetch the list of *all existing tool URLs* and potentially *names* from your Supabase `AITools` table. This is crucial for efficient duplicate checking later. Store this list in memory.

3.  **Candidate Tool Identification (Using AI Web Search):**
    *   Iterate through each target source URL defined in the configuration.
    *   For each source, formulate a specific query for the Gemini 1.5 Pro model leveraging its web search capability.
        *   **Prompt Example:** `"Search [source URL, e.g., producthunt.com] for new AI tools launched in the past 7-10 days that are described as 'agentic', 'autonomous agents', or involve 'task automation'. List their names and direct URLs."`
        *   **Refine Prompts:** You might need different prompts for different sources depending on their structure or focus. Experiment to see what yields the best results.
    *   The AI should return a list of potential new tool names and their corresponding URLs based on its web search findings for that source.
    *   Consolidate the results from all sources into a single list of candidate tools (Name + URL).

4.  **Duplicate Filtering (Initial Check):**
    *   Compare the URLs of the candidate tools gathered in Step 3 against the list of existing tool URLs fetched in Step 2.
    *   Remove any candidates whose URL already exists in your database. This results in a list of *potentially* new tools.

5.  **Agentic Verification & Data Extraction (Using AI Analysis):**
    *   Iterate through the filtered list of *potentially new* tool URLs.
    *   For each candidate URL:
        *   Make another call to the Gemini 1.5 Pro API.
        *   **Prompt Example:** `"Analyze the content at the URL: [candidate tool URL].
            1. Confirm if this tool primarily functions as an 'agentic' AI (can it understand goals, plan steps, execute tasks autonomously across multiple interactions or applications?). Answer Yes/No.
            2. If Yes, extract the following information based *only* on the website content, format it as JSON:
               - name: [Tool Name]
               - description: [Concise description of what the tool does]
               - url: [The provided URL]
               - category: [Suggest the most relevant category from this list: 'Automation', 'Productivity', 'Development', 'Marketing', etc. - *Use your defined categories*]
               - tags: [Suggest 3-5 relevant keyword tags as a JSON array of strings]
               - pricing: [Briefly mention pricing model if obvious, e.g., 'Free Trial', 'Subscription', 'Freemium', 'Contact Sales', or 'Unknown']
               - features: [List 2-3 key features as a JSON array of strings, if available]
            If No to question 1, or if extraction fails, return null or an empty JSON object."`
        *   **Define 'Agentic' Clearly:** Ensure your prompt clearly defines what you mean by 'agentic' to guide the AI's assessment.
        *   Parse the JSON response from the AI. Validate that it contains the required fields (at minimum `name`, `description`, `url`, `category`). Handle potential errors or `null` responses (meaning the tool wasn't agentic or extraction failed).

6.  **Database Insertion (Final Check & Write):**
    *   For each tool successfully verified as agentic and for which data was extracted:
        *   Perform a *final, immediate* check against the Supabase database (query by URL) to prevent race conditions or adding a tool that might have been added manually since the flow started.
        *   If the tool URL is *still* not found in the database:
            *   Construct the `AITool` object using the extracted data. Ensure data types match your schema (`tags` and `features` should be arrays). Leave `favicon` as null for now.
            *   Use the Supabase client library to insert the new tool record into your `AITools` table.

7.  **Favicon Handling (Post-Insertion):**
    *   Once a tool is successfully inserted (you get its new `id`), you can *optionally* trigger your existing `faviconService` logic immediately for that new tool `id` or URL.
    *   Alternatively, rely on your frontend's dynamic favicon retrieval to fetch it when the tool card is first displayed. Pre-fetching here makes the initial display faster. Update the Supabase record with the favicon URL once fetched.

8.  **Logging and Reporting:**
    *   Throughout the process, log key actions and outcomes:
        *   Flow start/end time.
        *   Sources checked.
        *   Number of candidate tools found initially.
        *   Number of duplicates filtered out.
        *   Number of tools verified as agentic.
        *   Number of tools successfully added to the database.
        *   Any errors encountered (API errors, parsing errors, DB errors).
    *   Optionally, send a summary report (e.g., via email or a Slack message) upon completion.

9.  **Maintenance and Refinement:**
    *   Periodically review the logs to ensure the process is working correctly.
    *   Update the list of target sources as needed.
    *   Refine the AI prompts for better accuracy in identification and extraction.
    *   Monitor Gemini API usage to stay within free tier limits or budget accordingly.
    *   Adapt to changes in the structure of source websites, which might break the AI's web search/analysis.

This detailed flow provides a robust framework for automating the discovery and integration of new agentic AI tools into your Aura application using AI capabilities. Remember to handle potential errors gracefully at each step.