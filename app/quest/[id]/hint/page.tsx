import { QuestAccess } from "@/app/quest/quest-access";
export default function HintPage() {
  return (
    <QuestAccess>
      <main style={{ padding: "2rem" }}>
        <h1>ヒント画面</h1>
        <p>ここに未達成のヒントを表示します</p>
      </main>
    </QuestAccess>
  );
}
