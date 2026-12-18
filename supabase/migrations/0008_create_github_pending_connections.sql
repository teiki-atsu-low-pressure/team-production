-- GitHub Appのインストール待機中の認証情報を保存する
create table public.github_pending_connections (
    user_id text primary key
        references public.users (id) on delete cascade,

    attempt_id uuid not null default gen_random_uuid(),

    completed_at timestamptz,

    github_user_id bigint
        check (github_user_id > 0),

    access_token text,
    refresh_token text,

    expires_at timestamptz,
    refresh_token_expires_at timestamptz,

    created_at timestamptz not null default now(),
    pending_expires_at timestamptz not null
        default (now() + interval '10 minutes')
);

-- クライアントからの直接アクセスを禁止する
alter table public.github_pending_connections
    enable row level security;

revoke all on table public.github_pending_connections
    from public, anon, authenticated;

grant select, insert, update, delete
    on table public.github_pending_connections
    to service_role;

-- 期限切れの認証情報を検索するためのインデックス
create index github_pending_connections_expires_idx
    on public.github_pending_connections (pending_expires_at);

-- インストール完了後に正式なGitHub連携情報を保存する
create function public.complete_github_pending_connection(
    p_user_id text,
    p_attempt_id uuid,
    p_installation_id bigint
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
    pending public.github_pending_connections%rowtype;
    linked_github_user_id bigint;
begin
    -- Installation IDを確認する
    if p_installation_id is null
        or p_installation_id <= 0 then
        raise exception 'Installation IDが正しくありません';
    end if;

    -- 対象の認証試行を取得してロックする
    select *
    into pending
    from public.github_pending_connections
    where user_id = p_user_id
        and attempt_id = p_attempt_id
    for update;

    -- 認証試行が存在しない場合
    if not found then
        return false;
    end if;

    -- 期限切れの場合
    if pending.pending_expires_at <= clock_timestamp() then
        return false;
    end if;

    -- 同じ認証試行がすでに完了している場合
    if pending.completed_at is not null then
        return true;
    end if;

    -- 認証情報が不足している場合
    if pending.github_user_id is null
        or pending.access_token is null
        or pending.refresh_token is null
        or pending.expires_at is null
        or pending.refresh_token_expires_at is null then
        return false;
    end if;

    -- トークンの有効期限を確認する
    if pending.expires_at <= clock_timestamp()
        or pending.refresh_token_expires_at <= clock_timestamp() then
        return false;
    end if;

    -- ユーザー情報をロックする
    perform 1
    from public.users
    where id = p_user_id
    for update;

    -- 連携済みのGitHubユーザーIDを取得する
    select github_user_id
    into linked_github_user_id
    from public.github_user_tokens
    where user_id = p_user_id;

    if linked_github_user_id is null then

        -- 新規連携情報を保存する
        perform public.save_github_connection(
            p_user_id,
            pending.github_user_id,
            p_installation_id,
            pending.access_token,
            pending.refresh_token,
            pending.expires_at,
            pending.refresh_token_expires_at
        );

    elsif linked_github_user_id = pending.github_user_id then

        -- 同じGitHubアカウントで再連携する
        perform public.relink_github_connection(
            p_user_id,
            pending.github_user_id,
            p_installation_id,
            pending.access_token,
            pending.refresh_token,
            pending.expires_at,
            pending.refresh_token_expires_at
        );

    else
        raise exception '連携済みのGitHubユーザー情報が一致しません';
    end if;

    -- 認証試行を完了状態にして一時認証情報を消去する
    update public.github_pending_connections
    set
        completed_at = clock_timestamp(),
        github_user_id = null,
        access_token = null,
        refresh_token = null,
        expires_at = null,
        refresh_token_expires_at = null
    where user_id = p_user_id
        and attempt_id = p_attempt_id;

    return true;
end;
$$;

-- 一般ユーザーからの実行を禁止する
revoke all on function public.complete_github_pending_connection(
    text, uuid, bigint
) from public, anon, authenticated;

-- サーバー側からのみ実行を許可する
grant execute on function public.complete_github_pending_connection(
    text, uuid, bigint
) to service_role;