import Phaser from "phaser";
import { GAME_HEIGHT, GAME_WIDTH, type GameMode } from "../config";
import { ShareCard } from "../components/ShareCard";
import { drawButton, type ButtonHandle } from "../components/ui";
import { setBest } from "../lib/storage";
import { submitScore, upsertUser } from "../api/client";
import { drawGlassPanel, drawSceneBackground } from "../components/theme";

export interface GameOverInit {
  mode: GameMode;
  score: number;
  clicks: number;
  durationMs: number;
  sessionId: string;
  signKey: string;
  username: string;
}

export class GameOverScene extends Phaser.Scene {
  private payload!: GameOverInit;
  private rank: number | null = null;
  private scoreId?: string;
  private statusText?: Phaser.GameObjects.Text;
  private retryBtn?: ButtonHandle;
  private menuBtn?: ButtonHandle;
  private leaderboardBtn?: ButtonHandle;
  private card?: ShareCard;

  constructor() {
    super("GameOver");
  }

  init(data: GameOverInit): void {
    this.payload = data;
    this.rank = null;
    this.scoreId = undefined;
  }

  async create(): Promise<void> {
    setBest(this.payload.mode, this.payload.score);
    drawSceneBackground(this);
    drawGlassPanel(this, GAME_WIDTH / 2 - 300, 22, 600, 556, 26);

    this.add
      .text(GAME_WIDTH / 2, 62, "ROUND COMPLETE", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "42px",
        color: "#f2f6ff",
        fontStyle: "900",
      })
      .setOrigin(0.5);

    this.statusText = this.add
      .text(GAME_WIDTH / 2, 106, "submitting score...", {
        fontFamily: "ui-monospace, SFMono-Regular, monospace",
        fontSize: "13px",
        color: "#9db0d5",
      })
      .setOrigin(0.5);

    this.renderActions();
    this.renderCard();

    await this.submit();
  }

  private renderActions(): void {
    this.retryBtn = drawButton(this, {
      x: GAME_WIDTH / 2 - 130,
      y: GAME_HEIGHT - 52,
      width: 240,
      height: 56,
      label: "PLAY AGAIN",
      primary: true,
      onClick: () => {
        if (this.payload.mode === "survival") {
          this.scene.start("Survival", { username: this.payload.username });
        } else {
          this.scene.start("TimeAttack", { username: this.payload.username });
        }
      },
    });

    this.menuBtn = drawButton(this, {
      x: GAME_WIDTH / 2 + 130,
      y: GAME_HEIGHT - 52,
      width: 240,
      height: 56,
      label: "MENU",
      onClick: () => this.scene.start("Menu"),
    });

    this.leaderboardBtn = drawButton(this, {
      x: GAME_WIDTH / 2,
      y: GAME_HEIGHT - 122,
      width: 220,
      height: 40,
      label: "LEADERBOARD",
      muted: true,
      onClick: () =>
        this.scene.start("Leaderboard", { mode: this.payload.mode }),
    });
  }

  private renderCard(): void {
    const cardWidth = 380;
    const cardHeight = 380;
    this.card = new ShareCard(this, {
      x: GAME_WIDTH / 2 - cardWidth / 2,
      y: 130,
      width: cardWidth,
      height: cardHeight,
      username: this.payload.username || "anon",
      mode: this.payload.mode,
      score: this.payload.score,
      rank: this.rank,
      scoreId: this.scoreId,
    });
  }

  private async submit(): Promise<void> {
    if (!this.payload.sessionId || !this.payload.signKey) {
      this.statusText?.setText("offline mode - score not submitted");
      this.statusText?.setColor("#ffb020");
      return;
    }
    try {
      await upsertUser(this.payload.username);
      const res = await submitScore({
        sessionId: this.payload.sessionId,
        signKey: this.payload.signKey,
        score: this.payload.score,
        clicks: this.payload.clicks,
        durationMs: this.payload.durationMs,
      });
      this.rank = res.rank;
      this.scoreId = res.scoreId;
      this.statusText?.setText(
        res.rank ? `submitted! global rank #${res.rank}` : "submitted!",
      );
      this.statusText?.setColor("#35d07f");
      this.refreshCard();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "submission failed";
      this.statusText?.setText(`couldn't submit: ${msg}`);
      this.statusText?.setColor("#ffb020");
    }
  }

  private refreshCard(): void {
    this.card?.destroy();
    this.renderCard();
  }

  shutdown(): void {
    this.card?.destroy();
    this.retryBtn?.destroy();
    this.menuBtn?.destroy();
    this.leaderboardBtn?.destroy();
    this.statusText?.destroy();
  }
}
