-- Mniejszy transfer: profile obserwowanych w jednym zapytaniu, dane tylko gdy się zmieniły. Po social2.sql. Idempotentny.
-- have = {"nick": "skrót danych, które aplikacja już ma" albo ""}
-- wynik = {"nick": {"h": skrót}} gdy bez zmian, {"nick": {"h": skrót, "d": profil}} gdy nowe; niewidocznych kont brak.
-- Uprawnienia sprawdza get_friend_profile (to samo, co widać bez tej funkcji).
create or replace function public.get_friend_profiles(have jsonb) returns jsonb
language plpgsql set search_path = public as $$
declare r record; d jsonb; h text; res jsonb := '{}'::jsonb;
begin
  for r in select key, value from jsonb_each_text(have) limit 500 loop
    d := public.get_friend_profile(r.key);
    if d is null then continue; end if;
    h := md5(d::text);
    res := res || jsonb_build_object(r.key,
      case when h = r.value then jsonb_build_object('h', h) else jsonb_build_object('h', h, 'd', d) end);
  end loop;
  return res;
end $$;
grant execute on function public.get_friend_profiles(jsonb) to anon, authenticated;
