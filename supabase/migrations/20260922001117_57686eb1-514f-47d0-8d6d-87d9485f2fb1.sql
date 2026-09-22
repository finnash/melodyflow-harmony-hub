CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

CREATE OR REPLACE FUNCTION private.are_buds(first_user uuid, second_user uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, private AS $$
  SELECT EXISTS (SELECT 1 FROM public.friendships WHERE state = 'accepted' AND ((requester_id = first_user AND addressee_id = second_user) OR (requester_id = second_user AND addressee_id = first_user)));
$$;
REVOKE ALL ON FUNCTION private.are_buds(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.are_buds(uuid, uuid) TO authenticated, service_role;

DROP POLICY profiles_read ON public.profiles;
DROP POLICY presence_read ON public.presence;
DROP POLICY daily_songs_read ON public.daily_songs;
DROP POLICY listening_events_read ON public.listening_events;
DROP POLICY avatars_read ON storage.objects;
CREATE POLICY profiles_read ON public.profiles FOR SELECT TO authenticated USING (user_id = auth.uid() OR private.are_buds(user_id, auth.uid()));
CREATE POLICY presence_read ON public.presence FOR SELECT TO authenticated USING (user_id = auth.uid() OR private.are_buds(user_id, auth.uid()));
CREATE POLICY daily_songs_read ON public.daily_songs FOR SELECT TO authenticated USING (user_id = auth.uid() OR private.are_buds(user_id, auth.uid()));
CREATE POLICY listening_events_read ON public.listening_events FOR SELECT TO authenticated USING (user_id = auth.uid() OR private.are_buds(user_id, auth.uid()));
CREATE POLICY avatars_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id='avatars' AND (owner_id=auth.uid()::text OR private.are_buds((storage.foldername(name))[1]::uuid,auth.uid())));

REVOKE ALL ON FUNCTION public.are_buds(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_username(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.find_profiles(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.request_bud(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.respond_bud(uuid,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.send_song(uuid,public.song_message_kind,jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.decide_approval(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.are_buds(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.claim_username(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.find_profiles(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.request_bud(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.respond_bud(uuid,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.send_song(uuid,public.song_message_kind,jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.decide_approval(uuid,text) TO service_role;

DROP FUNCTION public.are_buds(uuid, uuid);