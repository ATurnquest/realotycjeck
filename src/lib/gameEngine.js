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
  const beatGemini = mode === "human" && total > 0 && rounds.every((round) => !round.geminiUnavailable) && correct > gemini;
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
  { id: "battle", name: "Giant Slayer", hint: "Outscore Gemini", icon: "Swords", test: (s) => Boolean(s.lastBattle?.verified && s.lastBattle.you > s.lastBattle.gemini) },
  { id: "daily", name: "Daily Habit", hint: "Play two days in a row", icon: "CalendarCheck", test: (s) => s.streak >= 2 },
  { id: "xp", name: "Level Up", hint: "Earn 500 XP", icon: "Zap", test: (s) => s.xp >= 500 },
];
