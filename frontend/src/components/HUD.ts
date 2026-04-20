import Phaser from "phaser";
import { COLORS, GAME_WIDTH } from "../config";

export interface HudOptions {
  showLives?: boolean;
  showTimer?: boolean;
}

export class HUD {
  private background!: Phaser.GameObjects.Graphics;
  private scoreText!: Phaser.GameObjects.Text;
  private rightText!: Phaser.GameObjects.Text;
  private livesGfx?: Phaser.GameObjects.Graphics;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly opts: HudOptions,
  ) {
    this.draw();
  }

  private draw(): void {
    this.background = this.scene.add.graphics();
    this.background.fillGradientStyle(COLORS.panel, COLORS.panel, 0x0d1527, 0x0c1322, 0.94);
    this.background.fillRect(0, 0, GAME_WIDTH, 62);
    this.background.lineStyle(1, 0xffffff, 0.12);
    this.background.lineBetween(0, 62, GAME_WIDTH, 62);

    this.scoreText = this.scene.add.text(20, 18, "SCORE 0", {
      fontFamily: "ui-monospace, SFMono-Regular, monospace",
      fontSize: "20px",
      color: "#f2f6ff",
      fontStyle: "800",
    });

    this.rightText = this.scene.add
      .text(GAME_WIDTH - 20, 18, "", {
        fontFamily: "ui-monospace, SFMono-Regular, monospace",
        fontSize: "20px",
        color: "#f2f6ff",
        fontStyle: "800",
      })
      .setOrigin(1, 0);

    if (this.opts.showLives) {
      this.livesGfx = this.scene.add.graphics();
    }
  }

  setScore(score: number): void {
    this.scoreText.setText(`SCORE ${score}`);
  }

  setLives(lives: number): void {
    if (!this.livesGfx) return;
    this.livesGfx.clear();
    const startX = GAME_WIDTH - 20;
    const y = 30;
    for (let i = 0; i < lives; i += 1) {
      const cx = startX - i * 28;
      this.livesGfx.fillStyle(COLORS.accent, 1);
      this.drawHeart(this.livesGfx, cx, y, 10);
    }
  }

  setTimer(secondsLeft: number): void {
    if (!this.opts.showTimer) return;
    const s = Math.max(0, Math.ceil(secondsLeft));
    this.rightText.setText(`${s}s`);
    this.rightText.setColor(s <= 10 ? "#ffbf47" : "#f2f6ff");
  }

  setRightText(text: string): void {
    this.rightText.setText(text);
  }

  private drawHeart(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    size: number,
  ): void {
    g.fillCircle(cx - size / 2, cy - size / 4, size / 2);
    g.fillCircle(cx + size / 2, cy - size / 4, size / 2);
    g.fillTriangle(
      cx - size,
      cy - size / 4,
      cx + size,
      cy - size / 4,
      cx,
      cy + size,
    );
  }

  destroy(): void {
    this.background.destroy();
    this.scoreText.destroy();
    this.rightText.destroy();
    this.livesGfx?.destroy();
  }
}
