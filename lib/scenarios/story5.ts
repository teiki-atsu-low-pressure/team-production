import { StoryScenario } from "./index";

export const story5Scenario: StoryScenario = {
  chapterTitle: "第5話「開発の衝突」",
  questButtonLabel: "【Quest 05：コンフリクト】へ進む",
  lines: [
    {
      id: 1,
      speaker: "ミナ (Mina)",
      speakerId: "mina",
      expression: "panic",
      text: "ふぇぇっ！？ 助けてー！ Gitで真っ赤なエラーが出て画面が変な記号だらけになっちゃった！",
    },
    {
      id: 2,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "panic",
      text: "ほんとだ、<<<<<<< HEAD とか ======= とか書いてある！ キミのファイルにも同じ記号が出てるね！",
    },
    {
      id: 3,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "smile",
      text: "ハハッ、ついに踏んだか。そいつがチーム開発の名物、コンフリクト（競合）だ",
    },
    {
      id: 4,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "normal",
      isExplanation: true,
      text: "キミとミナが、同じファイルの同じ行を別々に書き換えてマージしようとしたせいで、Gitが『どっちを採用すればいいんだ？』って迷ってる状態だ",
    },
    {
      id: 5,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "normal",
      isExplanation: true,
      text: "ビビるな。<<<<<<< HEAD から ======= までが自分の変更、その下が相手の変更だ。不要な記号を消して正しいコードに修正し、git status で確認してから git add と git commit をすれば競合は解決だ",
    },
    {
      id: 6,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "normal",
      text: "逃げずにコードと向き合え。クエストページでコンフリクトを自力で解決してこい！",
    },
  ],
  epilogue: [
    {
      id: 1,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "smile",
      text: "…お前、前よりずっとマジになったな。競合にビビらず自分でコードを読み解いて解決できるようになれば一人前だ",
    },
    {
      id: 2,
      speaker: "ミナ (Mina)",
      speakerId: "mina",
      expression: "smile",
      text: "ありがとう！ 記号の意味が分かれば全然怖くないね！",
    },
  ],
};
