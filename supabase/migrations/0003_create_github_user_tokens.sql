-- GitHubのユーザーアクセストークンを管理するテーブル
-- トークンは暗号化した状態で保存
create table public.github_user_tokens(
    user_id text primary key
        references public.users(id) on delete cascade,
    github_user_id bigint not null,
    access_token text not null,
    refresh_token text not null,
    expires_at timestamptz not null,
    refresh_token_expires_at timestamptz not null,
    updated_at timestamptz not null default now()
);

-- RLSを有効
-- ポリシーは作成せず、サーバー側からのみアクセス
alter table public.github_user_tokens
    enable row level security;