CREATE TABLE public.song_link_views (track_id text PRIMARY KEY, views bigint NOT NULL DEFAULT 0, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.song_link_views TO anon, authenticated;
GRANT ALL ON public.song_link_views TO service_role;
ALTER TABLE public.song_link_views ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read song link view counts" ON public.song_link_views FOR SELECT TO anon, authenticated USING (true);
CREATE OR REPLACE FUNCTION public.record_song_link_view(_track_id text) RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v bigint;
BEGIN
  IF _track_id IS NULL OR length(_track_id) < 1 OR length(_track_id) > 64 OR _track_id !~ '^[A-Za-z0-9_-]+$' THEN RAISE EXCEPTION 'invalid track'; END IF;
  INSERT INTO public.song_link_views(track_id, views) VALUES (_track_id, 1)
  ON CONFLICT (track_id) DO UPDATE SET views = song_link_views.views + 1, updated_at = now()
  RETURNING views INTO v;
  RETURN v;
END $$;
REVOKE ALL ON FUNCTION public.record_song_link_view(text) FROM public;
GRANT EXECUTE ON FUNCTION public.record_song_link_view(text) TO anon, authenticated;