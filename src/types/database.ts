import type { AITool, Kind, Suggestion } from '@/types';
import type { Database as Tables } from '@/types/supabase';

/** What entries can be filtered by. See private.tool_conditions in supabase/schema.sql. */
export type ToolConditions = {
  kind?: Kind;
  category?: string;
  search?: string;
  favorites?: true;
  needs_update?: true;
  /** Websites too, which are no part of the directory. */
  everything?: true;
  sort?: 'newest';
  prices?: string[];
  student?: true;
  runs?: string;
  account?: true;
  format?: string;
};

type SuggestionRow = Pick<Suggestion, keyof Suggestion> & {
  url: string;
  score: number;
  status: 'waiting' | 'added' | 'skipped';
  found_at: string;
  reviewed_at: string | null;
};

/** The weekly job adds the rows, and review_suggestions changes them. */
type NewTables = {
  tool_suggestions: { Row: SuggestionRow; Insert: never; Update: never; Relationships: [] };
};

type Functions = {
  review_suggestions: { Args: { add_ids: string[]; skip_ids: string[] }; Returns: number };
  search_tools: {
    Args: { query?: ToolConditions; after_value?: string; after_id?: string; page_size?: number };
    Returns: AITool[];
  };
  count_tools: { Args: { query?: ToolConditions }; Returns: { kind: Kind; total: number }[] };
  tool_facets: {
    Args: { for_kind: Kind };
    Returns: {
      category: string | null;
      pricing: string | null;
      format: AITool['format'];
      student_offer: string | null;
      address: string | null;
      command: string | null;
      sign_in: string | null;
      total: number;
    }[];
  };
};

/** The tables, and the functions that search them. */
export type Database = Omit<Tables, 'public'> & {
  public: Omit<Tables['public'], 'Functions' | 'Tables'> & {
    Tables: Tables['public']['Tables'] & NewTables;
    Functions: Functions;
  };
};
