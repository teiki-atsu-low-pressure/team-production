-- ユーザーごと、章ごとに練習用リポジトリを1件保存する。
create table public.practice_repos (
    user_id text not null references public.users (id) on delete cascade,
    chapter integer not null check (chapter > 0),
    owner text not null,
    name text not null,
    created_at timestamptz not null default now(),
    primary key (user_id, chapter)
);

alter table public.practice_repos enable row level security;
revoke all on table public.practice_repos from anon, authenticated;
grant select, insert on table public.practice_repos to service_role;
