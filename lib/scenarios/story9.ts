import { StoryScenario } from "./index";

export const story9Scenario: StoryScenario = {
  chapterTitle: "第9話「僕たちの完成形」",
  questButtonLabel: "【Final Quest：総合開発】へ進む",
  lines: [
    {
      id: 1,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "normal",
      text: "学園祭オープンまであと30分。最終機能の統合を残すのみだ。最後の仕上げはキミに任せる",
    },
    {
      id: 2,
      speaker: "ミナ (Mina)",
      speakerId: "mina",
      expression: "smile",
      text: "私たちが作ったデザインと機能、ひとつに繋げよう！",
    },
    {
      id: 3,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "smile",
      text: "これまで積み重ねてきた基本があれば、絶対に大丈夫だよ",
    },
    {
      id: 4,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "smile",
      text: "さあ、見せてもらおうか。俺たちのチームの集大成をな",
    },
    {
      id: 5,
      speaker: "全メンバー",
      speakerId: "all",
      isExplanation: true,
      text: "これまでの知識をすべて総動員しよう！\n1. Issue作成：最終タスクを起票する\n2. ブランチ作成：main から作業用ブランチを切る\n3. 実装・記録：git add と git commit で履歴を残す\n4. 共有・提出：git push して Pull Request を作成する\n5. 協調・解決：レビューを受け、コンフリクトが起きても冷静に対処して merge する",
    },
    {
      id: 6,
      speaker: "ミナ (Mina)",
      speakerId: "mina",
      expression: "smile",
      text: "私も分かんない！ 一緒にがんばろう！……って言ってた頃が懐かしいね。いってらっしゃい！",
    },
  ],
  epilogue: [
    {
      id: 1,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "smile",
      text: "……マージ完了。ビルド成功だ。アプリが完成したぞ",
    },
    {
      id: 2,
      speaker: "ミナ (Mina)",
      speakerId: "mina",
      expression: "smile",
      text: "やったーーー！！ 見て見て、会場のお客さんがみんな笑顔でアプリ使ってくれてるよ！",
    },
    {
      id: 3,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "smile",
      text: "最初は何も知らなかったのに、今では一連の開発を一人でこなせる頼もしい仲間だね",
    },
    {
      id: 4,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "smile",
      text: "……悪くない開発だったな。次は何を作る？ 俺たちのプロジェクトは、まだ始まったばかりだぜ",
    },
  ],
};
