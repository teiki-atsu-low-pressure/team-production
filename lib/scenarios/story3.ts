import { StoryScenario } from "./index";

export const story3Scenario: StoryScenario = {
  chapterTitle: "第3話「仲間とつながる場所」",
  questButtonLabel: "【Quest 03：clone・push・pull】へ進む",
  lines: [
    {
      id: 1,
      speaker: "ミナ (Mina)",
      speakerId: "mina",
      expression: "smile",
      text: "わあ、キミのパソコンでログイン画面のベースが完成したんだね！ 早く見たい！ どうやって送ってくれるの？ チャットにファイル貼る？",
    },
    {
      id: 2,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "normal",
      text: "チャットにファイルを貼ると、どれが最新版か分からなくなる。キミのパソコンにあるローカルリポジトリの記録を、GitHub上のリモートリポジトリへ同期するんだ",
    },
    {
      id: 3,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "smile",
      text: "そうすれば、俺たちのパソコンにも一瞬でキミのコードを取り込めるってわけだ",
    },
    {
      id: 4,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "normal",
      isExplanation: true,
      text: "まず、チームのGitHubリポジトリを自分のPCに丸ごと複製するのが git clone だ",
    },
    {
      id: 5,
      speaker: "アキ (Aki)",
      speakerId: "aki",
      expression: "normal",
      isExplanation: true,
      text: "自分の変更履歴をGitHubへ送信するのが git push、逆に仲間が更新した最新データを自分のPCに取り込むのが git pull だよ。作業を始める前には必ず git pull して最新の状態と同期しようね",
    },
    {
      id: 6,
      speaker: "レン (Ren)",
      speakerId: "ren",
      expression: "normal",
      text: "さあ、クエストページへ移動して、リモートリポジトリと同期する手順を実践してくれ",
    },
  ],
  epilogue: [
    {
      id: 1,
      speaker: "ミナ (Mina)",
      speakerId: "mina",
      expression: "smile",
      text: "あ！ GitHubの画面を更新したら、キミが作ったコードが表示されたよ！ ちゃんと同期できてる！",
    },
    {
      id: 2,
      speaker: "カイ (Kai)",
      speakerId: "kai",
      expression: "normal",
      text: "ようやくチーム開発の入り口だな。……だが、本番はここからだぞ",
    },
  ],
};
