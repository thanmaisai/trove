# Optimized API Pipeline for Agentic Tool Discovery

This document explains the optimized API pipeline for the Aura application's agentic tool discovery system.

## Overview

The optimized API pipeline automatically discovers newly released agentic AI tools from specified web sources, extracts relevant information, and adds them to the Supabase database. It includes advanced error handling, rate limiting, caching, and performance optimizations to ensure reliable operation even with API rate limits.

## Key Improvements

1. **Advanced Rate Limiting**
   - Intelligent throttling of API requests
   - Automatic retry with exponential backoff
   - Extraction of retry delay information from error responses
   - Model fallback mechanism when primary models are unavailable

2. **Caching System**
   - LRU (Least Recently Used) cache for API responses
   - Configurable TTL (Time To Live) for cached items
   - Cache invalidation patterns for specific queries

3. **Concurrency Control**
   - Limited parallel processing of sources and verifications
   - Batch processing to avoid overwhelming APIs
   - Configurable concurrency limits

4. **Error Resilience**
   - Comprehensive error handling and recovery
   - Detailed error logging and reporting
   - Graceful degradation with fallback options

5. **Mock Mode**
   - Complete testing capability without API calls
   - Realistic mock data for development and testing
   - Command-line and environment variable configuration

6. **Performance Optimization**
   - Efficient database queries with proper indexing
   - Minimized redundant API calls
   - Optimized JSON parsing and validation

## Directory Structure

```
src/
  ├── lib/
  │   ├── optimizedGemini.ts    # Optimized Gemini API client
  │   └── optimizedSupabase.ts  # Optimized Supabase client
  └── services/
      └── optimizedToolDiscoveryService.ts  # Optimized tool discovery service
scripts/
  └── optimizedDiscovery.js     # Standalone optimized discovery script
```

## Configuration

The system is configured through environment variables and command-line arguments:

### Environment Variables

- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service role key (for admin operations)
- `GEMINI_API_KEY`: Google Gemini API key
- `MAX_SOURCES`: Maximum number of sources to process (default: 3)
- `USE_MOCK_DATA`: Set to 'true' to use mock data instead of making API calls
- `SKIP_API_CALLS`: Set to 'true' to skip all API calls (for testing)

### Command-Line Arguments

- `--all-sources`: Process all available sources
- `--skip-duplicate-check`: Skip checking for duplicates in the database
- `--mock`: Use mock data instead of making API calls
- `--strict-dupes`: Enable strict duplicate detection with detailed logging

## Running the System

### Using NPM Scripts

```bash
# Run the optimized discovery script
npm run discover:optimized

# Run with mock data (no API calls)
npm run discover:optimized:mock

# Process only one source
npm run discover:optimized:limited

# Process all sources
npm run discover:optimized:all

# Run with strict duplicate detection
npm run discover:optimized:strict

# Process all sources with strict duplicate detection
npm run discover:optimized:strict-all
```

### Direct Script Execution

```bash
# Run with default settings
node scripts/optimizedDiscovery.js

# Run with mock data
USE_MOCK_DATA=true node scripts/optimizedDiscovery.js

# Process all sources and skip duplicate check
node scripts/optimizedDiscovery.js --all-sources --skip-duplicate-check

# Run with strict duplicate detection
node scripts/optimizedDiscovery.js --strict-dupes

# Process all sources with strict duplicate detection
node scripts/optimizedDiscovery.js --all-sources --strict-dupes
```

## Implementation Details

### Optimized Gemini Client

The `optimizedGemini.ts` module provides:

- Intelligent model selection based on task requirements
- Automatic fallback to alternative models
- Response caching to minimize API calls
- Throttled requests to respect rate limits
- Comprehensive error handling with retries

### Optimized Supabase Client

The `optimizedSupabase.ts` module provides:

- Separate clients for different permission levels
- Query caching for frequently accessed data
- Automatic retries for transient errors
- Batch operations for improved performance
- Comprehensive error handling

### Optimized Tool Discovery Service

The `optimizedToolDiscoveryService.ts` module provides:

- Concurrent processing of multiple sources
- Batch processing of verification tasks
- Efficient duplicate detection
- Comprehensive error tracking and reporting
- Detailed progress logging

## Strict Duplicate Detection

The system includes a sophisticated duplicate detection mechanism to ensure no duplicate tools are added to the database:

1. **Multi-level Comparison**
   - URL normalization and exact matching
   - Domain and path comparison
   - Name similarity using Levenshtein distance
   - Description similarity for additional verification
   - Multiple weak signals combined for stronger detection

2. **Configurable Thresholds**
   - Adjustable similarity thresholds for name and description matching
   - Strict mode for maximum duplicate detection
   - Detailed logging of duplicate detection reasoning

3. **Three-stage Filtering**
   - Initial filtering against all existing tools
   - Batch-level duplicate detection
   - Final pre-insertion verification against recent additions

4. **Command-line Control**
   - `--strict-dupes` flag for maximum duplicate detection
   - Detailed logging of duplicate detection reasoning
   - Configurable thresholds via environment variables

## Error Handling and Resilience

The system includes several error handling mechanisms:

1. **API Rate Limiting**
   - Automatic detection of rate limit errors
   - Extraction of retry delay information from error responses
   - Exponential backoff with jitter for retries
   - Fallback to mock data when rate limits are exhausted

2. **Network Errors**
   - Automatic retry for transient network errors
   - Configurable timeout and retry limits
   - Detailed error logging for troubleshooting

3. **Data Validation**
   - Comprehensive validation of API responses
   - Fallback mechanisms for incomplete or invalid data
   - Detailed validation error reporting

4. **Database Errors**
   - Transaction-based operations for data consistency
   - Automatic retry for transient database errors
   - Fallback to local storage when database is unavailable

## Performance Considerations

The system is optimized for performance in several ways:

1. **Minimized API Calls**
   - Response caching to avoid redundant calls
   - Batch processing to reduce request overhead
   - Efficient query parameters to minimize data transfer

2. **Concurrent Processing**
   - Parallel processing of independent tasks
   - Controlled concurrency to avoid overwhelming APIs
   - Efficient resource utilization

3. **Memory Efficiency**
   - LRU cache to limit memory usage
   - Stream processing for large datasets
   - Efficient data structures for lookups and comparisons

## Future Enhancements

Potential future enhancements include:

1. **Advanced Scheduling**
   - Dynamic scheduling based on API availability
   - Intelligent retry strategies based on error patterns
   - Priority-based queue for critical operations

2. **Enhanced Caching**
   - Distributed cache for multi-instance deployments
   - Persistent cache for cross-session optimization
   - Predictive caching for frequently accessed data

3. **Machine Learning Integration**
   - Automated classification of agentic tools
   - Intelligent extraction of tool features
   - Anomaly detection for suspicious tools

4. **Monitoring and Analytics**
   - Real-time monitoring of pipeline performance
   - Detailed analytics on discovery patterns
   - Automated alerting for critical issues
