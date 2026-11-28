import { CHALLENGES } from "./gameData";

export const ROUND_SECONDS = 20;
export const SPOT_COUNT = 8;
export const BATTLE_COUNT = 6;
export const DAILY_COUNT = 3;

export const VERDICT_LABEL = { ai: "AI-generated", human: "Authentic" };

export function dateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dateKey(d);
}

function hash(value) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle(items, seed) {
  const arr = [...items];
  let s = seed || 1;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function resolveRound(mode, classroom) {
  if (mode === "daily") {
    const key = dateKey();
    return {
      mode: "daily",
      title: "Daily Challenge",
      tag: key,
      seconds: 15,
      challenges: seededShuffle(CHALLENGES, hash(key)).slice(0, DAILY_COUNT),
    };
  }
  if (mode === "human") {
    return {
      mode: "human",
      title: "Human vs. AI",
      tag: "battle",
      seconds: ROUND_SECONDS,
      challenges: seededShuffle(CHALLENGES, hash(`battle${Date.now()}`)).slice(0, BATTLE_COUNT),
    };
  }
  if (mode === "classroom") {
    if (!classroom) return null;
    const pool = CHALLENGES.filter(
      (item) =>
        (classroom.topic === "Mixed" || item.topic === classroom.topic) &&
        (classroom.difficulty === "Mixed" || item.difficulty === classroom.difficulty)
    );
    const list = pool.length >= 3 ? pool : CHALLENGES;
    return {
      mode: "classroom",
      title: `Class ${classroom.code}`,
      tag: classroom.topic,
      seconds: ROUND_SECONDS,
      challenges: seededShuffle(list, hash(classroom.code)).slice(0, classroom.count || 6),
    };
  }
  return {
    mode: "spot",
    title: "Spot It",
    tag: "free play",
    seconds: ROUND_SECONDS,
    challenges: seededShuffle(CHALLENGES, hash(`spot${Date.now()}`)).slice(0, SPOT_COUNT),
  };
}

export function geminiResult(challenge, index) {
  const correct = hash(`${challenge.id}-${index}`) % 10 < 7;
  const pick = correct ? challenge.verdict : challenge.verdict === "ai" ? "human" : "ai";
  return { correct, pick };
}

export function pointsFor({ choice, verdict, timeLeft, streak }) {
  if (choice === "unsure") return 25;
  if (choice !== verdict) return 0;
  const speed = Math.round(Math.min(60, Math.max(0, timeLeft) * 2));
  const streakBonus = streak >= 3 ? 25 : 0;
  return 100 + speed + streakBonus;
}

export function bestStreakOf(rounds) {
  let run = 0;
  let best = 0;
  rounds.forEach((round) => {
    run = round.correct ? run + 1 : 0;
    best = Math.max(best, run);
  });
  return best;
}

export function summarize(rounds, mode) {
  const total = rounds.length;
  const correct = rounds.filter((round) => round.correct).length;
  const gemini = rounds.filter((round) => round.geminiCorrect).length;
  const score = rounds.reduce((sum, round) => sum + round.points, 0);
  const accuracy = total ? Math.round((correct / total) * 100) : 0;
  const bestStreak = bestStreakOf(rounds);
  const perfect = total > 0 && correct === total;
  const beatGemini = mode === "human" && correct > gemini;
  const xp = score + (perfect ? 100 : 0) + (beatGemini ? 150 : 0);
  return { total, correct, gemini, score, accuracy, bestStreak, perfect, beatGemini, xp };
}

export function formatClock(seconds) {
  const safe = Math.max(0, seconds);
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function makeCode() {
  let out = "";
  for (let i = 0; i < 6; i += 1) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return out;
}

export const BADGES = [
  { id: "first", name: "First Scan", hint: "Finish one round", icon: "Radar", test: (s) => s.games >= 1 },
  { id: "perfect", name: "Sharp Eye", hint: "Score 100% in a round", icon: "Target", test: (s) => (s.last?.accuracy ?? 0) === 100 },
  { id: "streak3", name: "On Fire", hint: "Hit a 3 answer streak", icon: "Flame", test: (s) => s.bestStreak >= 3 },
  { id: "battle", name: "Giant Slayer", hint: "Outscore Gemini", icon: "Swords", test: (s) => Boolean(s.lastBattle && s.lastBattle.you > s.lastBattle.gemini) },
  { id: "daily", name: "Daily Habit", hint: "Play two days in a row", icon: "CalendarCheck", test: (s) => s.streak >= 2 },
  { id: "xp", name: "Level Up", hint: "Earn 500 XP", icon: "Zap", test: (s) => s.xp >= 500 },
];