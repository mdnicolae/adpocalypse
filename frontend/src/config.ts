export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 600;

export const COLORS = {
  bg: 0x070b16,
  panel: 0x121a2b,
  panelAlt: 0x1a2640,
  accent: 0x4f8cff,
  accentHover: 0x73a5ff,
  text: 0xf2f6ff,
  textDim: 0x93a4c4,
  good: 0x3ed69a,
  warn: 0xffbf47,
} as const;

export type GameMode = "survival" | "time_attack";

export interface GameModeConfig {
  initialSpawnIntervalMs: number;
  minSpawnIntervalMs: number;
  spawnRamp: number;
  initialTrapProbability: number;
  maxTrapProbability: number;
  trapRamp: number;
  difficultyRampMs: number;
}

export const DIFFICULTY: GameModeConfig = {
  initialSpawnIntervalMs: 1500,
  minSpawnIntervalMs: 350,
  spawnRamp: 0.96,
  initialTrapProbability: 0.1,
  maxTrapProbability: 0.5,
  trapRamp: 0.012,
  difficultyRampMs: 5000,
};

export const SURVIVAL_LIVES = 3;
export const TIME_ATTACK_SECONDS = 60;
