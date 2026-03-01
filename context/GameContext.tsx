import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface LeaderboardEntry {
  level: number;
  reactionTime: number;
  date: string;
  playerName: string;
  playerTag: string;
}

export interface LevelProgress {
  level: number;
  bestTime: number | null;
  completed: boolean;
  attempts: number;
}

interface GameContextValue {
  leaderboard: LeaderboardEntry[];
  levelProgress: Record<number, LevelProgress>;
  highestUnlockedLevel: number;
  totalGamesPlayed: number;
  bestOverall: LeaderboardEntry | null;
  playerName: string;
  playerTag: string;
  playerFullName: string;
  updatePlayerName: (name: string) => Promise<void>;
  submitScore: (level: number, reactionTime: number) => Promise<void>;
  getTopScores: (limit?: number) => LeaderboardEntry[];
  getLevelBest: (level: number) => number | null;
  resetAll: () => Promise<void>;
}

const GameContext = createContext<GameContextValue | null>(null);

const STORAGE_KEYS = {
  leaderboard: "@reactionx:leaderboard",
  levelProgress: "@reactionx:levelProgress",
  totalGames: "@reactionx:totalGames",
  playerName: "@reactionx:playerName",
  playerTag: "@reactionx:playerTag",
};

const ADJECTIVES = [
  "Swift", "Quick", "Fast", "Sharp", "Rapid", "Keen", "Bold", "Brisk",
  "Agile", "Nimble", "Flash", "Turbo", "Hyper", "Sonic", "Laser", "Storm",
  "Iron", "Steel", "Neon", "Dark", "Ghost", "Blaze", "Frost", "Shadow",
  "Cyber", "Pixel", "Ultra", "Apex", "Prime", "Atomic",
];

const NOUNS = [
  "Fox", "Eagle", "Wolf", "Hawk", "Viper", "Shark", "Tiger", "Falcon",
  "Cobra", "Lynx", "Raven", "Puma", "Jaguar", "Panther", "Bear", "Lion",
  "Rider", "Blade", "Strike", "Pulse", "Surge", "Bolt", "Ray", "Spark",
  "Nova", "Comet", "Orbit", "Quark", "Nexus", "Cipher",
];

function generatePlayerName(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  return `${adj}${noun}`;
}

function generateTag(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [levelProgress, setLevelProgress] = useState<Record<number, LevelProgress>>({});
  const [totalGamesPlayed, setTotalGamesPlayed] = useState(0);
  const [playerName, setPlayerName] = useState("");
  const [playerTag, setPlayerTag] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [lb, lp, tg, pn, pt] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.leaderboard),
        AsyncStorage.getItem(STORAGE_KEYS.levelProgress),
        AsyncStorage.getItem(STORAGE_KEYS.totalGames),
        AsyncStorage.getItem(STORAGE_KEYS.playerName),
        AsyncStorage.getItem(STORAGE_KEYS.playerTag),
      ]);

      if (lb) setLeaderboard(JSON.parse(lb));
      if (lp) setLevelProgress(JSON.parse(lp));
      if (tg) setTotalGamesPlayed(parseInt(tg, 10));

      if (pn && pt) {
        setPlayerName(pn);
        setPlayerTag(pt);
      } else {
        const newName = generatePlayerName();
        const newTag = generateTag();
        setPlayerName(newName);
        setPlayerTag(newTag);
        await Promise.all([
          AsyncStorage.setItem(STORAGE_KEYS.playerName, newName),
          AsyncStorage.setItem(STORAGE_KEYS.playerTag, newTag),
        ]);
      }
    } catch (e) {
      console.error("Failed to load game data", e);
      const newName = generatePlayerName();
      const newTag = generateTag();
      setPlayerName(newName);
      setPlayerTag(newTag);
    }
    setLoaded(true);
  }

  async function updatePlayerName(name: string) {
    const trimmed = name.trim().slice(0, 20) || playerName;
    setPlayerName(trimmed);
    await AsyncStorage.setItem(STORAGE_KEYS.playerName, trimmed);
  }

  async function submitScore(level: number, reactionTime: number) {
    const entry: LeaderboardEntry = {
      level,
      reactionTime,
      date: new Date().toISOString(),
      playerName,
      playerTag,
    };

    const newLeaderboard = [...leaderboard, entry]
      .sort((a, b) => a.reactionTime - b.reactionTime)
      .slice(0, 200);

    const existing = levelProgress[level];
    const newProgress: LevelProgress = {
      level,
      bestTime: existing?.bestTime
        ? Math.min(existing.bestTime, reactionTime)
        : reactionTime,
      completed: true,
      attempts: (existing?.attempts ?? 0) + 1,
    };

    const newLevelProgress = { ...levelProgress, [level]: newProgress };
    const newTotal = totalGamesPlayed + 1;

    setLeaderboard(newLeaderboard);
    setLevelProgress(newLevelProgress);
    setTotalGamesPlayed(newTotal);

    await Promise.all([
      AsyncStorage.setItem(STORAGE_KEYS.leaderboard, JSON.stringify(newLeaderboard)),
      AsyncStorage.setItem(STORAGE_KEYS.levelProgress, JSON.stringify(newLevelProgress)),
      AsyncStorage.setItem(STORAGE_KEYS.totalGames, String(newTotal)),
    ]);
  }

  function getTopScores(limit = 10): LeaderboardEntry[] {
    return leaderboard.slice(0, limit);
  }

  function getLevelBest(level: number): number | null {
    return levelProgress[level]?.bestTime ?? null;
  }

  const highestUnlockedLevel = useMemo(() => {
    const completed = Object.values(levelProgress).filter((p) => p.completed);
    if (completed.length === 0) return 1;
    const max = Math.max(...completed.map((p) => p.level));
    return Math.min(max + 1, 200);
  }, [levelProgress]);

  const bestOverall = useMemo(() => {
    if (leaderboard.length === 0) return null;
    return leaderboard.reduce((best, entry) =>
      entry.reactionTime < best.reactionTime ? entry : best
    );
  }, [leaderboard]);

  const playerFullName = playerName && playerTag ? `${playerName}#${playerTag}` : "";

  async function resetAll() {
    setLeaderboard([]);
    setLevelProgress({});
    setTotalGamesPlayed(0);
    await Promise.all([
      AsyncStorage.removeItem(STORAGE_KEYS.leaderboard),
      AsyncStorage.removeItem(STORAGE_KEYS.levelProgress),
      AsyncStorage.removeItem(STORAGE_KEYS.totalGames),
    ]);
  }

  const value = useMemo(
    () => ({
      leaderboard,
      levelProgress,
      highestUnlockedLevel,
      totalGamesPlayed,
      bestOverall,
      playerName,
      playerTag,
      playerFullName,
      updatePlayerName,
      submitScore,
      getTopScores,
      getLevelBest,
      resetAll,
    }),
    [leaderboard, levelProgress, highestUnlockedLevel, totalGamesPlayed, bestOverall, playerName, playerTag]
  );

  if (!loaded) return null;

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) throw new Error("useGame must be used within GameProvider");
  return context;
}
