import { StoryScenario } from "./index";

export const story6Scenario: StoryScenario = {
  chapterTitle: "第6話「コードを提出せよ」",
  questButtonLabel: "【Quest 06：Pull Request・レビュー】へ進む",
  lines: [
    {
      id: 1,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "panic",
      text: "おっ、キミの担当機能のブランチが完成したんだね！ じゃあそのまま main にマージ……って、おっと危ない！",
    },
    {
      id: 2,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "normal",
      text: "そうだ。人間の目を通さずに main へ混ぜるのは危険だ。バグが潜んでいるかもしれないからな。GitHubの Pull Request（プルリクエスト）を使って、俺たちに変更を提出しろ",
    },
    {
      id: 3,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "normal",
      isExplanation: true,
      text: "Pull Request（PR）は、『このブランチの変更を main に取り込んでください』という審査依頼だ。タイトルと説明文に『なぜ・何を変更したか』を分かりやすく書いて提出する。Closes #番号 と書けば課題も紐付けられるぞ",
    },
    {
      id: 4,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "normal",
      isExplanation: true,
      text: "俺たちはその差分（Diff）を見てレビューコメントをつける。修正が必要なら追加でプッシュしろ。承認（Approve）が出たらマージだ",
    },
    {
      id: 5,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "smile",
      text: "俺たちの目を納得させるコード、見せてもらおうか。クエストページで変更を提出しろ！",
    },
  ],
  epilogue: [
    {
      id: 1,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "smile",
      text: "コードの可読性も悪くない。LGTM（問題なし）だ",
    },
    {
      id: 2,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "smile",
      text: "おめでとう！ 初めてレビューを通過してコードが本体に組み込まれたね！",
    },
  ],
};
