import Phaser from "phaser";
import { COLORS, GAME_HEIGHT, GAME_WIDTH, type GameMode } from "../config";
import { getBest, getUsername, setUsername } from "../lib/storage";
import { drawButton, type ButtonHandle } from "../components/ui";
import { drawGlassPanel, drawSceneBackground } from "../components/theme";

export class MenuScene extends Phaser.Scene {
  private nameValue = "";
  private nameDisplay?: Phaser.GameObjects.Text;
  private startSurvival?: ButtonHandle;
  private startTimeAttack?: ButtonHandle;
  private leaderboardBtn?: ButtonHandle;
  private hint?: Phaser.GameObjects.Text;

  constructor() {
    super("Menu");
  }

  create(): void {
    this.nameValue = (getUsername() ?? "").slice(0, 16);
    drawSceneBackground(this);
    drawGlassPanel(this, GAME_WIDTH / 2 - 320, 58, 640, 484, 28);

    this.add
      .text(GAME_WIDTH / 2, 118, "ADPOCALYPSE", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "60px",
        color: "#f4f7ff",
        fontStyle: "900",
      })
      .setOrigin(0.5);

    this.add
      .text(
        GAME_WIDTH / 2,
        170,
        "fast reflexes, fake close buttons, pure chaos.",
        {
          fontFamily: "system-ui, sans-serif",
          fontSize: "17px",
          color: "#9db0d5",
        },
      )
      .setOrigin(0.5);

    this.renderNameRow();
    this.renderModeButtons();
    this.renderSecondary();
    this.renderBests();

    this.input.keyboard?.on("keydown", (event: KeyboardEvent) => {
      if (event.key === "Backspace") {
        this.nameValue = this.nameValue.slice(0, -1);
        this.refreshName();
      } else if (event.key === "Enter") {
        if (this.nameValue.trim().length >= 2) {
          setUsername(this.nameValue.trim());
          this.startMode("time_attack");
        }
      } else if (event.key.length === 1 && /[A-Za-z0-9_\- ]/.test(event.key)) {
        if (this.nameValue.length < 16) {
          this.nameValue += event.key;
          this.refreshName();
        }
      }
    });
  }

  private renderNameRow(): void {
    this.add
      .text(GAME_WIDTH / 2, 226, "CHOOSE YOUR PLAYER NAME", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "12px",
        color: "#93a4c4",
        fontStyle: "700",
      })
      .setOrigin(0.5);

    const inputBg = this.add.graphics();
    inputBg.fillStyle(0x0f172a, 0.92);
    inputBg.fillRoundedRect(GAME_WIDTH / 2 - 220, 244, 440, 58, 14);
    inputBg.lineStyle(2, COLORS.panelAlt, 1);
    inputBg.strokeRoundedRect(GAME_WIDTH / 2 - 220, 244, 440, 58, 14);
    inputBg.lineStyle(1, 0xffffff, 0.12);
    inputBg.strokeRoundedRect(GAME_WIDTH / 2 - 219, 245, 438, 56, 13);

    this.nameDisplay = this.add
      .text(GAME_WIDTH / 2, 272, this.displayName(), {
        fontFamily: "ui-monospace, SFMono-Regular, monospace",
        fontSize: "24px",
        color: "#f2f6ff",
        fontStyle: "700",
      })
      .setOrigin(0.5);
  }

  private renderModeButtons(): void {
    this.startSurvival = drawButton(this, {
      x: GAME_WIDTH / 2 - 130,
      y: 372,
      width: 240,
      height: 72,
      label: "SURVIVAL",
      sublabel: "3 lives",
      onClick: () => this.startMode("survival"),
    });

    this.startTimeAttack = drawButton(this, {
      x: GAME_WIDTH / 2 + 130,
      y: 372,
      width: 240,
      height: 72,
      label: "TIME ATTACK",
      sublabel: "60 seconds",
      primary: true,
      onClick: () => this.startMode("time_attack"),
    });
  }

  private renderSecondary(): void {
    this.leaderboardBtn = drawButton(this, {
      x: GAME_WIDTH / 2,
      y: 468,
      width: 220,
      height: 44,
      label: "LEADERBOARDS",
      muted: true,
      onClick: () => this.scene.start("Leaderboard", { mode: "time_attack" }),
    });

    this.hint = this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT - 40,
        "click only the real X. fake ones punish hard.",
        {
          fontFamily: "system-ui, sans-serif",
          fontSize: "13px",
          color: "#93a4c4",
        },
      )
      .setOrigin(0.5);
  }

  private renderBests(): void {
    const survivalBest = getBest("survival");
    const timeBest = getBest("time_attack");
    this.add
      .text(
        GAME_WIDTH / 2,
        510,
        `your best - survival: ${survivalBest}   time attack: ${timeBest}`,
        {
          fontFamily: "ui-monospace, SFMono-Regular, monospace",
          fontSize: "13px",
          color: "#a7b5d0",
        },
      )
      .setOrigin(0.5);
  }

  private startMode(mode: GameMode): void {
    const trimmed = this.nameValue.trim();
    if (trimmed.length < 2) {
      this.flashHint("pick a username first (2-16 chars)");
      return;
    }
    setUsername(trimmed);
    if (mode === "survival") {
      this.scene.start("Survival", { username: trimmed });
    } else {
      this.scene.start("TimeAttack", { username: trimmed });
    }
  }

  private flashHint(message: string): void {
    if (!this.hint) return;
    this.hint.setText(message);
    this.hint.setColor("#ffb020");
    this.time.delayedCall(1800, () => {
      this.hint?.setText(
        "click only the real X. fake ones punish hard.",
      );
      this.hint?.setColor("#93a4c4");
    });
  }

  private refreshName(): void {
    this.nameDisplay?.setText(this.displayName());
  }

  private displayName(): string {
    if (this.nameValue.length === 0) return "_";
    return this.nameValue;
  }

  shutdown(): void {
    this.startSurvival?.destroy();
    this.startTimeAttack?.destroy();
    this.leaderboardBtn?.destroy();
  }
}
