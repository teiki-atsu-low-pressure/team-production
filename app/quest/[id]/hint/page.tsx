import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { QuestAccess } from "@/app/quest/quest-access";
import { Layout } from "@/components/Layout";

type CommandItem = {
  command: string;
  description: string;
};

type HintData = {
  badgeTitle: string;
  overview: string[];
  tableTitle: string;
  columnHeader: string;
  commands: CommandItem[];
  points: string[];
  backHref: string;
};

const HINT_DATA: Record<string, HintData> = {
  "1": {
    badgeTitle: "第1章 GitHubをはじめよう",
    overview: [
      "GitHubは、プログラムのコードをインターネット上で保存・共有できるサービスです。",
      "まずは自分の作業場所となる「リポジトリ」を作成し、GitHubの基本画面に慣れていきましょう。",
    ],
    tableTitle: "よく使う用語・機能",
    columnHeader: "用語・機能",
    commands: [
      {
        command: "リポジトリ（Repository）",
        description: "プロジェクトのファイルや変更履歴を保存する場所",
      },
      {
        command: "README.md",
        description: "リポジトリの説明や使い方を書く案内ファイル",
      },
      {
        command: "Issue（イシュー）",
        description: "やること（タスク）やバグ報告を管理する機能",
      },
      {
        command: "Pull Request（PR）",
        description: "変更内容をチームに共有し、取り込みを依頼する機能",
      },
    ],
    points: [
      "まずはリポジトリを作ってプロジェクトの入れ物を用意しよう",
      "README.md を追加すると、どんなアプリか一目で伝わるようになる",
      "GitHubの画面上でファイル作成や編集の流れを体験してみよう",
    ],
    backHref: "/quest/1",
  },
  "2": {
    badgeTitle: "第2章 はじめてのGit",
    overview: [
      "Gitを使うと、ファイルの変更履歴を自分のパソコン（ローカル）に記録し、GitHubへアップロードできます。",
      "基本の4つのコマンドの流れを順番通りに実行するのがポイントです。",
    ],
    tableTitle: "よく使う基本コマンド",
    columnHeader: "コマンド",
    commands: [
      {
        command: "git status",
        description: "現在変更されているファイルやステージング状態を確認する",
      },
      {
        command: "git add .",
        description: "変更したファイルをコミット対象（ステージング）に追加する",
      },
      {
        command: 'git commit -m "..."',
        description: "ステージングした変更にメッセージを付けて履歴に記録する",
      },
      {
        command: "git push",
        description: "ローカルで記録したコミット履歴をGitHubへ送信する",
      },
    ],
    points: [
      "「add → commit → push」の3ステップを1セットで覚えよう",
      "コミットメッセージには「何を変えたか」を短くわかりやすく書こう",
      "迷ったら git status を打てば今の状態がいつでも確認できる",
    ],
    backHref: "/quest/2",
  },
  "3": {
    badgeTitle: "第3章 ブランチとプルリクエスト",
    overview: [
      "チーム開発では、本番用のコード（mainブランチ）を直接いじらず、作業用の「ブランチ」を切って開発を進めます。",
      "作業が終わったら Pull Request（PR）を作成し、チームメンバーに確認してもらってから合流（マージ）します。",
    ],
    tableTitle: "よく使うコマンド・機能",
    columnHeader: "コマンド・機能",
    commands: [
      {
        command: "git switch -c ブランチ名",
        description: "新しい作業用ブランチを作成して、そのブランチに切り替える",
      },
      {
        command: "git push -u origin ブランチ名",
        description: "新しく作ったブランチをGitHub上にアップロードする",
      },
      {
        command: "Pull Request（PR）",
        description: "自分のブランチの変更を main に取り込んでもらう依頼を出す",
      },
      {
        command: "Merge（マージ）",
        description:
          "レビューが完了したブランチの変更を main ブランチに合流させる",
      },
    ],
    points: [
      "作業を始める前に、必ず main から新しいブランチを作成しよう",
      "ブランチ名は「feature/add-login」のように作業内容がわかる名前にする",
      "PRを出したら自動チェック（CI）やレビュー結果を確認してからマージしよう",
    ],
    backHref: "/quest/3",
  },
};

export function generateStaticParams() {
  return Object.keys(HINT_DATA).map((id) => ({ id }));
}

type Props = {
  params: Promise<{ id: string }>;
};

async function HintContent({ params }: Props) {
  const { id } = await params;
  const data = HINT_DATA[id];

  if (!data) {
    notFound();
  }

  return (
    <QuestAccess>
      <Layout>
        <div className="min-h-full bg-gradient-to-b from-[#dce8fc] via-[#eef4ff] to-[#e4edfc] px-4 py-8 font-sans text-[#1e3a8a] md:px-8">
          <div className="mx-auto flex w-full max-w-[900px] flex-col">
            {/* タイトル＆章バッジ */}
            <header className="mb-7 flex flex-col items-center text-center">
              <div className="mb-2.5 flex w-full max-w-[520px] items-center justify-center gap-4">
                <span className="h-[2px] flex-1 bg-gradient-to-r from-transparent to-[#7ba1f7]" />
                <h1 className="flex items-center gap-2.5 text-3xl font-extrabold tracking-wider text-[#3b66d4] md:text-4xl">
                  <span className="text-2xl md:text-3xl">📖</span>
                  <span>ヒント</span>
                </h1>
                <span className="h-[2px] flex-1 bg-gradient-to-l from-transparent to-[#7ba1f7]" />
              </div>

              <div className="inline-block rounded-full border border-white/95 bg-white/85 px-8 py-1.5 text-sm font-bold text-[#23439c] shadow-[0_2px_10px_rgba(30,58,138,0.06)] md:text-base">
                {data.badgeTitle}
              </div>
            </header>

            {/* メインカード3段 */}
            <div className="flex flex-col gap-5">
              {/* 1. 今回のヒント */}
              <section className="rounded-[20px] border border-white/95 bg-white/85 px-6 py-5 shadow-[0_8px_24px_rgba(30,58,138,0.07)] backdrop-blur-md md:px-8">
                <h2 className="mb-2.5 flex items-center gap-2 text-lg font-extrabold text-[#23439c] md:text-xl">
                  <span className="text-xl">💡</span>
                  <span>今回のヒント</span>
                </h2>
                <p className="text-sm leading-relaxed font-medium text-[#334e8c] md:text-[15px]">
                  {data.overview[0]}
                  <br />
                  {data.overview[1]}
                </p>
              </section>

              {/* 2. よく使う用語・コマンド */}
              <section className="rounded-[20px] border border-white/95 bg-white/85 px-6 py-5 shadow-[0_8px_24px_rgba(30,58,138,0.07)] backdrop-blur-md md:px-8">
                <h2 className="mb-3.5 flex items-center gap-2.5 text-lg font-extrabold text-[#23439c] md:text-xl">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#5c85ee] text-xs font-bold text-white shadow-xs">
                    ✓
                  </span>
                  <span>{data.tableTitle}</span>
                </h2>

                <div className="overflow-hidden rounded-xl border border-[#dce8fc] bg-white/90">
                  <table className="w-full border-collapse text-left text-sm md:text-[15px]">
                    <thead>
                      <tr className="border-b border-[#dce8fc] bg-[#e9f1ff] text-[#2b50b5]">
                        <th className="w-2/5 border-r border-[#dce8fc] px-4 py-2.5 text-center font-bold">
                          {data.columnHeader}
                        </th>
                        <th className="w-3/5 px-4 py-2.5 text-center font-bold">
                          説明
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.commands.map((item) => (
                        <tr
                          key={item.command}
                          className="border-b border-[#edf3fe] last:border-b-0"
                        >
                          <td className="border-r border-[#dce8fc] px-5 py-2.5 font-bold text-[#2b50b5]">
                            {item.command}
                          </td>
                          <td className="px-5 py-2.5 font-medium text-[#334e8c]">
                            {item.description}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* 3. 覚えておきたいポイント */}
              <section className="rounded-[20px] border border-white/95 bg-white/85 px-6 py-5 shadow-[0_8px_24px_rgba(30,58,138,0.07)] backdrop-blur-md md:px-8">
                <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold text-[#23439c] md:text-xl">
                  <span className="text-xl text-[#4e78e8]">★</span>
                  <span>覚えておきたいポイント</span>
                </h2>
                <ul className="flex flex-col gap-2 pl-1 text-sm font-medium text-[#334e8c] md:text-[15px]">
                  {data.points.map((point) => (
                    <li key={point} className="flex items-center gap-2.5">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#5c85ee]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            {/* 右下「クエストに戻る」ボタン */}
            <div className="mt-7 flex justify-end">
              <Link
                href={data.backHref}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#4e78e8] to-[#7ba1f7] px-7 py-3 text-sm font-bold text-white shadow-[0_6px_18px_rgba(78,120,232,0.35)] transition hover:opacity-95 md:text-base"
              >
                <span>＜</span>
                <span>クエストに戻る</span>
              </Link>
            </div>
          </div>
        </div>
      </Layout>
    </QuestAccess>
  );
}

export default function HintPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#eef4ff]" />}>
      <HintContent params={params} />
    </Suspense>
  );
}
