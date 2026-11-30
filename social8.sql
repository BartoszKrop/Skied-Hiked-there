-- social8: odświeżanie na żywo (Supabase Realtime) dla wyjazdów, wyjść, czatu wyjść, znajomych i zaproszeń.
-- Uruchom w Supabase (SQL Editor). Idempotentne. Dostęp do zmian nadal podlega RLS (każdy dostaje tylko to, co może czytać).
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['notifications','friend_requests','trip_invites','shared_trips','outings','outing_members','outing_messages'] loop
      if to_regclass('public.' || t) is not null
         and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;
