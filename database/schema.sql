-- One row per book, per reader, per challenge.
create table public.books (
  user_id       uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  challenge     text        not null default '2027' check (length(challenge) between 1 and 40),
  prompt_id     text        not null check (length(prompt_id) between 1 and 40),
  title         text        not null default '' check (length(title) <= 300),
  author        text        not null default '' check (length(author) <= 300),
  cover         text        not null default '' check (length(cover) <= 600000),
  rating        smallint    not null default 0 check (rating between 0 and 5),
  status        text        not null default '' check (status in ('', 'tbr', 'reading', 'read')),
  review        text        not null default '' check (length(review) <= 20000),
  started       date,
  finished      date,
  covers_prompt text        not null default '' check (length(covers_prompt) <= 40),
  extra         jsonb       not null default '{}' check (length(extra::text) <= 20000),
  deleted       boolean     not null default false,
  updated       bigint      not null,
  created_at    timestamptz not null default now(),
  primary key (user_id, challenge, prompt_id)
);

-- Readers can only ever reach their own rows. Signed-out visitors get nothing.
alter table public.books enable row level security;
revoke all on public.books from anon, authenticated;
grant select, insert, update, delete on public.books to authenticated;
create policy "read own books" on public.books for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own books" on public.books for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "change own books" on public.books for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own books" on public.books for delete to authenticated using ((select auth.uid()) = user_id);
