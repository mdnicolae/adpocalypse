import Phaser from "phaser";
import { COLORS, GAME_HEIGHT, GAME_WIDTH, type GameMode } from "../config";
import { drawButton, type ButtonHandle } from "../components/ui";
import { getLeaderboard, type LeaderboardEntry } from "../api/client";
import { drawGlassPanel, drawSceneBackground } from "../components/theme";

export interface LeaderboardInit {
  mode?: GameMode;
}

export class LeaderboardScene extends Phaser.Scene {
  private mode: GameMode = "time_attack";
  private rows: Phaser.GameObjects.GameObject[] = [];
  private listBg?: Phaser.GameObjects.Graphics;
  private statusText?: Phaser.GameObjects.Text;
  private toggleSurvival?: ButtonHandle;
  private toggleTime?: ButtonHandle;
  private backBtn?: ButtonHandle;

  constructor() {
    super("Leaderboard");
  }

  init(data: LeaderboardInit): void {
    this.mode = data.mode ?? "time_attack";
  }

  async create(): Promise<void> {
    drawSceneBackground(this);
    drawGlassPanel(this, GAME_WIDTH / 2 - 320, 24, 640, 552, 24);
    this.add
      .text(GAME_WIDTH / 2, 64, "GLOBAL LEADERBOARD", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "36px",
        color: "#f2f6ff",
        fontStyle: "900",
      })
      .setOrigin(0.5);

    this.renderToggles();
    this.renderBack();
    this.statusText = this.add
      .text(GAME_WIDTH / 2, 162, "loading...", {
        fontFamily: "ui-monospace, SFMono-Regular, monospace",
        fontSize: "13px",
        color: "#93a4c4",
      })
      .setOrigin(0.5);

    await this.refresh();
  }

  private renderToggles(): void {
    const toggle = (mode: GameMode): (() => void) => () => {
      if (this.mode === mode) return;
      this.mode = mode;
      this.refresh();
    };

    this.toggleSurvival = drawButton(this, {
      x: GAME_WIDTH / 2 - 110,
      y: 118,
      width: 200,
      height: 38,
      label: "SURVIVAL",
      primary: this.mode === "survival",
      muted: this.mode !== "survival",
      onClick: toggle("survival"),
    });

    this.toggleTime = drawButton(this, {
      x: GAME_WIDTH / 2 + 110,
      y: 118,
      width: 200,
      height: 38,
      label: "TIME ATTACK",
      primary: this.mode === "time_attack",
      muted: this.mode !== "time_attack",
      onClick: toggle("time_attack"),
    });
  }

  private renderBack(): void {
    this.backBtn = drawButton(this, {
      x: GAME_WIDTH / 2,
      y: GAME_HEIGHT - 46,
      width: 200,
      height: 40,
      label: "BACK TO MENU",
      muted: true,
      onClick: () => this.scene.start("Menu"),
    });
  }

  private async refresh(): Promise<void> {
    this.toggleSurvival?.destroy();
    this.toggleTime?.destroy();
    this.renderToggles();
    this.clearRows();
    this.statusText?.setText("loading...");
    this.statusText?.setColor("#93a4c4");
    try {
      const res = await getLeaderboard(this.mode);
      this.renderRows(res.entries);
      if (res.entries.length === 0) {
        this.statusText?.setText("nobody on the board yet. be the first.");
      } else {
        this.statusText?.setText(
          `top ${res.entries.length} - cached ${this.timeAgo(res.cachedAt)}`,
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "failed";
      this.statusText?.setText(`couldn't load: ${msg}`);
      this.statusText?.setColor("#ffb020");
    }
  }

  private renderRows(entries: LeaderboardEntry[]): void {
    const top = 204;
    const rowH = 31;
    const width = 560;
    const left = GAME_WIDTH / 2 - width / 2;
    const visible = entries.slice(0, 12);

    this.listBg = this.add.graphics();
    this.listBg.fillStyle(COLORS.panel, 0.8);
    this.listBg.fillRoundedRect(
      left,
      top - 8,
      width,
      visible.length * rowH + 16,
      16,
    );
    this.listBg.lineStyle(1, 0xffffff, 0.12);
    this.listBg.strokeRoundedRect(
      left,
      top - 8,
      width,
      visible.length * rowH + 16,
      16,
    );

    visible.forEach((entry, i) => {
      const y = top + i * rowH;
      if (i % 2 === 0) {
        const stripe = this.add.graphics();
        stripe.fillStyle(0xffffff, 0.03);
        stripe.fillRoundedRect(left + 8, y - 2, width - 16, rowH, 8);
        this.rows.push(stripe);
      }
      const row = this.add.text(
        left + 16,
        y,
        `#${entry.rank.toString().padStart(2, " ")}  ${entry.username.padEnd(18, " ")}`,
        {
          fontFamily: "ui-monospace, SFMono-Regular, monospace",
          fontSize: "15px",
          color: i === 0 ? "#7ab1ff" : "#e8eeff",
          fontStyle: i === 0 ? "900" : "600",
        },
      );
      this.rows.push(row);
      const score = this.add
        .text(left + width - 16, y, String(entry.score), {
          fontFamily: "ui-monospace, SFMono-Regular, monospace",
          fontSize: "15px",
          color: "#f2f6ff",
          fontStyle: "800",
        })
        .setOrigin(1, 0);
      this.rows.push(score);
    });
  }

  private clearRows(): void {
    this.rows.forEach((r) => r.destroy());
    this.rows = [];
    this.listBg?.destroy();
    this.listBg = undefined;
  }

  private timeAgo(epoch: number): string {
    const diff = Date.now() - epoch;
    if (diff < 60_000) return `${Math.floor(diff / 1000)}s ago`;
    if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
    return `${Math.floor(diff / 3_600_000)}h ago`;
  }

  shutdown(): void {
    this.clearRows();
    this.toggleSurvival?.destroy();
    this.toggleTime?.destroy();
    this.backBtn?.destroy();
    this.statusText?.destroy();
  }
}
