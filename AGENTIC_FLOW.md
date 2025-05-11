# Agentic Flow: Aura Tool Discovery & Integration

This document explains the implementation of the automated agentic tool discovery and integration system for the Aura application.

## Overview

The system automatically discovers newly released agentic AI tools from specified web sources each week, extracts relevant information, and adds them to the Aura Supabase database, avoiding duplicates.

## Core Technologies

- **Scheduling:** GitHub Actions scheduled workflow (runs weekly)
- **AI Model:** Google Gemini 1.5 Pro for web searching, content analysis, and data extraction
- **Database:** Supabase PostgreSQL database
- **Execution Environment:** Node.js script running in GitHub Actions

## Implementation Details

### 1. Directory Structure

```
├── .github/
│   └── workflows/
│       └── discover-tools.yml    # GitHub Actions workflow for weekly execution
├── scripts/
│   └── standaloneDiscovery.js    # Standalone script for tool discovery
├── src/
│   ├── config/
│   │   └── sources.ts            # Configuration for source websites
│   ├── lib/
│   │   └── gemini.ts             # Wrapper for Gemini API interactions
│   └── services/
│       └── toolDiscoveryService.ts # Service for tool discovery and integration
```

### 2. Workflow

1. **Trigger:** The process is initiated automatically once a week by GitHub Actions.
2. **Initialization:** The script loads necessary configurations and environment variables.
3. **Candidate Tool Identification:** The system iterates through each target source URL and uses Gemini to search for new agentic tools.
4. **Duplicate Filtering:** The system compares the URLs of candidate tools against existing tools in the database.
5. **Agentic Verification & Data Extraction:** For each potential new tool, Gemini analyzes the content to verify if it's truly agentic and extracts structured data.
6. **Database Insertion:** Verified agentic tools are added to the Supabase database.
7. **Favicon Handling:** The system updates the favicon URL for each new tool.

### 3. Configuration

The system is configured through environment variables:

- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service role key (for admin operations)
- `GEMINI_API_KEY`: Google Gemini API key

### 4. Running the System

#### Automatic Execution

The system runs automatically every Monday at 9:00 AM UTC through GitHub Actions.

#### Manual Execution

You can manually trigger the workflow in GitHub Actions or run the script locally:

```bash
npm run discover
```

## Error Handling and Resilience

The system includes several error handling mechanisms:

1. **Rate Limiting:** Implements exponential backoff and retry logic for Gemini API rate limits.
2. **Duplicate Prevention:** Checks for duplicates before adding new tools.
3. **Validation:** Validates required fields before adding tools to the database.
4. **Logging:** Comprehensive logging for debugging and monitoring.

## Maintenance

### Regular Tasks

1. **Review Logs:** Check GitHub Actions logs weekly to ensure the process is working correctly.
2. **Update Sources:** Periodically update the source list in `src/config/sources.ts`.
3. **Refine Prompts:** Adjust the Gemini prompts for better accuracy.

### Troubleshooting

If the system fails:

1. Check GitHub Actions logs for error messages.
2. Verify that all environment variables are set correctly.
3. Check Gemini API quota and limits.
4. Verify Supabase database connectivity.

## Future Improvements

1. **Enhanced Filtering:** Implement more sophisticated duplicate detection.
2. **Content Analysis:** Deeper analysis of tool capabilities.
3. **Notification System:** Add email or Slack notifications for new tools.
4. **User Feedback Loop:** Allow users to suggest corrections for AI-extracted data.
