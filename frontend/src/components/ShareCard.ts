import Phaser from "phaser";
import { COLORS } from "../config";
import type { GameMode } from "../config";
import { drawButton, type ButtonHandle } from "./ui";
import { shareResult, shareText } from "../lib/share";

export interface ShareCardOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  username: string;
  mode: GameMode;
  score: number;
  rank: number | null;
  scoreId?: string;
}

const MODE_LABEL: Record<GameMode, string> = {
  survival: "SURVIVAL",
  time_attack: "TIME ATTACK",
};

export class ShareCard {
  private graphics: Phaser.GameObjects.Graphics[] = [];
  private texts: Phaser.GameObjects.Text[] = [];
  private button?: ButtonHandle;
  private status?: Phaser.GameObjects.Text;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly opts: ShareCardOptions,
  ) {
    this.draw();
  }

  private draw(): void {
    const { x, y, width, height, username, mode, score, rank } = this.opts;
    const bg = this.scene.add.graphics();
    bg.fillGradientStyle(COLORS.panel, COLORS.panel, 0x0c1424, 0x0f1729, 0.96);
    bg.fillRoundedRect(x, y, width, height, 22);
    bg.lineStyle(1.5, 0xffffff, 0.18);
    bg.strokeRoundedRect(x, y, width, height, 22);
    this.graphics.push(bg);

    const corner = this.scene.add.graphics();
    corner.fillStyle(COLORS.accent, 1);
    corner.fillRoundedRect(x + 18, y + 18, 110, 26, 8);
    this.graphics.push(corner);

    this.texts.push(
      this.scene.add
        .text(x + 30, y + 24, MODE_LABEL[mode], {
          fontFamily: "system-ui, sans-serif",
          fontSize: "13px",
          color: "#ffffff",
          fontStyle: "900",
        })
        .setOrigin(0, 0),
    );

    this.texts.push(
      this.scene.add
        .text(x + width / 2, y + 86, String(score), {
          fontFamily: "system-ui, sans-serif",
          fontSize: "88px",
          color: "#7ab1ff",
          fontStyle: "900",
        })
        .setOrigin(0.5, 0),
    );

    this.texts.push(
      this.scene.add
        .text(x + width / 2, y + 186, "ADS CLOSED", {
          fontFamily: "system-ui, sans-serif",
          fontSize: "14px",
          color: "#9db0d5",
          fontStyle: "700",
        })
        .setOrigin(0.5, 0),
    );

    this.texts.push(
      this.scene.add
        .text(x + width / 2, y + 226, `@${username}`, {
          fontFamily: "ui-monospace, SFMono-Regular, monospace",
          fontSize: "16px",
          color: "#f2f6ff",
          fontStyle: "700",
        })
        .setOrigin(0.5, 0),
    );

    if (rank !== null) {
      this.texts.push(
        this.scene.add
          .text(x + width / 2, y + 254, `global rank #${rank}`, {
            fontFamily: "system-ui, sans-serif",
            fontSize: "13px",
            color: "#3ed69a",
            fontStyle: "700",
          })
          .setOrigin(0.5, 0),
      );
    }

    this.button = drawButton(this.scene, {
      x: x + width / 2,
      y: y + height - 56,
      width: width - 60,
      height: 48,
      label: "SHARE",
      primary: true,
      onClick: () => this.handleShare(),
    });

    this.status = this.scene.add
      .text(x + width / 2, y + height - 18, shareText(score, mode), {
        fontFamily: "system-ui, sans-serif",
        fontSize: "11px",
        color: "#93a4c4",
        wordWrap: { width: width - 40 },
        align: "center",
      })
      .setOrigin(0.5, 0.5);
  }

  private async handleShare(): Promise<void> {
    const result = await shareResult(
      this.opts.score,
      this.opts.mode,
      this.opts.scoreId,
    );
    if (!this.status) return;
    if (result === "shared") this.status.setText("shared!");
    else if (result === "copied") this.status.setText("copied to clipboard!");
    else this.status.setText("couldn't share - try again");
    this.status.setColor(result === "failed" ? "#ffb020" : "#35d07f");
  }

  destroy(): void {
    this.graphics.forEach((g) => g.destroy());
    this.texts.forEach((t) => t.destroy());
    this.button?.destroy();
    this.status?.destroy();
  }
}
