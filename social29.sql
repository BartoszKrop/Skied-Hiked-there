-- social29.sql: szybsze reguły dostępu (auth.uid() liczone raz na zapytanie, nie dla każdego wiersza) i brakujące indeksy.
-- Te same warunki co przedtem. Idempotentny.

alter policy "admin sees self" on public.admins using (user_id = (select auth.uid()));
alter policy "admin deletes places" on public.extra_places using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
alter policy "admin inserts places" on public.extra_places with check (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
alter policy "fr_select" on public.friend_requests using ((from_uid = (select auth.uid())) or (lower(to_name) = lower(coalesce(public.my_username(), ''::text))));
alter policy "hol_del" on public.hike_opinion_likes using (liker = (select auth.uid()));
alter policy "hol_ins" on public.hike_opinion_likes with check ((liker = (select auth.uid())) and (author <> (select auth.uid())));
alter policy "import_places_read" on public.import_places using ((user_id = (select auth.uid())) or public.import_admin());
alter policy "n_delete" on public.notifications using (user_id = (select auth.uid()));
alter policy "n_select" on public.notifications using (user_id = (select auth.uid()));
alter policy "n_update" on public.notifications using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
alter policy "like as self" on public.opinion_likes with check ((liker = (select auth.uid())) and (author <> (select auth.uid())));
alter policy "unlike as self" on public.opinion_likes using (liker = (select auth.uid()));
alter policy "om_sel" on public.outing_members using ((user_id = (select auth.uid())) or public.is_outing_owner(outing_id) or public.is_outing_member(outing_id));
alter policy "own insert" on public.profiles with check ((select auth.uid()) = user_id);
alter policy "own select" on public.profiles using ((select auth.uid()) = user_id);
alter policy "own update" on public.profiles using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter policy "trip delete" on public.shared_trips using (owner = (select auth.uid()));
alter policy "trip insert" on public.shared_trips with check (owner = (select auth.uid()));
alter policy "trip read" on public.shared_trips using ((owner = (select auth.uid())) or (public.my_username() = any (members)));
alter policy "trip update" on public.shared_trips using ((owner = (select auth.uid())) or (public.my_username() = any (members)));
alter policy "signup_src insert own" on public.signup_src with check (user_id = (select auth.uid()));
alter policy "ski_days_own" on public.ski_days using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
alter policy "admin deletes suggestions" on public.suggestions using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
alter policy "admin reads suggestions" on public.suggestions using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
alter policy "users insert suggestions" on public.suggestions with check (user_id = (select auth.uid()));

create index if not exists friend_requests_from_uid_idx on public.friend_requests (from_uid);
create index if not exists import_places_user_id_idx on public.import_places (user_id);
create index if not exists outing_members_user_id_idx on public.outing_members (user_id);
create index if not exists outing_messages_user_id_idx on public.outing_messages (user_id);
create index if not exists outings_owner_idx on public.outings (owner);
create index if not exists shared_trips_owner_idx on public.shared_trips (owner);
