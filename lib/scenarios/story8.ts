import { StoryScenario } from "./index";

export const story8Scenario: StoryScenario = {
  chapterTitle: "第8話「予期せぬエラー」",
  questButtonLabel: "【Quest 08：log・diff・restore等】へ進む",
  lines: [
    {
      id: 1,
      speaker: "ミナ (Mina)",
      speakerId: "mina",
      expression: "panic",
      text: "大変！！ さっきまで動いてたアプリが真っ白になって起動しない！！",
    },
    {
      id: 2,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "panic",
      text: "えっ！？ 明日が本番なのに！ どの変更が原因なんだろう……！",
    },
    {
      id: 3,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "normal",
      text: "全員手を止めろ！ パニックになるな。こういうトラブルこそGitの出番だ。履歴を辿って原因のコミットを特定し、安全な方法で復旧させるぞ！",
    },
    {
      id: 4,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "normal",
      isExplanation: true,
      text: "まず git log で過去のコミット履歴を調べ、git diff で変更の差分を特定しろ。コミット前の作業ミスなら git restore で元に戻せる",
    },
    {
      id: 5,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "normal",
      isExplanation: true,
      text: "すでにプッシュ済みの履歴を取り消すときは、過去の履歴を消す git reset ではなく、『変更を打ち消す新しいコミット』を作る git revert を使うのがチーム開発で安全にトラブル対応する鉄則だよ！",
    },
    {
      id: 6,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "normal",
      text: "深呼吸して、履歴を調べてみよう。クエストページでトラブルに対応してアプリを救い出すんだ！",
    },
  ],
  epilogue: [
    {
      id: 1,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "smile",
      text: "動いた……！ アプリが完全に復活したよ！",
    },
    {
      id: 2,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "smile",
      text: "フッ、土壇場で冷静に履歴を追って復旧させるとはな。トラブル対応も合格点だ",
    },
  ],
};
