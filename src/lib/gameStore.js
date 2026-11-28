import { useSyncExternalStore } from "react";
import { dateKey, yesterdayKey } from "./gameEngine";

const KEY = "realitycheck.game.v1";

const DEFAULT_STATE = {
  xp: 0,
  streak: 0,
  bestStreak: 0,
  games: 0,
  totalRounds: 0,
  bestScore: 0,
  lastScore: null,
  lastPlayed: null,
  dailyDate: null,
  last: null,
  lastBattle: null,
  classroom: null,
};

const listeners = new Set();
let cache = DEFAULT_STATE;

function read() {
  if (typeof window === "undefined") return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_STATE;
    return { ...DEFAULT_STATE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_STATE;
  }
}

function write(next) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked: keep the in-memory state */
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  if (cache === DEFAULT_STATE) cache = read();
  return cache;
}

function getServerSnapshot() {
  return DEFAULT_STATE;
}

export function useGame() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function getGame() {
  return read();
}

export function saveRound(result) {
  const state = read();
  const today = dateKey();
  let streak = state.streak;
  if (state.lastPlayed === today) {
    streak = Math.max(1, streak);
  } else if (state.lastPlayed === yesterdayKey()) {
    streak += 1;
  } else {
    streak = 1;
  }

  write({
    ...state,
    xp: state.xp + (result.xp || 0),
    streak,
    bestStreak: Math.max(state.bestStreak, result.bestStreak || 0),
    games: state.games + 1,
    totalRounds: state.totalRounds + (result.total || 0),
    bestScore: Math.max(state.bestScore, result.score || 0),
    lastScore: result.score || 0,
    lastPlayed: today,
    dailyDate: result.mode === "daily" ? today : state.dailyDate,
    last: result,
    lastBattle:
      result.mode === "human"
        ? { you: result.correct, gemini: result.gemini, rounds: result.rounds, at: result.at, verified: result.live && result.rounds.every((round) => !round.geminiUnavailable) }
        : state.lastBattle,
  });
}

export function saveClassroom(classroom) {
  write({ ...read(), classroom });
}

export function resetGame() {
  write(DEFAULT_STATE);
}

export function todayKey() {
  return dateKey();
}