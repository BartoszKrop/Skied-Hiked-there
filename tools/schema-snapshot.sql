-- Zrzut struktury tabel z Supabase (30.11.2026), tylko do wglądu: NIE do uruchamiania.
-- Zawiera same tabele, bez funkcji (RPC), polityk RLS i uprawnień; te są w plikach social*.sql
-- (oraz trips.sql / trips2.sql, których brakuje w repo). Odśwież po większych zmianach bazy.

CREATE TABLE public.profiles (
  user_id uuid NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  username text,
  is_public boolean NOT NULL DEFAULT true,
  show_notes boolean NOT NULL DEFAULT true,
  CONSTRAINT profiles_pkey PRIMARY KEY (user_id),
  CONSTRAINT profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.admins (
  user_id uuid NOT NULL,
  CONSTRAINT admins_pkey PRIMARY KEY (user_id)
);
CREATE TABLE public.suggestions (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  user_id uuid NOT NULL,
  username text,
  mode text,
  name text NOT NULL,
  country text,
  note text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT suggestions_pkey PRIMARY KEY (id)
);
CREATE TABLE public.extra_places (
  id text NOT NULL,
  mode text NOT NULL,
  data jsonb NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT extra_places_pkey PRIMARY KEY (id)
);
CREATE TABLE public.opinion_likes (
  author uuid NOT NULL,
  place_id text NOT NULL,
  mode text NOT NULL,
  liker uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT opinion_likes_pkey PRIMARY KEY (author, place_id, mode, liker)
);
CREATE TABLE public.shared_trips (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  owner uuid NOT NULL,
  owner_name text,
  members text[] NOT NULL DEFAULT '{}'::text[], -- w zrzucie typ był podany jako ARRAY; z kodu i domyślnej wartości: text[]
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  invite text NOT NULL DEFAULT substr(replace((gen_random_uuid())::text, '-'::text, ''::text), 1, 12),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT shared_trips_pkey PRIMARY KEY (id),
  CONSTRAINT shared_trips_owner_fkey FOREIGN KEY (owner) REFERENCES auth.users(id)
);
CREATE TABLE public.friend_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  from_uid uuid NOT NULL,
  from_name text NOT NULL,
  to_name text NOT NULL,
  status text NOT NULL DEFAULT 'pending'::text CHECK (status = ANY (ARRAY['pending'::text, 'accepted'::text, 'declined'::text])),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT friend_requests_pkey PRIMARY KEY (id),
  CONSTRAINT friend_requests_from_uid_fkey FOREIGN KEY (from_uid) REFERENCES auth.users(id)
);
CREATE TABLE public.trip_invites (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  trip_id uuid NOT NULL,
  trip_name text NOT NULL DEFAULT ''::text,
  from_name text NOT NULL,
  to_name text NOT NULL,
  status text NOT NULL DEFAULT 'pending'::text CHECK (status = ANY (ARRAY['pending'::text, 'accepted'::text, 'declined'::text])),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT trip_invites_pkey PRIMARY KEY (id),
  CONSTRAINT trip_invites_trip_id_fkey FOREIGN KEY (trip_id) REFERENCES public.shared_trips(id)
);
CREATE TABLE public.notifications (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL,
  ref text,
  text text NOT NULL,
  read boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT notifications_pkey PRIMARY KEY (id),
  CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.hike_opinion_likes (
  author uuid NOT NULL,
  place_id text NOT NULL,
  hike integer NOT NULL,
  liker uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT hike_opinion_likes_pkey PRIMARY KEY (author, place_id, hike, liker)
);
CREATE TABLE public.outings (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  owner uuid NOT NULL,
  owner_name text NOT NULL,
  place_id text NOT NULL,
  mode text NOT NULL CHECK (mode = ANY (ARRAY['w'::text, 's'::text])),
  day date NOT NULL,
  descr text NOT NULL DEFAULT ''::text,
  lim integer NOT NULL DEFAULT 6 CHECK (lim >= 2 AND lim <= 50),
  join_mode text NOT NULL DEFAULT 'open'::text CHECK (join_mode = ANY (ARRAY['open'::text, 'approval'::text])),
  trip_id text,
  trip_day text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  hike text,
  CONSTRAINT outings_pkey PRIMARY KEY (id),
  CONSTRAINT outings_owner_fkey FOREIGN KEY (owner) REFERENCES auth.users(id)
);
CREATE TABLE public.outing_members (
  outing_id uuid NOT NULL,
  user_id uuid NOT NULL,
  username text NOT NULL,
  status text NOT NULL CHECK (status = ANY (ARRAY['joined'::text, 'requested'::text])),
  msg text NOT NULL DEFAULT ''::text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT outing_members_pkey PRIMARY KEY (outing_id, user_id),
  CONSTRAINT outing_members_outing_id_fkey FOREIGN KEY (outing_id) REFERENCES public.outings(id),
  CONSTRAINT outing_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
CREATE TABLE public.outing_meet (
  outing_id uuid NOT NULL,
  meet text NOT NULL DEFAULT ''::text,
  CONSTRAINT outing_meet_pkey PRIMARY KEY (outing_id),
  CONSTRAINT outing_meet_outing_id_fkey FOREIGN KEY (outing_id) REFERENCES public.outings(id)
);
CREATE TABLE public.outing_messages (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  outing_id uuid NOT NULL,
  user_id uuid NOT NULL,
  username text NOT NULL,
  txt text NOT NULL CHECK (char_length(txt) >= 1 AND char_length(txt) <= 500),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT outing_messages_pkey PRIMARY KEY (id),
  CONSTRAINT outing_messages_outing_id_fkey FOREIGN KEY (outing_id) REFERENCES public.outings(id),
  CONSTRAINT outing_messages_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);
