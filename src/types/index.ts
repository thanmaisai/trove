import type { Cursor } from '@/lib/paging';

/** A "site" is any website. It shows among the developer's favorites only. */
export type Kind = 'app' | 'mcp' | 'skill' | 'site';
export type SkillFormat = 'Prompt' | 'Skill';

/** One entry of the directory. The kind decides which of the optional fields are filled in. */
export interface AITool {
  id: string;
  kind: Kind;
  name: string;
  description: string;
  url?: string | null; // Prompts have none
  category: string;
  tags: string[];
  image?: string | null;
  features?: string[] | null;
  favicon?: string | null; // Address of a logo, or of the website whose icon to use
  /** One of the developer's favorites. */
  is_favorite?: boolean;
  created_at?: string;
  updated_at?: string;

  /** Apps: how it is sold, and what is known about the price. */
  pricing?: string | null;
  price_note?: string | null;
  student_offer?: string | null;

  /** MCP servers and installable skills: who makes it. */
  author?: string | null;
  /** MCP servers: the name in setup commands, and either an address (online) or a command (on your computer). */
  slug?: string | null;
  address?: string | null;
  /** Installable skills have a command as well. */
  command?: string | null;
  /** The account an MCP server needs, for example "your GitHub account". */
  sign_in?: string | null;
  /** Page to create a token on, for servers that cannot sign people in from Claude Code and Cursor. */
  token_url?: string | null;

  /** Skills: a prompt to copy, or a skill to install. */
  format?: SkillFormat | null;
  prompt?: string | null;

  /** The official page this entry was last compared with, and when. */
  source_url?: string | null;
  checked_at?: string | null;
  /** What the weekly check found. Empty until the first one. */
  safety?: SafetyCheck | null;
}

/** See the table tool_checks in supabase/schema.sql. */
export interface SafetyCheck {
  scanned_at: string;
  /** The known maker that the link belongs to. Empty when nobody confirmed who is behind it. */
  maker: string | null;
  /** Skills: whether scripts come with it. Empty when the files could not be read. */
  has_scripts: boolean | null;
  warnings: string[];
  /** Its files are not the ones that the admin approved. */
  changed: boolean;
  /** How many checks in a row could not reach the link. */
  failures: number;
}

/** An entry as the admin sees it. `update` is filled in while the entry still needs details. */
export interface AdminTool extends AITool {
  update: { note: string | null; requested_at: string } | null;
}

/** How much the weekly job trusts what it found. */
export type Verdict = 'official' | 'good' | 'check';

/** An entry that the weekly job found and that waits for the admin. */
export interface Suggestion {
  id: string;
  /** The entry as it would be added. */
  tool: Omit<AITool, 'id'>;
  verdict: Verdict;
  /** Why it was suggested, for example "65K stars on GitHub". */
  signals: string[];
  warnings: string[];
}

export type ReportReason = 'link' | 'price' | 'setup' | 'unsafe' | 'other';

/** What a visitor says is wrong with an entry. */
export interface Report {
  id: string;
  reason: ReportReason;
  note: string | null;
  sent_at: string;
  tool: AITool;
}

/** The lists that the admin can choose from. */
export type AdminView = 'all' | 'update' | 'favorites';

export interface AdminToolsPage {
  tools: AdminTool[];
  /** Where the next page starts, or null after the last one. */
  next: Cursor | null;
  /** How many entries each view holds. Only on the first page. */
  counts?: Record<AdminView, number>;
}
