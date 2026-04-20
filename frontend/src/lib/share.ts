import type { GameMode } from "../config";

const MODE_LABEL: Record<GameMode, string> = {
  survival: "Survival",
  time_attack: "Time Attack",
};

export function shareText(score: number, mode: GameMode): string {
  return `I closed ${score} ads in AdPocalypse (${MODE_LABEL[mode]}). Can you beat me?`;
}

export function shareUrl(scoreId?: string): string {
  const base = `${window.location.origin}/`;
  return scoreId ? `${base}?ref=${encodeURIComponent(scoreId)}` : base;
}

export async function shareResult(
  score: number,
  mode: GameMode,
  scoreId?: string,
): Promise<"shared" | "copied" | "failed"> {
  const text = shareText(score, mode);
  const url = shareUrl(scoreId);
  const nav = navigator as Navigator & {
    share?: (data: ShareData) => Promise<void>;
  };
  if (nav.share) {
    try {
      await nav.share({ title: "AdPocalypse", text, url });
      return "shared";
    } catch {
      // fall through to clipboard
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    return "copied";
  } catch {
    return "failed";
  }
}
