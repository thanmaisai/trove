-- Lists start with the newest entries, for a whole kind and for one category of it
CREATE INDEX idx_ai_tools_newest_by_kind ON public.ai_tools (kind, created_at DESC, id DESC);
CREATE INDEX idx_ai_tools_newest_by_category ON public.ai_tools (kind, category, created_at DESC, id DESC);
