-- The admin dashboard and Reader Care. Run once, after schema.sql.
begin;

-- Who may open the dashboard. This schema isn't reachable from the app at all; add people here in the SQL editor:
--   insert into private.admins select id from auth.users where email = 'someone@example.com';
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table private.admins (user_id uuid primary key references auth.users (id) on delete cascade);
alter table private.admins enable row level security;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from private.admins where user_id = (select auth.uid())) $$;

-- Messages to Reader Care. Only send_message() can add one; only admins can read them or mark them done.
create table public.messages (
  id         bigint      generated always as identity primary key,
  user_id    uuid        references auth.users (id) on delete set null,
  email      text        not null default '' check (length(email) <= 254 and (email = '' or email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  kind       text        not null check (kind in ('suggestion', 'problem', 'question')),
  body       text        not null check (length(body) between 1 and 2000),
  device     text        not null default '' check (length(device) <= 300),
  done       boolean     not null default false,
  created_at timestamptz not null default now()
);
create index messages_created on public.messages (created_at desc);
create index messages_user on public.messages (user_id);
alter table public.messages enable row level security;
revoke all on public.messages from anon, authenticated;
grant select, update (done) on public.messages to authenticated;
create policy "admins read messages" on public.messages for select to authenticated using ((select public.is_admin()));
create policy "admins mark messages done" on public.messages for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Signed-in readers: 5 an hour each, sent under their real email. Signed-out visitors: 30 an hour between them.
create function public.send_message(kind text, body text, email text default '', device text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  sender text := trim(coalesce(send_message.email, ''));
  recent int;
begin
  if me is not null then select coalesce(u.email, '') into sender from auth.users u where u.id = me; end if;
  select count(*) into recent from public.messages m
    where m.created_at > now() - interval '1 hour' and m.user_id is not distinct from me;
  if recent >= (case when me is null then 30 else 5 end) then raise exception 'too_many' using errcode = 'P0001'; end if;
  insert into public.messages (user_id, email, kind, body, device)
    values (me, coalesce(sender, ''), send_message.kind, trim(send_message.body), left(coalesce(send_message.device, ''), 300));
end $$;

-- Everyone registered, newest first.
create function public.admin_readers() returns table (
  id uuid, email text, joined timestamptz, confirmed boolean, last_active timestamptz, books int, finished int, reading int, tbr int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  return query
    select u.id, coalesce(u.email, '')::text, u.created_at, u.email_confirmed_at is not null,
      greatest(u.last_sign_in_at, b.changed), coalesce(b.n, 0), coalesce(b.f, 0), coalesce(b.r, 0), coalesce(b.t, 0)
    from auth.users u
    left join (
      select k.user_id, count(*)::int n, (count(*) filter (where k.status = 'read'))::int f,
        (count(*) filter (where k.status = 'reading'))::int r, (count(*) filter (where k.status = 'tbr'))::int t,
        least(to_timestamp(max(k.updated) / 1000.0), now()) changed
      from public.books k
      where not k.deleted and k.prompt_id not like 'p\_%' and (k.title <> '' or k.cover <> '')
      group by k.user_id
    ) b on b.user_id = u.id
    order by u.created_at desc;
end $$;

-- One reader's books. Their written reviews are left out on purpose.
create function public.admin_books(reader uuid) returns table (
  prompt_id text, prompt_name text, title text, author text, cover text, rating smallint, status text, started date, finished date)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  return query
    select k.prompt_id, coalesce(w.title, ''), k.title, k.author, k.cover, k.rating, k.status, k.started, k.finished
    from public.books k
    left join public.books w on w.user_id = k.user_id and w.challenge = k.challenge and w.prompt_id = 'p_' || k.prompt_id and not w.deleted
    where k.user_id = admin_books.reader and not k.deleted and k.prompt_id not like 'p\_%' and (k.title <> '' or k.cover <> '')
    order by k.updated desc;
end $$;

revoke execute on function public.is_admin(), public.send_message(text, text, text, text), public.admin_readers(), public.admin_books(uuid) from public, anon, authenticated;
grant execute on function public.is_admin(), public.admin_readers(), public.admin_books(uuid) to authenticated;
grant execute on function public.send_message(text, text, text, text) to anon, authenticated;

commit;
