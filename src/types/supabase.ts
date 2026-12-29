export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      ai_tools: {
        Row: {
          id: string
          kind: 'app' | 'mcp' | 'skill' | 'site'
          name: string
          description: string
          url: string | null
          category: string
          tags: string[]
          pricing: string | null
          author: string | null
          format: 'Prompt' | 'Skill' | null
          prompt: string | null
          slug: string | null
          address: string | null
          command: string | null
          sign_in: string | null
          token_url: string | null
          price_note: string | null
          student_offer: string | null
          source_url: string | null
          checked_at: string | null
          image: string | null
          features: string[] | null
          favicon: string | null
          is_favorite: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          kind?: 'app' | 'mcp' | 'skill' | 'site'
          name: string
          description: string
          url?: string | null
          category: string
          tags: string[]
          pricing?: string | null
          author?: string | null
          format?: 'Prompt' | 'Skill' | null
          prompt?: string | null
          slug?: string | null
          address?: string | null
          command?: string | null
          sign_in?: string | null
          token_url?: string | null
          price_note?: string | null
          student_offer?: string | null
          source_url?: string | null
          checked_at?: string | null
          image?: string | null
          features?: string[] | null
          favicon?: string | null
          is_favorite?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          kind?: 'app' | 'mcp' | 'skill' | 'site'
          name?: string
          description?: string
          url?: string | null
          category?: string
          tags?: string[]
          pricing?: string | null
          author?: string | null
          format?: 'Prompt' | 'Skill' | null
          prompt?: string | null
          slug?: string | null
          address?: string | null
          command?: string | null
          sign_in?: string | null
          token_url?: string | null
          price_note?: string | null
          student_offer?: string | null
          source_url?: string | null
          checked_at?: string | null
          image?: string | null
          features?: string[] | null
          favicon?: string | null
          is_favorite?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_tool_updates: {
        Row: {
          tool_id: string
          note: string | null
          requested_at: string
        }
        Insert: {
          tool_id: string
          note?: string | null
          requested_at?: string
        }
        Update: {
          tool_id?: string
          note?: string | null
          requested_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_tool_updates_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: true
            referencedRelation: "ai_tools"
            referencedColumns: ["id"]
          }
        ]
      }
      bookmarks: {
        Row: {
          id: string
          user_id: string
          tool_id: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          tool_id: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          tool_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookmarks_tool_id_fkey"
            columns: ["tool_id"]
            referencedRelation: "ai_tools"
            referencedColumns: ["id"]
          }
        ]
      }
      profiles: {
        Row: {
          id: string
          email: string
          role: 'user' | 'admin'
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id: string
          email: string
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          email?: string
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey"
            columns: ["id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}
