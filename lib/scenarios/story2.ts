import { StoryScenario } from "./index";

export const story2Scenario: StoryScenario = {
  chapterTitle: "第2話「開発の記録」",
  questButtonLabel: "【Quest 02：add・commit・status】へ進む",
  lines: [
    {
      id: 1,
      speaker: "ミナ (Mina)",
      speakerId: "mina",
      expression: "panic",
      text: "ぎゃああああっ！！ 終わった、私の学園祭が終わった……！！",
    },
    {
      id: 2,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "panic",
      text: "ど、どうしたのミナちゃん！？ パソコンの前で頭抱えて！",
    },
    {
      id: 3,
      speaker: "ミナ (Mina)",
      speakerId: "mina",
      expression: "panic",
      text: "昨日みんなで作ってたトップページのHTMLファイル、変なところいじったら画面が真っ白になって……しかもそのまま上書き保存しちゃって元に戻せないのー！",
    },
    {
      id: 4,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "normal",
      text: "……だから言っただろ、履歴も残さずに直接ファイルをいじるなって",
    },
    {
      id: 5,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "smile",
      text: "落ち着いて、ミナちゃん。今回は僕がバックアップを持ってたから復旧できたけど、これからはGitで変更履歴を残すようにしよう。キミも一緒に覚えるよ！",
    },
    {
      id: 6,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "normal",
      isExplanation: true,
      text: "履歴を残す基本コマンドは3つ！ まず git status で変更されたファイルの状態を確認する。次に git add で記録するファイルをステージングエリアに選ぶよ",
    },
    {
      id: 7,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "normal",
      isExplanation: true,
      text: '最後に git commit -m "メッセージ" でリポジトリに変更履歴を確定させるんだ。『何を変えたか』が分かるメッセージを添えるのがポイントだよ',
    },
    {
      id: 8,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "smile",
      text: "仕組みが分かったら、実際に手を動かしてみよう！ クエストページで変更履歴を残す練習だよ",
    },
  ],
  epilogue: [
    {
      id: 1,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "smile",
      text: "完璧！ ちゃんと変更履歴が残せてるね",
    },
    {
      id: 2,
      speaker: "ミナ (Mina)",
      speakerId: "mina",
      expression: "smile",
      text: "すごい！ これなら間違えても過去の記録に戻れるんだね！",
    },
  ],
};
