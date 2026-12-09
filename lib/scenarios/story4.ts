import { StoryScenario } from "./index";

export const story4Scenario: StoryScenario = {
  chapterTitle: "第4話「交差する開発」",
  questButtonLabel: "【Quest 04：branch・switch・merge】へ進む",
  lines: [
    {
      id: 1,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "panic",
      text: "おい！ 誰だよ、俺が今いじってる app.js を勝手に上書きプッシュしたやつは！",
    },
    {
      id: 2,
      speaker: "ミナ (Mina)",
      speakerId: "mina",
      expression: "panic",
      text: "ご、ごめんなさい！ ボタンの色をピンクに変えたくてつい……！",
    },
    {
      id: 3,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "normal",
      text: "全員が直接 main ブランチにプッシュするからこうなる。main は常に動く完成品を置く場所だ。作業するときは、自分専用の作業場――『ブランチ』を切って作業を分離しろ",
    },
    {
      id: 4,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "normal",
      isExplanation: true,
      text: "git branch で作業用の枝（ブランチ）を作成し、git switch（または git checkout）でそのブランチへ移動する。こうすれば main や他のメンバーに影響を与えずに作業を分離できるんだ",
    },
    {
      id: 5,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "normal",
      isExplanation: true,
      text: "作業が完了したら、git merge を使って自分のブランチの変更を main に統合するぞ",
    },
    {
      id: 6,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "smile",
      text: "チーム開発はひとりじゃできない。だから面白いんだよ。クエストページで作業を分離する技術を身につけろ",
    },
  ],
  epilogue: [
    {
      id: 1,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "smile",
      text: "よし、綺麗に作業が分離できているな。これで互いの開発を邪魔せずに済む",
    },
    {
      id: 2,
      speaker: "ミナ (Mina)",
      speakerId: "mina",
      expression: "smile",
      text: "なるほど〜！ これなら安心して自分の担当機能を作れるね！",
    },
  ],
};
