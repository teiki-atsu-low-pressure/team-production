import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { QuestAccess } from "@/app/quest/quest-access";
import { Layout } from "@/components/Layout";

const CHARACTER_AVATARS: Record<
  string,
  { image: string; avatarClass: string }
> = {
  カイ: {
    image: "/images/kai/normal.png",
    avatarClass: "object-[72%_12%] scale-[2.25] origin-[72%_12%]",
  },
  アキ: {
    image: "/images/aki/normal.png",
    avatarClass: "object-[50%_14%] scale-[2.3] origin-[50%_14%]",
  },
  レン: {
    image: "/images/ren/normal.png",
    avatarClass: "object-[56%_12%] scale-[2.25] origin-[56%_12%]",
  },
  ミナ: {
    image: "/images/mina/normal.png",
    avatarClass: "object-[52%_18%] scale-[2.15] origin-[52%_18%]",
  },
};

type CommandItem = {
  command: string;
  description: string;
};

type HintData = {
  questLabel: string;
  badgeTitle: string;
  characterName: string;
  characterAdvice: string;
  overview: string[];
  steps: string[];
  tableTitle: string;
  columnHeader: string;
  commands: CommandItem[];
  points: string[];
  backHref: string;
};

const HINT_DATA: Record<string, HintData> = {
  "1": {
    questLabel: "Quest 01",
    badgeTitle: "第1話「始まりのプロジェクト」",
    characterName: "カイ",
    characterAdvice:
      "まずは左のミッションパネルから練習用リポジトリを作るところからだ。作れたらターミナルで git status を打って状態を見てみろ！",
    overview: [
      "このクエストでは、GitHub上に自分の作業場所となる「リポジトリ」を用意し、現在の状態を確認する流れを体験します。",
      "左のパネルにあるボタンでリポジトリを自動生成したあと、下のターミナルにコマンドを入力して状態を確認しましょう。",
    ],
    steps: [
      "左パネルの「① 練習用リポジトリを自動生成する」ボタンを押す",
      "「② GitHubでリポジトリを開く ↗」から作成されたリポジトリを確認する",
      "下のターミナルをクリックし、git status と入力して Enter キーを押す",
      "右下の「▶ 提出する」ボタンを押してクリア判定を受ける",
    ],
    tableTitle: "このクエストで使う操作・コマンド",
    columnHeader: "操作・コマンド",
    commands: [
      {
        command: "練習用リポジトリを自動生成",
        description: "GitHub上に練習用のリモートリポジトリを作成するボタン",
      },
      {
        command: "git status",
        description: "現在のブランチやファイルの変更状態を確認するコマンド",
      },
      {
        command: "help",
        description: "ターミナルで使えるコマンド一覧を表示するコマンド",
      },
    ],
    points: [
      "リポジトリはプログラムのファイルや変更履歴を保存する入れ物",
      "ターミナルは入力欄をクリックすると直接コマンドを打ち込める",
      "ミッションがすべて達成できたら「提出する」を押そう",
    ],
    backHref: "/quest/1",
  },
  "2": {
    questLabel: "Quest 02",
    badgeTitle: "第2話「開発の記録」",
    characterName: "アキ",
    characterAdvice:
      "エディタで index.html を少し書き換えたら、ターミナルで add → commit → push の順番に打つのがコツだよ！",
    overview: [
      "ファイルの変更履歴を残すための基本3ステップ（git add / git commit / git push）を実践します。",
      "中央のエディタでコードを編集したあと、ステージング・コミット・プッシュの順でGitHubへ変更を送信しましょう。",
    ],
    steps: [
      "左パネルの「① 練習用リポジトリを自動生成する」ボタンを押す",
      "中央のエディタ（index.html）の文字を自由に編集する",
      '下のターミナルで git add . → git commit -m "update" → git push を順番に実行する',
      "右下の「▶ 提出する」ボタンを押して完了！",
    ],
    tableTitle: "このクエストで使うコマンド",
    columnHeader: "コマンド",
    commands: [
      {
        command: "git add .",
        description: "編集したファイルをコミット対象（ステージング）に追加する",
      },
      {
        command: 'git commit -m "update"',
        description: "メッセージを付けて変更履歴をローカルに記録する",
      },
      {
        command: "git push",
        description: "記録したコミットをGitHub（リモート）へ送信する",
      },
    ],
    points: [
      "git add を忘れたまま git commit するとエラーになるので注意",
      'コミットメッセージ（"..."の中）には変更内容を短く書こう',
      "git push まで完了するとリモートリポジトリに変更が反映される",
    ],
    backHref: "/quest/2",
  },
  "3": {
    questLabel: "Quest 03",
    badgeTitle: "第3話「仲間とつながる場所」",
    characterName: "レン",
    characterAdvice:
      "作業を始める前に git pull で最新状態を取り込むのが鉄則だ。そのあと login.html を編集してプッシュしろ。",
    overview: [
      "チーム開発では、自分のパソコン（ローカル）とGitHub（リモート）のデータを同期させながら開発を進めます。",
      "まずは git pull で最新データを取り込み、ファイルを編集してからコミット＆プッシュを行いましょう。",
    ],
    steps: [
      "左パネルから練習用リポジトリを自動生成する",
      "下のターミナルで git pull を実行して最新データを取り込む",
      "中央のエディタ（login.html）を編集する",
      'git add . → git commit -m "update" → git push を実行し、「▶ 提出する」を押す',
    ],
    tableTitle: "このクエストで使うコマンド",
    columnHeader: "コマンド",
    commands: [
      {
        command: "git pull",
        description: "リモートリポジトリの最新変更をローカルに取り込む",
      },
      {
        command: "git add .",
        description: "編集した login.html をステージングに追加する",
      },
      {
        command: 'git commit -m "update"',
        description: "変更内容をローカル履歴にコミットする",
      },
      {
        command: "git push",
        description: "コミットした内容をリモートへ送信して同期する",
      },
    ],
    points: [
      "他のメンバーが更新した内容を取り込むときは git pull を使う",
      "「pull で最新化 → 編集 → add / commit / push」の流れを身につけよう",
    ],
    backHref: "/quest/3",
  },
  "4": {
    questLabel: "Quest 04",
    badgeTitle: "第4話「交差する開発」",
    characterName: "レン",
    characterAdvice:
      "main ブランチのまま作業するな。必ず git switch -c feature-a で新しいブランチを作ってから編集・プッシュしろ。",
    overview: [
      "複数人で同時に開発するときは、本番用の main ブランチを直接いじらず、作業用の「ブランチ」を切って作業を分離します。",
      "新しいブランチを作成して切り替え、そのブランチ上でコミット＆プッシュを行いましょう。",
    ],
    steps: [
      "左パネルから練習用リポジトリを自動生成する",
      "ターミナルで git switch -c feature-a を実行し、作業ブランチへ切り替える",
      "中央のエディタ（app.js）を編集する",
      'git add . → git commit -m "add feature" → git push を実行し、「▶ 提出する」を押す',
    ],
    tableTitle: "このクエストで使うコマンド",
    columnHeader: "コマンド",
    commands: [
      {
        command: "git switch -c feature-a",
        description: "feature-a ブランチを新規作成し、そのブランチへ移動する",
      },
      {
        command: "git status",
        description: "現在のブランチが main 以外に変わっているか確認する",
      },
      {
        command: 'git commit -m "..."',
        description:
          "作業ブランチ上に変更履歴を記録する（先に git add . を実行）",
      },
      {
        command: "git push",
        description: "作成した作業ブランチをGitHubへアップロードする",
      },
    ],
    points: [
      "エディタ左下のステータスバーで現在のブランチ名を確認できる",
      "ブランチを分けることで他の人の作業と衝突しにくくなる",
    ],
    backHref: "/quest/4",
  },
  "5": {
    questLabel: "Quest 05",
    badgeTitle: "第5話「開発の衝突」",
    characterName: "カイ",
    characterAdvice:
      "エディタに <<<<<<< HEAD みたいな変な記号が出てるだろ？不要な記号を全部消して、残したいコードだけにしてからコミットしろ！",
    overview: [
      "同じファイルの同じ箇所を別々のブランチで編集すると「コンフリクト（競合）」が発生します。",
      "エディタに表示されているコンフリクトマーカー（<<<<<<< / ======= / >>>>>>>）を削除して正しいコードに整えましょう。",
    ],
    steps: [
      "左パネルから練習用リポジトリを自動生成する",
      "中央のエディタ（style.css）にある <<<<<<< HEAD、=======、>>>>>>> feature/button-color の行を消す",
      "採用したい方のスタイル（赤 #ef4444 または 青 #3b82f6 のどちらか）だけを残す",
      'ターミナルで git add . → git commit -m "fix conflict" → git push を実行して提出する',
    ],
    tableTitle: "コンフリクト記号の意味",
    columnHeader: "記号",
    commands: [
      {
        command: "<<<<<<< HEAD",
        description: "ここから ======= までが「現在のブランチ」の変更内容",
      },
      {
        command: "=======",
        description: "現在の変更と取り込む変更の区切り線",
      },
      {
        command: ">>>>>>> ブランチ名",
        description: "======= からここまでが「相手ブランチ」の変更内容",
      },
    ],
    points: [
      "<<<<<<< や >>>>>>> の記号が残ったままだとプログラムがエラーになる",
      "記号を消してコードを綺麗にしたあと、必ず add → commit → push しよう",
    ],
    backHref: "/quest/5",
  },
  "6": {
    questLabel: "Quest 06",
    badgeTitle: "第6話「コードを提出せよ」",
    characterName: "カイ",
    characterAdvice:
      "ブランチを作ってプッシュしたら、最後は gh pr create だ。これで俺たちにコードレビューを依頼できるぞ！",
    overview: [
      "作業ブランチでの開発が終わったら、main ブランチへ取り込んでもらうために「Pull Request（PR）」を作成します。",
      "ブランチ作成 → 編集・コミット → プッシュのあと、ターミナルから PR を作成しましょう。",
    ],
    steps: [
      "左パネルから練習用リポジトリを自動生成する",
      "ターミナルで git switch -c fix-ui を実行して作業ブランチを作る",
      'feature.js を編集し、git add . → git commit -m "update" → git push を実行する',
      "ターミナルで gh pr create と入力して Pull Request を作成し、「▶ 提出する」を押す",
    ],
    tableTitle: "このクエストで使うコマンド",
    columnHeader: "コマンド",
    commands: [
      {
        command: "git switch -c fix-ui",
        description: "提出用の作業ブランチを作成して移動する",
      },
      {
        command: "git push",
        description: "作業ブランチのコミットをGitHubへ送信する",
      },
      {
        command: "gh pr create",
        description:
          "プッシュしたブランチから main への Pull Request を作成する",
      },
    ],
    points: [
      "gh pr create を実行する前に、必ず git push を済ませておく必要がある",
      "PRを作ることでチームメンバーにコードを確認（レビュー）してもらえる",
    ],
    backHref: "/quest/6",
  },
  "7": {
    questLabel: "Quest 07",
    badgeTitle: "第7話「開発チームの司令塔」",
    characterName: "レン",
    characterAdvice:
      "GitHub Flow の基本サイクルだ。タスク用ブランチを切り、実装をプッシュして Pull Request を提出しろ。",
    overview: [
      "実際のチーム開発で使われる「GitHub Flow（ブランチ作成 → 実装・コミット → プッシュ → PR提出）」を一通り実践します。",
      "手順を思い出しながら、ランキング機能（ranking.js）のタスクを完了させましょう。",
    ],
    steps: [
      "左パネルから練習用リポジトリを自動生成する",
      "ターミナルで git switch -c task-7 を実行してタスク用ブランチを作成する",
      'ranking.js を編集し、git add . → git commit -m "add ranking" → git push を実行する',
      "gh pr create で Pull Request を作成し、「▶ 提出する」を押す",
    ],
    tableTitle: "GitHub Flow のコマンド一覧",
    columnHeader: "コマンド",
    commands: [
      {
        command: "git switch -c task-7",
        description: "タスク専用のブランチを作成する",
      },
      {
        command: 'git commit -m "..."',
        description: "git add . のあとに変更履歴を記録する",
      },
      {
        command: "git push",
        description: "作業ブランチをリモートリポジトリへ公開する",
      },
      {
        command: "gh pr create",
        description: "レビュー依頼（Pull Request）を提出する",
      },
    ],
    points: [
      "1つのタスクにつき1つのブランチを作るのがチーム開発の基本",
      "プッシュ後に gh pr create を打てばPRが作成される",
    ],
    backHref: "/quest/7",
  },
  "8": {
    questLabel: "Quest 08",
    badgeTitle: "第8話「予期せぬエラー」",
    characterName: "アキ",
    characterAdvice:
      "まずは git diff か git log でどこがおかしいか確認してね！index.html の status-error を status-ok に直せば復旧できるよ！",
    overview: [
      "本番アプリで不具合が発生したときの調査と復旧フローを体験します。",
      "ターミナルで変更履歴や差分を確認し、エディタでバグ箇所を修正してから復旧コミットをプッシュしましょう。",
    ],
    steps: [
      "左パネルから練習用リポジトリを自動生成する",
      "ターミナルで git diff（または git log）を実行して原因箇所を確認する",
      "中央のエディタ（index.html）にある status-error を status-ok に書き換える",
      'git add . → git commit -m "fix error" → git push を実行して提出する',
    ],
    tableTitle: "このクエストで使うコマンド",
    columnHeader: "コマンド",
    commands: [
      {
        command: "git diff",
        description: "ファイルの変更差分を確認してバグの原因を特定する",
      },
      {
        command: "git log",
        description: "過去のコミット履歴を確認する",
      },
      {
        command: 'git commit -m "fix error"',
        description:
          "修正した内容を新しいコミットとして記録する（先に git add .）",
      },
      {
        command: "git push",
        description: "復旧コミットをリモートへ送信してアプリを直す",
      },
    ],
    points: [
      "status-error の綴りを間違えずに status-ok へ書き換えよう",
      "原因調査（git diff / git log）を実行すると1つ目のミッションが達成される",
    ],
    backHref: "/quest/8",
  },
  "9": {
    questLabel: "Final Quest",
    badgeTitle: "第9話「僕たちの完成形」",
    characterName: "ミナ",
    characterAdvice:
      "いよいよ最後の仕上げだよ！ブランチを作って、festival-app.js を編集して、コミット＆プッシュから PR 作成まで一気にやりきろう！",
    overview: [
      "これまでの集大成となる最終クエストです！",
      "ブランチの作成から、コードの編集、コミット、プッシュ、そして Pull Request の提出まで、チーム開発の一連の流れをすべて自力で完遂しましょう。",
    ],
    steps: [
      "左パネルの「① 練習用リポジトリを自動生成する」ボタンを押す",
      "ターミナルで git switch -c release-app を実行して仕上げ用ブランチを作成する",
      "中央のエディタ（festival-app.js）を編集する",
      'git add . → git commit -m "complete app" → git push を実行する',
      "gh pr create で完成版の Pull Request を提出し、「▶ 提出する」を押す！",
    ],
    tableTitle: "総仕上げコマンド一覧",
    columnHeader: "コマンド",
    commands: [
      {
        command: "git switch -c release-app",
        description: "最終仕上げ用の作業ブランチを作成する",
      },
      {
        command: "git add .",
        description: "編集したファイルをステージングに追加する",
      },
      {
        command: 'git commit -m "..."',
        description: "仕上げの実装をコミットする",
      },
      {
        command: "git push",
        description: "作業ブランチをGitHubへプッシュする",
      },
      {
        command: "gh pr create",
        description: "完成版の Pull Request を提出する",
      },
    ],
    points: [
      "これまで学んだ「ブランチ作成 → 編集 → add → commit → push → PR」の総復習！",
      "すべてのミッションにチェックが付いたら「提出する」でエンディングへ進もう",
    ],
    backHref: "/quest/9",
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

  const character =
    CHARACTER_AVATARS[data.characterName] ?? CHARACTER_AVATARS["カイ"];

  return (
    <QuestAccess>
      <div className="hint-page-wrapper">
        {/* 共通Layoutの左サイドバーを非表示にし、上部ヘッダー固定＋main内スクロール1本に統一 */}
        <style>{`
          .hint-page-wrapper aside {
            display: none !important;
          }
          /* Layoutのルート（ログアウトバー + 全体コンテナ）を画面高さに固定 */
          .hint-page-wrapper > div {
            display: flex !important;
            flex-direction: column !important;
            height: 100vh !important;
            max-height: 100vh !important;
            overflow: hidden !important;
          }
          /* ログアウトバーの次のラッパー（ヘッダー + 本体）も縮められるようにする */
          .hint-page-wrapper > div > div:last-child {
            display: flex !important;
            flex-direction: column !important;
            flex: 1 1 0% !important;
            min-height: 0 !important;
            overflow: hidden !important;
          }
          /* aside と main を囲む横並びコンテナにも min-height: 0 を強制 */
          .hint-page-wrapper > div > div:last-child > div {
            flex: 1 1 0% !important;
            min-height: 0 !important;
            overflow: hidden !important;
          }
          /* main だけが一番下までスクロールするようにする */
          .hint-page-wrapper main {
            flex: 1 1 0% !important;
            height: 100% !important;
            min-height: 0 !important;
            overflow-y: auto !important;
          }
        `}</style>
        <Layout>
          <div className="bg-gradient-to-b from-[#dce8fc] via-[#eef4ff] to-[#e4edfc] px-4 py-7 font-sans text-[#1e3a8a] md:px-8">
            <div className="mx-auto flex w-full max-w-[920px] flex-col pb-10">
              {/* タイトル＆クエストバッジ */}
              <header className="mb-6 flex flex-col items-center text-center">
                <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#5a94f8] to-[#74a8ff] px-4 py-0.5 text-xs font-extrabold tracking-wide text-white shadow-xs">
                  <span>🚩</span>
                  <span>{data.questLabel}</span>
                </span>

                <div className="mb-2.5 flex w-full max-w-[520px] items-center justify-center gap-4">
                  <span className="h-[2px] flex-1 bg-gradient-to-r from-transparent to-[#7ba1f7]" />
                  <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-wider text-[#3b66d4] md:text-3xl">
                    <span className="text-2xl">📖</span>
                    <span>攻略ヒント</span>
                  </h1>
                  <span className="h-[2px] flex-1 bg-gradient-to-l from-transparent to-[#7ba1f7]" />
                </div>

                <div className="inline-block rounded-full border border-white/95 bg-white/85 px-7 py-1.5 text-sm font-extrabold text-[#23439c] shadow-[0_2px_10px_rgba(30,58,138,0.06)] md:text-base">
                  {data.badgeTitle}
                </div>
              </header>

              {/* 担当キャラクターからの一言アドバイス */}
              <section className="mb-5 flex items-center gap-3.5 rounded-[20px] border border-blue-200/90 bg-white/95 px-5 py-4 shadow-[0_6px_22px_rgba(59,130,246,0.1)] backdrop-blur-md">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-blue-200 bg-gradient-to-br from-blue-100 to-indigo-100 shadow-inner">
                  <Image
                    src={character.image}
                    alt={data.characterName}
                    width={56}
                    height={56}
                    className={`h-full w-full object-cover ${character.avatarClass}`}
                  />
                </div>
                <div className="flex-1">
                  <span className="mb-1 inline-block rounded-full bg-gradient-to-r from-[#4b89f5] to-[#68a0ff] px-3 py-0.5 text-[11px] font-extrabold text-white shadow-xs">
                    {data.characterName}のアドバイス
                  </span>
                  <p className="text-xs leading-relaxed font-extrabold text-[#1e3a8a] md:text-sm">
                    {data.characterAdvice}
                  </p>
                </div>
              </section>

              {/* メインカード */}
              <div className="flex flex-col gap-5">
                {/* 1. 今回の目標＆クリアまでの手順 */}
                <section className="rounded-[20px] border border-white/95 bg-white/90 px-6 py-5 shadow-[0_8px_24px_rgba(30,58,138,0.07)] backdrop-blur-md md:px-8">
                  <h2 className="mb-2.5 flex items-center gap-2 text-lg font-extrabold text-[#23439c] md:text-xl">
                    <span className="text-xl">💡</span>
                    <span>クリアまでの手順</span>
                  </h2>
                  <p className="mb-4 text-sm leading-relaxed font-medium text-[#334e8c] md:text-[15px]">
                    {data.overview[0]}
                    <br />
                    {data.overview[1]}
                  </p>

                  <ol className="flex flex-col gap-2.5 rounded-xl border border-[#dce8fc] bg-[#f5f9ff] p-4">
                    {data.steps.map((step, index) => (
                      <li
                        key={step}
                        className="flex items-start gap-3 text-sm font-bold text-[#1e3a8a]"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#4e78e8] text-xs font-extrabold text-white">
                          {index + 1}
                        </span>
                        <span className="leading-snug">{step}</span>
                      </li>
                    ))}
                  </ol>
                </section>

                {/* 2. このクエストで使うコマンド・操作 */}
                <section className="rounded-[20px] border border-white/95 bg-white/90 px-6 py-5 shadow-[0_8px_24px_rgba(30,58,138,0.07)] backdrop-blur-md md:px-8">
                  <h2 className="mb-3.5 flex items-center gap-2.5 text-lg font-extrabold text-[#23439c] md:text-xl">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#5c85ee] text-xs font-bold text-white shadow-xs">
                      ✓
                    </span>
                    <span>{data.tableTitle}</span>
                  </h2>

                  <div className="overflow-hidden rounded-xl border border-[#dce8fc] bg-white/95">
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
                            <td className="border-r border-[#dce8fc] px-4 py-2.5 font-mono text-xs font-bold text-[#2b50b5] md:text-sm">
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

                {/* 3. つまずきやすいポイント */}
                <section className="rounded-[20px] border border-white/95 bg-white/90 px-6 py-5 shadow-[0_8px_24px_rgba(30,58,138,0.07)] backdrop-blur-md md:px-8">
                  <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold text-[#23439c] md:text-xl">
                    <span className="text-xl text-[#4e78e8]">★</span>
                    <span>つまずきやすいポイント</span>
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
      </div>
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
