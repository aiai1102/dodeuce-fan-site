BEGIN;

CREATE TABLE public.news (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 160),
  url text NOT NULL UNIQUE CHECK (char_length(url) <= 2048 AND url ~ '^https://[^/?#[:space:]@]+([/?#][^[:space:]]*)?$'),
  source_name text NOT NULL CHECK (char_length(btrim(source_name)) BETWEEN 1 AND 80),
  published_at date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX news_published_at_idx ON public.news (published_at DESC, created_at DESC);
ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.news FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.news TO anon, authenticated;
GRANT INSERT, DELETE ON TABLE public.news TO authenticated;

CREATE POLICY news_read ON public.news FOR SELECT TO anon, authenticated USING (true);
-- app_metadata is maintained by the Auth administrator, not the signed-in user.
CREATE POLICY news_insert_admin ON public.news FOR INSERT TO authenticated
  WITH CHECK (((SELECT auth.jwt()) -> 'app_metadata' -> 'dodeuce_news_admin') = 'true'::jsonb);
CREATE POLICY news_delete_admin ON public.news FOR DELETE TO authenticated
  USING (((SELECT auth.jwt()) -> 'app_metadata' -> 'dodeuce_news_admin') = 'true'::jsonb);

COMMIT;
