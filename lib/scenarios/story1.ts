import { StoryScenario } from "./index";

export const story1Scenario: StoryScenario = {
  chapterTitle: "第1話「始まりのプロジェクト」",
  questButtonLabel: "【Quest 01：Git・GitHub・リポジトリ】へ進む",
  lines: [
    {
      id: 1,
      speaker: "ミナ (Mina)",
      speakerId: "mina",
      expression: "smile",
      text: "やったー！ ついに学園祭のアプリ開発チーム結成だね！ 私、デザインとアイデア出しがんばる！",
    },
    {
      id: 2,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "smile",
      text: "僕は全体の進捗と基本の環境周りをサポートするよ。よろしくね",
    },
    {
      id: 3,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "normal",
      text: "要件定義は済んでいる。あとは各自がコードを書いて統合していくだけだ。……ところでキミ、GitHubのアカウントIDは？",
    },
    {
      id: 4,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "panic",
      text: "……おいおい、その顔は『ギットハブって何？』って顔だな。マジかよ、ソースコードの管理も知らないでチーム開発に参加する気か？ LINEでファイルでも送り合うつもりか？",
    },
    {
      id: 5,
      speaker: "ミナ (Mina)",
      speakerId: "mina",
      expression: "panic",
      text: "えっ、実は私もアカウント作ったばっかりで、よく分かってないかも……！",
    },
    {
      id: 6,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "smile",
      text: "はは、最初はみんなそうだよ。大丈夫、今から覚えよう。基本はちゃんと押さえるよ。それが力になる。",
    },
    {
      id: 7,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "normal",
      isExplanation: true,
      text: "まず『Git』と『GitHub』の違いだね。Gitは自分のパソコン上でファイルの変更履歴を記録する『バージョン管理システム』。そしてGitHubは、そのGitのデータをインターネット上で保存・共有できるサービスだよ",
    },
    {
      id: 8,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "normal",
      isExplanation: true,
      text: "要するに、Gitがセーブ機能で、GitHubがクラウドのセーブデータ置き場だ。プロジェクトのファイルや履歴をまとめておく保管庫を『リポジトリ』って呼ぶ。まずはアカウントを作って、自分のリポジトリを用意しな",
    },
    {
      id: 9,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "smile",
      text: "基本概念はバッチリかな？ じゃあ隣の『クエストページ』を開いて、最初のミッションに挑戦してみよう！",
    },
  ],
  epilogue: [
    {
      id: 1,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "normal",
      text: "よし、リポジトリの作成が確認できたな。基本概念の理解は問題なさそうだ",
    },
    {
      id: 2,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "smile",
      text: "ふん、まあ最初の一歩としては悪くない。次は実際に履歴を記録してもらうぞ",
    },
  ],
};
