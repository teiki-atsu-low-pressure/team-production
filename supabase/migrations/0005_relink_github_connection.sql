--GitHub再連携情報を一括更新する関数
--Installation IDとトークンを同じトランザクションで更新
--途中でエラーが発生した場合はすべての変更を取り消す

create function public.relink_github_connection(
    p_user_id text,
    p_github_user_id bigint,
    p_installation_id bigint,
    p_access_token text,
    p_refresh_token text,
    p_expires_at timestamptz,
    p_refresh_token_expires_at timestamptz
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
    --ユーザーIDの確認
    if p_user_id is null or trim(p_user_id) = '' then
        raise exception 'ユーザーIDが正しくありません';
    end if;

    --GitHubユーザーIDの確認
    if p_github_user_id is null or p_github_user_id <= 0 then
        raise exception 'GitHubユーザーIDが正しくありません';
    end if;

    --Installation IDの確認
    if p_installation_id is null or p_installation_id <= 0 then
        raise exception 'Installation IDが正しくありません';
    end if;

    --トークンの確認
    if p_access_token is null or p_access_token = ''
        or p_refresh_token is null or p_refresh_token = '' then
        raise exception 'トークンがありません';
    end if;

    --有効期限の確認
    if p_expires_at is null
        or p_refresh_token_expires_at is null
        or p_expires_at <= now()
        or p_refresh_token_expires_at <= now() then
        raise exception 'トークンの有効期限が正しくありません';
    end if;

    --連携済みのユーザーを確認してロックする
    perform 1
    from public.users
    where id = p_user_id
        and github_installation_id is not null
    for update;

    if not found then
        raise exception 'GitHubと連携していません';
    end if;

    --同じGitHubユーザーの場合のみトークンを更新する
    update public.github_user_tokens
    set access_token = p_access_token,
        refresh_token = p_refresh_token,
        expires_at = p_expires_at,
        refresh_token_expires_at = p_refresh_token_expires_at,
        updated_at = clock_timestamp()
    where user_id = p_user_id
        and github_user_id = p_github_user_id;

    if not found then
        raise exception '連携済みのGitHubユーザー情報が一致しません';
    end if;

    --Installation IDを更新する
    update public.users
    set github_installation_id = p_installation_id
    where id = p_user_id;
end;
$$;

--一般ユーザーからの関数実行を禁止する
revoke all on function public.relink_github_connection(
    text,bigint,bigint,text,text,timestamptz,timestamptz
) from public,anon,authenticated;

--サーバー側からのみ実行を許可する
grant execute on function public.relink_github_connection(
    text,bigint,bigint,text,text,timestamptz,timestamptz
) to service_role;
