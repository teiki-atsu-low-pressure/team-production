"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";

type IconName = "home" | "flag" | "search" | "user";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    home: (
      <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z" />
    ),
    flag: (
      <>
        <path d="M5 21V4" />
        <path d="M5 4h11l-2 4 2 4H5" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M5 20a7 7 0 0 1 14 0" />
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export type NavItem = {
  label: string;
  href: string;
  icon: IconName;
};

const SIDEBAR_ITEMS: NavItem[] = [
  { label: "ホーム", href: "/", icon: "home" },
  { label: "クエスト一覧", href: "/quest/1", icon: "flag" },
];

interface LayoutProps {
  children: ReactNode;
  /** 検索バーの初期値（用語集ページなどで引き継ぎたい場合に使用） */
  initialSearchQuery?: string;
  /** 検索実行時のカスタム処理（未指定時は /study?q=検索語 に遷移） */
  onSearch?: (query: string) => void;
}

export function Layout({
  children,
  initialSearchQuery = "",
  onSearch,
}: LayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (onSearch) {
      onSearch(trimmed);
    } else if (trimmed) {
      router.push(`/study?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/study");
    }
  };

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href.startsWith("/quest")) return pathname.startsWith("/quest");
    return pathname.startsWith(href);
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        background:
          "linear-gradient(135deg, #dce8fc 0%, #eef4ff 50%, #d8e5fb 100%)",
        color: "#1e3a8a",
        fontFamily:
          "'Helvetica Neue', Arial, 'Hiragino Kaku Gothic ProN', sans-serif",
      }}
    >
      {/* 上部ヘッダー */}
      <header
        style={{
          height: "68px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 1.75rem 0 1.25rem",
          backgroundColor: "rgba(255, 255, 255, 0.85)",
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid rgba(203, 218, 248, 0.8)",
          position: "sticky",
          top: 0,
          zIndex: 20,
        }}
      >
        {/* 左上ロゴエリア */}
        <Link
          href="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            textDecoration: "none",
          }}
        >
          <Image
            src="/images/team_icon.png"
            alt="GitBuddy"
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "50%",
              objectFit: "cover",
              backgroundColor: "#dce8fc",
            }}
          />
          <div>
            <div
              style={{
                fontSize: "1.35rem",
                fontWeight: "bold",
                color: "#2b427a",
                lineHeight: 1.1,
              }}
            >
              GitBuddy
            </div>
            <div style={{ fontSize: "0.7rem", color: "#687eb5" }}>
              GitHubでつながる、みんなの学習冒険
            </div>
          </div>
        </Link>

        {/* 中央 検索バー ＋ 用語集ボタン */}
        <form
          onSubmit={handleSearchSubmit}
          style={{
            flex: 1,
            maxWidth: "560px",
            margin: "0 1.5rem",
            display: "flex",
            alignItems: "center",
            backgroundColor: "#ffffff",
            border: "1px solid #d5e1fa",
            borderRadius: "9999px",
            padding: "0.35rem 0.45rem 0.35rem 1rem",
            boxShadow: "0 2px 8px rgba(30, 58, 138, 0.05)",
          }}
        >
          <span
            style={{ color: "#6b84c4", display: "flex", marginRight: "0.5rem" }}
          >
            <Icon name="search" size={18} />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="わからないGit用語を調べる..."
            aria-label="わからないGit用語を調べる"
            style={{
              flex: 1,
              border: "none",
              outline: "none",
              fontSize: "0.9rem",
              color: "#1e3a8a",
              backgroundColor: "transparent",
            }}
          />
          <Link
            href="/study"
            style={{
              padding: "0.3rem 0.85rem",
              borderRadius: "10px",
              backgroundColor: "#eef3ff",
              border: "1px solid #d5e1fa",
              color: "#3b5998",
              fontSize: "0.8rem",
              fontWeight: "bold",
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            用語集
          </Link>
        </form>

        {/* 右上ユーザーアイコン */}
        <Link
          href="/mypage"
          aria-label="マイページ"
          style={{
            width: "38px",
            height: "38px",
            borderRadius: "50%",
            backgroundColor: "#e3ecfc",
            border: "1px solid #c7d8fa",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#7c96d4",
            textDecoration: "none",
          }}
        >
          <Icon name="user" size={20} />
        </Link>
      </header>

      {/* 下部エリア（左サイドバー ＋ メインコンテンツ） */}
      <div style={{ flex: 1, display: "flex" }}>
        {/* 左サイドバー */}
        <aside
          style={{
            width: "180px",
            flexShrink: 0,
            padding: "1.25rem 0.85rem",
            backgroundColor: "rgba(255, 255, 255, 0.55)",
            backdropFilter: "blur(8px)",
            borderRight: "1px solid rgba(203, 218, 248, 0.7)",
          }}
        >
          <nav
            aria-label="メインナビゲーション"
            style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}
          >
            {SIDEBAR_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.65rem",
                    padding: "0.65rem 0.95rem",
                    borderRadius: "9999px",
                    textDecoration: "none",
                    fontSize: "0.9rem",
                    fontWeight: "bold",
                    backgroundColor: active ? "#6b8ee6" : "transparent",
                    color: active ? "#ffffff" : "#4a629e",
                    boxShadow: active
                      ? "0 4px 12px rgba(107, 142, 230, 0.35)"
                      : "none",
                    transition: "all 0.15s ease",
                  }}
                >
                  <Icon name={item.icon} size={17} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* 右側メインコンテンツ領域 */}
        <main style={{ flex: 1, minWidth: 0 }}>{children}</main>
      </div>
    </div>
  );
}
