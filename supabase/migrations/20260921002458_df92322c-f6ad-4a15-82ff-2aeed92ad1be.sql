CREATE TYPE public.presence_state AS ENUM ('online', 'idle', 'offline');
CREATE TYPE public.friendship_state AS ENUM ('pending', 'accepted', 'blocked', 'removed');
CREATE TYPE public.song_message_kind AS ENUM ('share', 'approval');
CREATE TYPE public.approval_state AS ENUM ('pending', 'accepted', 'denied', 'expired');

CREATE TABLE public.profiles (
  user_id uuid PRIMARY KEY,
  username text UNIQUE,
  display_name text NOT NULL DEFAULT 'Listener',
  avatar_path text,
  custom_status text NOT NULL DEFAULT '',
  selected_artists text[] NOT NULL DEFAULT '{}',
  genres text[] NOT NULL DEFAULT '{}',
  languages text[] NOT NULL DEFAULT '{}',
  onboarding_complete boolean NOT NULL DEFAULT false,
  device_migrated_at timestamptz,
  score bigint NOT NULL DEFAULT 0 CHECK (score >= 0),
  taste_score numeric(5,2) NOT NULL DEFAULT 100 CHECK (taste_score BETWEEN 0 AND 100),
  approval_total integer NOT NULL DEFAULT 0 CHECK (approval_total >= 0),
  approval_positive integer NOT NULL DEFAULT 0 CHECK (approval_positive >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.presence (
  user_id uuid PRIMARY KEY,
  state public.presence_state NOT NULL DEFAULT 'online',
  last_active_at timestamptz NOT NULL DEFAULT now(),
  heartbeat_at timestamptz NOT NULL DEFAULT now(),
  track_id text,
  track_title text,
  track_artist text,
  track_album text,
  track_image text,
  track_url text,
  track_duration integer,
  playback_started_at timestamptz,
  playback_position integer NOT NULL DEFAULT 0,
  is_playing boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.presence TO authenticated;
GRANT ALL ON public.presence TO service_role;
ALTER TABLE public.presence ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.daily_songs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  local_date date NOT NULL,
  timezone text NOT NULL,
  track_id text NOT NULL,
  track_title text NOT NULL,
  track_artist text NOT NULL,
  track_album text NOT NULL DEFAULT '',
  track_image text NOT NULL,
  track_url text NOT NULL,
  track_duration integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, local_date)
);
GRANT SELECT, INSERT ON public.daily_songs TO authenticated;
GRANT ALL ON public.daily_songs TO service_role;
ALTER TABLE public.daily_songs ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.listening_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL,
  track_id text NOT NULL,
  track_title text NOT NULL,
  track_artist text NOT NULL,
  track_image text NOT NULL,
  listened_seconds integer NOT NULL DEFAULT 0 CHECK (listened_seconds BETWEEN 0 AND 86400),
  played_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.listening_events TO authenticated;
GRANT ALL ON public.listening_events TO service_role;
ALTER TABLE public.listening_events ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.friendships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL,
  addressee_id uuid NOT NULL,
  state public.friendship_state NOT NULL DEFAULT 'pending',
  blocked_by uuid,
  streak_days integer NOT NULL DEFAULT 0 CHECK (streak_days >= 0),
  last_shared_on date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (requester_id <> addressee_id),
  CHECK (blocked_by IS NULL OR blocked_by IN (requester_id, addressee_id))
);
GRANT SELECT ON public.friendships TO authenticated;
GRANT ALL ON public.friendships TO service_role;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX friendships_pair_unique ON public.friendships (LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id));
CREATE INDEX friendships_requester_idx ON public.friendships(requester_id, state);
CREATE INDEX friendships_addressee_idx ON public.friendships(addressee_id, state);

CREATE TABLE public.song_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  friendship_id uuid NOT NULL REFERENCES public.friendships(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  recipient_id uuid NOT NULL,
  kind public.song_message_kind NOT NULL,
  approval_status public.approval_state,
  track_id text NOT NULL,
  track_title text NOT NULL,
  track_artist text NOT NULL,
  track_album text NOT NULL DEFAULT '',
  track_image text NOT NULL,
  track_url text NOT NULL,
  track_duration integer NOT NULL DEFAULT 0,
  expires_at timestamptz,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (sender_id <> recipient_id),
  CHECK ((kind = 'share' AND approval_status IS NULL AND expires_at IS NULL) OR (kind = 'approval' AND approval_status IS NOT NULL AND expires_at IS NOT NULL))
);
GRANT SELECT ON public.song_messages TO authenticated;
GRANT ALL ON public.song_messages TO service_role;
ALTER TABLE public.song_messages ENABLE ROW LEVEL SECURITY;
CREATE INDEX song_messages_participants_idx ON public.song_messages(recipient_id, sender_id, created_at DESC);
CREATE INDEX song_messages_expiry_idx ON public.song_messages(expires_at) WHERE approval_status = 'pending';

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER friendships_updated_at BEFORE UPDATE ON public.friendships FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER presence_updated_at BEFORE UPDATE ON public.presence FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.are_buds(first_user uuid, second_user uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.friendships WHERE state = 'accepted' AND ((requester_id = first_user AND addressee_id = second_user) OR (requester_id = second_user AND addressee_id = first_user)));
$$;
REVOKE ALL ON FUNCTION public.are_buds(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.are_buds(uuid, uuid) TO authenticated, service_role;

CREATE POLICY profiles_read ON public.profiles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.are_buds(user_id, auth.uid()));
CREATE POLICY profiles_create ON public.profiles FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND username IS NULL AND score = 0 AND taste_score = 100);
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid() AND score = (SELECT p.score FROM public.profiles p WHERE p.user_id = auth.uid()) AND taste_score = (SELECT p.taste_score FROM public.profiles p WHERE p.user_id = auth.uid()) AND approval_total = (SELECT p.approval_total FROM public.profiles p WHERE p.user_id = auth.uid()) AND approval_positive = (SELECT p.approval_positive FROM public.profiles p WHERE p.user_id = auth.uid()));

CREATE POLICY presence_read ON public.presence FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.are_buds(user_id, auth.uid()));
CREATE POLICY presence_create ON public.presence FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY presence_update ON public.presence FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY daily_songs_read ON public.daily_songs FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.are_buds(user_id, auth.uid()));
CREATE POLICY daily_songs_create ON public.daily_songs FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY listening_events_read ON public.listening_events FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.are_buds(user_id, auth.uid()));
CREATE POLICY listening_events_create ON public.listening_events FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY listening_events_update ON public.listening_events FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY friendships_read ON public.friendships FOR SELECT TO authenticated USING (auth.uid() IN (requester_id, addressee_id));
CREATE POLICY messages_read ON public.song_messages FOR SELECT TO authenticated USING (auth.uid() IN (sender_id, recipient_id));

CREATE OR REPLACE FUNCTION public.normalize_username(raw text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$ SELECT lower(trim(raw)); $$;
CREATE OR REPLACE FUNCTION public.username_is_valid(raw text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT public.normalize_username(raw) ~ '^[a-z0-9](?:[a-z0-9._]{1,18}[a-z0-9])$'
    AND public.normalize_username(raw) NOT IN ('admin','administrator','cadence','support','official','staff','moderator','root','system','help','api','www','null','undefined');
$$;
CREATE OR REPLACE FUNCTION public.claim_username(requested text) RETURNS public.profiles LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE normalized text; claimed public.profiles;
BEGIN
  normalized := public.normalize_username(requested);
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT public.username_is_valid(normalized) THEN RAISE EXCEPTION 'Username must be 3-20 characters using letters, numbers, dots, or underscores'; END IF;
  INSERT INTO public.profiles(user_id, username) VALUES (auth.uid(), normalized)
  ON CONFLICT (user_id) DO UPDATE SET username = EXCLUDED.username, updated_at = now();
  SELECT * INTO claimed FROM public.profiles WHERE user_id = auth.uid();
  RETURN claimed;
EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'Username is already taken';
END;
$$;
REVOKE ALL ON FUNCTION public.claim_username(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_username(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.find_profiles(search_term text) RETURNS TABLE(user_id uuid, username text, display_name text, avatar_path text, custom_status text, score bigint, taste_score numeric) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.user_id, p.username, p.display_name, p.avatar_path, p.custom_status, p.score, p.taste_score
  FROM public.profiles p WHERE p.username IS NOT NULL AND p.user_id <> auth.uid() AND p.username LIKE public.normalize_username(search_term) || '%' ORDER BY p.username LIMIT 12;
$$;
REVOKE ALL ON FUNCTION public.find_profiles(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.find_profiles(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.request_bud(target uuid) RETURNS public.friendships LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE row_value public.friendships;
BEGIN
 IF auth.uid() IS NULL OR target = auth.uid() THEN RAISE EXCEPTION 'Invalid bud request'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = target) THEN RAISE EXCEPTION 'Profile not found'; END IF;
 INSERT INTO public.friendships(requester_id, addressee_id) VALUES(auth.uid(), target) RETURNING * INTO row_value;
 RETURN row_value;
EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'A relationship already exists';
END;
$$;
CREATE OR REPLACE FUNCTION public.respond_bud(friendship uuid, decision text) RETURNS public.friendships LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE row_value public.friendships;
BEGIN
 IF decision NOT IN ('accepted','removed','blocked') THEN RAISE EXCEPTION 'Invalid decision'; END IF;
 UPDATE public.friendships SET state = decision::public.friendship_state, blocked_by = CASE WHEN decision = 'blocked' THEN auth.uid() ELSE NULL END
 WHERE id = friendship AND auth.uid() IN (requester_id, addressee_id) AND (decision <> 'accepted' OR (addressee_id = auth.uid() AND state = 'pending')) RETURNING * INTO row_value;
 IF row_value.id IS NULL THEN RAISE EXCEPTION 'Relationship not found'; END IF;
 RETURN row_value;
END;
$$;
REVOKE ALL ON FUNCTION public.request_bud(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.respond_bud(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_bud(uuid), public.respond_bud(uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.send_song(target uuid, message_kind public.song_message_kind, song jsonb) RETURNS public.song_messages LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE friendship public.friendships; row_value public.song_messages; multiplier integer;
BEGIN
 SELECT * INTO friendship FROM public.friendships WHERE state = 'accepted' AND ((requester_id = auth.uid() AND addressee_id = target) OR (requester_id = target AND addressee_id = auth.uid()));
 IF friendship.id IS NULL THEN RAISE EXCEPTION 'Only buds can receive songs'; END IF;
 IF COALESCE(song->>'id','') = '' OR COALESCE(song->>'title','') = '' OR COALESCE(song->>'url','') = '' THEN RAISE EXCEPTION 'Invalid song'; END IF;
 INSERT INTO public.song_messages(friendship_id,sender_id,recipient_id,kind,approval_status,track_id,track_title,track_artist,track_album,track_image,track_url,track_duration,expires_at)
 VALUES(friendship.id,auth.uid(),target,message_kind,CASE WHEN message_kind='approval' THEN 'pending'::public.approval_state ELSE NULL END,song->>'id',song->>'title',COALESCE(song->>'artist',''),COALESCE(song->>'album',''),COALESCE(song->>'image',''),song->>'url',COALESCE((song->>'duration')::integer,0),CASE WHEN message_kind='approval' THEN now()+interval '3 days' ELSE NULL END) RETURNING * INTO row_value;
 multiplier := GREATEST(1, 1 + friendship.streak_days / 7);
 UPDATE public.profiles SET score = score + CASE WHEN message_kind='approval' THEN 250*multiplier ELSE 50*multiplier END WHERE user_id=auth.uid();
 UPDATE public.friendships SET streak_days = CASE WHEN last_shared_on = current_date - 1 THEN streak_days + 1 WHEN last_shared_on = current_date THEN streak_days ELSE 1 END, last_shared_on=current_date WHERE id=friendship.id;
 RETURN row_value;
END;
$$;
CREATE OR REPLACE FUNCTION public.decide_approval(message uuid, decision text) RETURNS public.song_messages LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE row_value public.song_messages; new_total integer; new_positive integer; sender uuid;
BEGIN
 IF decision NOT IN ('accepted','denied') THEN RAISE EXCEPTION 'Invalid decision'; END IF;
 UPDATE public.song_messages SET approval_status = CASE WHEN expires_at <= now() THEN 'expired'::public.approval_state ELSE decision::public.approval_state END, decided_at=now()
 WHERE id=message AND recipient_id=auth.uid() AND kind='approval' AND approval_status='pending' RETURNING * INTO row_value;
 IF row_value.id IS NULL THEN RAISE EXCEPTION 'Approval is no longer available'; END IF;
 IF row_value.approval_status='expired' THEN RETURN row_value; END IF;
 sender := row_value.sender_id;
 UPDATE public.profiles SET approval_total=approval_total+1, approval_positive=approval_positive+CASE WHEN decision='accepted' THEN 1 ELSE 0 END, score=score+CASE WHEN decision='accepted' THEN 500 ELSE 100 END WHERE user_id=auth.uid();
 UPDATE public.profiles SET approval_total=approval_total+1, approval_positive=approval_positive+CASE WHEN decision='accepted' THEN 1 ELSE 0 END WHERE user_id=sender RETURNING approval_total,approval_positive INTO new_total,new_positive;
 UPDATE public.profiles SET taste_score=ROUND((GREATEST(0,LEAST(100,100 - (new_total-new_positive)*1.25 + new_positive*0.08)))::numeric,2), score=score+CASE WHEN decision='accepted' THEN 750 ELSE 25 END WHERE user_id=sender;
 RETURN row_value;
END;
$$;
REVOKE ALL ON FUNCTION public.send_song(uuid,public.song_message_kind,jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.decide_approval(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.send_song(uuid,public.song_message_kind,jsonb), public.decide_approval(uuid,text) TO authenticated;

CREATE POLICY avatars_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id='avatars' AND (owner_id=auth.uid()::text OR public.are_buds((storage.foldername(name))[1]::uuid,auth.uid())));
CREATE POLICY avatars_create ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='avatars' AND (storage.foldername(name))[1]=auth.uid()::text);
CREATE POLICY avatars_update ON storage.objects FOR UPDATE TO authenticated USING (bucket_id='avatars' AND (storage.foldername(name))[1]=auth.uid()::text) WITH CHECK (bucket_id='avatars' AND (storage.foldername(name))[1]=auth.uid()::text);
CREATE POLICY avatars_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id='avatars' AND (storage.foldername(name))[1]=auth.uid()::text);

ALTER PUBLICATION supabase_realtime ADD TABLE public.presence;
ALTER PUBLICATION supabase_realtime ADD TABLE public.friendships;
ALTER PUBLICATION supabase_realtime ADD TABLE public.song_messages;