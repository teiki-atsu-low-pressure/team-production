import { story1Scenario } from "./story1";
import { story2Scenario } from "./story2";
import { story3Scenario } from "./story3";
import { story4Scenario } from "./story4";
import { story5Scenario } from "./story5";
import { story6Scenario } from "./story6";
import { story7Scenario } from "./story7";
import { story8Scenario } from "./story8";
import { story9Scenario } from "./story9";

export type CharacterId = "aki" | "ren" | "kai" | "mina";
export type Expression = "normal" | "smile" | "panic";

export interface DialogueLine {
  id: number;
  speaker: string;
  speakerId: CharacterId | "all" | "none";
  expression?: Expression;
  text: string;
  isExplanation?: boolean;
}

export interface StoryScenario {
  chapterTitle: string;
  questButtonLabel: string;
  lines: DialogueLine[];
  epilogue: DialogueLine[];
}

export const SCENARIOS: Record<string, StoryScenario> = {
  "1": story1Scenario,
  "2": story2Scenario,
  "3": story3Scenario,
  "4": story4Scenario,
  "5": story5Scenario,
  "6": story6Scenario,
  "7": story7Scenario,
  "8": story8Scenario,
  "9": story9Scenario,
};

export function getScenario(id: string): StoryScenario {
  return SCENARIOS[id] ?? story1Scenario;
}
