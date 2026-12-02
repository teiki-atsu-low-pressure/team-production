"use client";

import { type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";

type IconName = "home" | "flag" | "user";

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
}

export function Layout({ children }: LayoutProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href.startsWith("/quest")) return pathname.startsWith("/quest");
    return pathname.startsWith(href);
  };

  return (
    <div
      style={{
        height: "100vh",
        overflow: "hidden",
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
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 1.75rem 0 1.25rem",
          backgroundColor: "rgba(255, 255, 255, 0.85)",
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid rgba(203, 218, 248, 0.8)",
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
            width={44}
            height={44}
            style={{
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

      {/* 下部エリア（左サイドバー ＋ メインコンテンツ：それぞれ独立スクロール） */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          overflow: "hidden",
        }}
      >
        {/* 左サイドバー */}
        <aside
          style={{
            width: "180px",
            flexShrink: 0,
            height: "100%",
            overflowY: "auto",
            overscrollBehavior: "contain",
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
        <main
          style={{
            flex: 1,
            minWidth: 0,
            height: "100%",
            overflowY: "auto",
            overscrollBehavior: "contain",
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
