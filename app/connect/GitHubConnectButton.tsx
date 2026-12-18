"use client";

import { useEffect, useRef, useState } from "react";

//インストール状況の確認間隔（3秒）
const CHECK_INTERVAL_MS = 3000;

//最大待機時間（10分）
const TIMEOUT_MS = 10 * 60 * 1000;

export default function GitHubConnectButton() {
  const [waiting, setWaiting] = useState(false);
  const [message, setMessage] = useState("");
  const [starting, setStarting] = useState(false);

  const popupRef = useRef<Window | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const attemptIdRef = useRef<string | null>(null);
  const cancellingRef = useRef(false);

  //別ウィンドウを閉じる
  function closePopup() {
    try {
      popupRef.current?.close();
    } catch {
      //ブラウザによって閉じられない場合がある
    }

    popupRef.current = null;
  }

  //画面を離れた場合は認証試行を中止する
  useEffect(() => {
    const cancelOnLeave = () => {
      const attemptId = attemptIdRef.current;

      //連携状況の確認処理を停止する
      controllerRef.current?.abort();

      //未完了の認証試行をサーバー側で削除する
      if (attemptId && !cancellingRef.current) {
        cancellingRef.current = true;

        void fetch(
          `/api/github/cancel?attemptId=${encodeURIComponent(attemptId)}`,
          {
            method: "POST",
            cache: "no-store",
            credentials: "same-origin",
            keepalive: true,
          },
        ).catch(() => {
          //画面離脱時の通信失敗による例外を防止する
        });
      }

      //認証用の別ウィンドウを閉じる
      try {
        popupRef.current?.close();
      } catch {
        //別ウィンドウを閉じられない場合
      }

      popupRef.current = null;
      controllerRef.current = null;
      attemptIdRef.current = null;
    };

    //ブラウザの戻る操作で画面が復元された場合
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        //古い認証処理や待機状態を引き継がない
        window.location.reload();
      }
    };

    //ブラウザを閉じる・再読み込みする場合
    window.addEventListener("pagehide", cancelOnLeave);
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      window.removeEventListener("pagehide", cancelOnLeave);
      window.removeEventListener("pageshow", handlePageShow);

      //別ページへの移動などでコンポーネントが破棄された場合
      cancelOnLeave();
    };
  }, []);

  //GitHub連携を開始する
  async function startConnection() {
    if (controllerRef.current) {
      return;
    }

    //今回の認証試行IDを生成する
    const attemptId = crypto.randomUUID();

    //認証開始前に空の別ウィンドウを開く
    const popup = window.open(
      "about:blank",
      "_blank",
      "popup,width=1000,height=800",
    );

    if (!popup) {
      setMessage("ポップアップを許可してから、もう一度お試しください。");
      return;
    }

    popupRef.current = popup;
    attemptIdRef.current = attemptId;

    const controller = new AbortController();
    controllerRef.current = controller;

    setWaiting(true);
    setStarting(true);
    setMessage("GitHub認証を準備しています…");

    try {
      //認証試行をサーバーに登録する
      const authorizeResponse = await fetch(
        `/api/github/authorize?attemptId=${encodeURIComponent(attemptId)}`,
        {
          method: "POST",
          cache: "no-store",
          credentials: "same-origin",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(15000),
          ]),
        },
      );

      if (controller.signal.aborted) {
        return;
      }

      //ログイン状態が失われた場合
      if (authorizeResponse.status === 401) {
        closePopup();
        window.location.replace("/login");
        return;
      }

      if (!authorizeResponse.ok) {
        throw new Error("GitHub認証の開始に失敗しました");
      }

      const authorizeData = await authorizeResponse.json();

      if (controller.signal.aborted) {
        return;
      }

      //認証URLを検証する
      if (typeof authorizeData.authorizeUrl !== "string") {
        throw new Error("認証URLが取得できませんでした");
      }

      const authorizeUrl = new URL(authorizeData.authorizeUrl);

      if (
        authorizeUrl.origin !== "https://github.com" ||
        authorizeUrl.pathname !== "/login/oauth/authorize"
      ) {
        throw new Error("認証URLが正しくありません");
      }

      //認証開始前に別ウィンドウが閉じられた場合
      if (popup.closed) {
        await cancelConnection();
        return;
      }

      //DB登録完了後にGitHub認証画面へ移動する
      popup.opener = null;
      popup.location.replace(authorizeUrl.toString());

      setStarting(false);
      setMessage("別ウィンドウでGitHubの認証を行ってください。");

      const startedAt = Date.now();

      //連携が完了するまで繰り返し確認する
      while (
        !controller.signal.aborted &&
        Date.now() - startedAt < TIMEOUT_MS
      ) {
        //待機中に認証用ウィンドウが閉じられた場合
        if (popup.closed) {
          await cancelConnection();
          return;
        }

        try {
          const response = await fetch(
            `/api/github/install-status?attemptId=${encodeURIComponent(attemptId)}`,
            {
              method: "POST",
              cache: "no-store",
              credentials: "same-origin",
              signal: AbortSignal.any([
                controller.signal,
                AbortSignal.timeout(15000),
              ]),
            },
          );

          if (controller.signal.aborted) {
            return;
          }

          //ログイン状態が失われた場合
          if (response.status === 401) {
            closePopup();
            window.location.replace("/login");
            return;
          }

          //アクセスが拒否された場合
          if (response.status === 403) {
            setMessage("連携状況の確認が拒否されました。");
            closePopup();
            return;
          }

          if (response.ok) {
            const data = await response.json();

            if (controller.signal.aborted) {
              return;
            }

            //GitHub連携が完了した場合

            if (data.status === "connected") {
              setMessage("GitHub連携が完了しました！");
              closePopup();

              //連携完了後は画面離脱時のキャンセル対象から外す
              attemptIdRef.current = null;

              //ホーム画面へ自動遷移
              window.location.replace("/");
              return;
            }

            //インストール待機中
            if (data.status === "pending") {
              setMessage(
                "GitHub Appをインストールしてください。完了後、自動でホーム画面へ移動します。",
              );
            }
          } else {
            setMessage("連携状況を確認できませんでした。再確認しています…");
          }
        } catch {
          if (controller.signal.aborted) {
            return;
          }

          setMessage("通信状況を確認しています。しばらくお待ちください。");
        }

        //3秒後に再確認する
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, CHECK_INTERVAL_MS);
        });
      }

      //待機時間を超えた場合は認証試行を中止する
      if (!controller.signal.aborted) {
        await cancelConnection();
      }
    } catch {
      if (!controller.signal.aborted) {
        closePopup();

        setMessage(
          "GitHub認証を開始できませんでした。もう一度お試しください。",
        );
      }
    } finally {
      if (controllerRef.current === controller && !cancellingRef.current) {
        controllerRef.current = null;
        attemptIdRef.current = null;
        setStarting(false);
        setWaiting(false);
      }
    }
  }

  //連携状況の確認を中止する
  async function cancelConnection() {
    const attemptId = attemptIdRef.current;

    if (!attemptId || cancellingRef.current) {
      return;
    }

    cancellingRef.current = true;
    controllerRef.current?.abort();

    closePopup();

    setMessage("GitHub連携を中止しています…");

    try {
      const response = await fetch(
        `/api/github/cancel?attemptId=${encodeURIComponent(attemptId)}`,
        {
          method: "POST",
          cache: "no-store",
          credentials: "same-origin",
          keepalive: true,
          signal: AbortSignal.timeout(15000),
        },
      );

      if (!response.ok) {
        throw new Error("キャンセル失敗");
      }

      const data = await response.json();

      //キャンセル直前に連携が完了した場合
      if (data.status === "connected") {
        window.location.replace("/");
        return;
      }

      if (data.status !== "cancelled") {
        throw new Error("キャンセル結果が正しくありません");
      }

      setMessage("GitHub連携を中止しました。");
    } catch {
      setMessage(
        "連携の中止を確認できませんでした。もう一度連携を開始してください。",
      );
    } finally {
      controllerRef.current = null;
      attemptIdRef.current = null;
      cancellingRef.current = false;
      setStarting(false);
      setWaiting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={startConnection}
        disabled={waiting}
        className="mx-auto flex h-[52px] w-full max-w-[440px] cursor-pointer items-center justify-center gap-3 rounded-full bg-gradient-to-r from-green-600 to-gray-800 text-[1.05rem] font-extrabold tracking-[0.03em] text-white no-underline shadow-[0_6px_16px_rgba(21,128,61,0.3),inset_0_2px_1px_rgba(255,255,255,0.25)] transition duration-150 ease-in-out hover:-translate-y-0.5 hover:shadow-[0_10px_22px_rgba(21,128,61,0.4)] active:translate-y-0 disabled:cursor-wait disabled:opacity-70 sm:h-[58px] sm:text-[1.25rem]"
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.72-1.71" />
        </svg>

        <span>
          {starting
            ? "GitHub認証を準備中…"
            : waiting
              ? "GitHub連携を確認中…"
              : "GitHubと連携する"}
        </span>
      </button>

      {message && (
        <p role="status" className="mt-3 text-sm font-bold text-slate-700">
          {message}
        </p>
      )}

      {waiting && !starting && (
        <button
          type="button"
          onClick={cancelConnection}
          className="mt-2 text-sm font-bold text-slate-600 underline"
        >
          確認を中止する
        </button>
      )}
    </>
  );
}
