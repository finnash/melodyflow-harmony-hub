REVOKE EXECUTE ON FUNCTION public.record_song_link_view(text) FROM anon, authenticated, public;
GRANT EXECUTE ON FUNCTION public.record_song_link_view(text) TO service_role;