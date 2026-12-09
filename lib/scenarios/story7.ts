import { StoryScenario } from "./index";

export const story7Scenario: StoryScenario = {
  chapterTitle: "第7話「開発チームの司令塔」",
  questButtonLabel: "【Quest 07：Issue・Projects・Flow】へ進む",
  lines: [
    {
      id: 1,
      speaker: "ミナ (Mina)",
      speakerId: "mina",
      expression: "panic",
      text: "あれ？ ランキング機能のAPIって誰が作ってるんだっけ？ あとデザイン修正のタスクも残ってるよね……？",
    },
    {
      id: 2,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "panic",
      text: "機能が増えすぎて、誰がどこまでやってるか把握しきれなくなってきたね……。",
    },
    {
      id: 3,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "smile",
      text: "ほう、キミからタスク整理の提案が出るとはな。頼もしくなったものだ。それこそが Issue（イシュー）と GitHub Projects を使った GitHub Flow だ",
    },
    {
      id: 4,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "normal",
      isExplanation: true,
      text: "やるべきタスクやバグ報告はすべて Issue として起票し、担当者やラベルを設定する。それを GitHub Projects のカンバンボードに並べて進行状況を管理するんだ",
    },
    {
      id: 5,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "normal",
      isExplanation: true,
      text: "『Issue作成 → ブランチ作成 → コミット＆プッシュ → PR作成 → レビュー＆マージ』。この GitHub Flow を回せば、チーム全体の開発を迷わず管理できる",
    },
    {
      id: 6,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "normal",
      text: "司令塔としての最初の仕事だ。クエストページでチームのタスクを管理し、開発フローを確立しろ",
    },
  ],
  epilogue: [
    {
      id: 1,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "smile",
      text: "見事な采配だ。今のキミはもう、ただコードを書くだけの初心者じゃない。チーム開発を管理できる存在だな",
    },
    {
      id: 2,
      speaker: "ミナ (Mina)",
      speakerId: "mina",
      expression: "smile",
      text: "今自分が何をすべきかバッチリ見える！ ラストスパートがんばろう！",
    },
  ],
};
