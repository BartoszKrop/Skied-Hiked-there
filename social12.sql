-- social12.sql: uzupełnienie nicków starych kont, żeby działało logowanie nickiem (funkcja Edge login-nick).
-- Funkcja szuka konta po profiles.username, więc każde konto musi mieć tam nick (małymi literami).
-- Idempotentne: można uruchomić ponownie.

-- 1) wiersz profilu dla każdego konta
insert into public.profiles (user_id)
select u.id from auth.users u
where not exists (select 1 from public.profiles p where p.user_id = u.id);

-- 2) uzupełnij puste nicki: najpierw nick z rejestracji (metadane konta), potem z innych tabel,
--    gdzie nick był zapisywany (zgłoszenia, wyjścia, znajomi, wyjazdy); pomija nicki zajęte przez kogoś innego
with c as (
  select user_id, lower(trim(n)) as nick, pri from (
    select id as user_id, raw_user_meta_data->>'nick' as n, 1 as pri from auth.users
    union all select user_id, username, 2 from public.suggestions
    union all select user_id, username, 3 from public.outing_members
    union all select from_uid, from_name, 4 from public.friend_requests
    union all select owner, owner_name, 5 from public.shared_trips
    union all select owner, owner_name, 6 from public.outings
  ) s
  where n is not null and trim(n) ~ '^[A-Za-z0-9_-]{3,20}$'
), best as (
  select distinct on (user_id) user_id, nick from c order by user_id, pri
), uniq as (
  select distinct on (nick) user_id, nick from best order by nick, user_id
)
update public.profiles p set username = u.nick
from uniq u
where p.user_id = u.user_id and p.username is null
  and not exists (select 1 from public.profiles q where lower(q.username) = u.nick);

-- 3) ujednolić wielkość liter (tylko tam, gdzie nie zderzy się z innym kontem)
update public.profiles p set username = lower(trim(username))
where username is not null and username <> lower(trim(username))
  and not exists (select 1 from public.profiles q
                  where q.user_id <> p.user_id and lower(trim(q.username)) = lower(trim(p.username)));

-- 4) kontrola: konta nadal bez nicka (ustaw im nick ręcznie)
select u.id, u.email from auth.users u
join public.profiles p on p.user_id = u.id
where p.username is null;
