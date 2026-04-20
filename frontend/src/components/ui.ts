import Phaser from "phaser";
import { COLORS } from "../config";

export interface ButtonOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  sublabel?: string;
  primary?: boolean;
  muted?: boolean;
  onClick: () => void;
}

export interface ButtonHandle {
  destroy: () => void;
  setEnabled: (enabled: boolean) => void;
}

export function drawButton(
  scene: Phaser.Scene,
  opts: ButtonOptions,
): ButtonHandle {
  const topBase = opts.primary
    ? COLORS.accent
    : opts.muted
      ? COLORS.panel
      : COLORS.panelAlt;
  const bottomBase = opts.primary
    ? 0x356fd8
    : opts.muted
      ? 0x10192a
      : 0x18253e;
  const topHover = opts.primary ? COLORS.accentHover : 0x2d3d5f;
  const bottomHover = opts.primary ? 0x4c8af2 : 0x1d2d4d;

  const bg = scene.add.graphics();
  const shadow = scene.add.graphics();
  const drawAt = (color: number) => {
    const lower = color === topHover ? bottomHover : bottomBase;
    shadow.clear();
    shadow.fillStyle(0x000000, 0.25);
    shadow.fillRoundedRect(
      opts.x - opts.width / 2,
      opts.y - opts.height / 2 + 4,
      opts.width,
      opts.height,
      Math.min(16, opts.height / 2),
    );

    bg.clear();
    bg.fillGradientStyle(color, color, lower, lower, 1);
    bg.fillRoundedRect(
      opts.x - opts.width / 2,
      opts.y - opts.height / 2,
      opts.width,
      opts.height,
      Math.min(16, opts.height / 2),
    );
    bg.lineStyle(1.5, 0xffffff, 0.16);
    bg.strokeRoundedRect(
      opts.x - opts.width / 2,
      opts.y - opts.height / 2,
      opts.width,
      opts.height,
      Math.min(16, opts.height / 2),
    );
  };
  drawAt(topBase);

  const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
    fontFamily: "system-ui, sans-serif",
    fontSize: opts.sublabel ? "20px" : "18px",
    color: opts.primary ? "#ffffff" : "#e7eaf0",
    fontStyle: "700",
  };

  const labelY = opts.sublabel ? opts.y - 10 : opts.y;
  const label = scene.add
    .text(opts.x, labelY, opts.label, labelStyle)
    .setOrigin(0.5);

  let sublabel: Phaser.GameObjects.Text | undefined;
  if (opts.sublabel) {
    sublabel = scene.add
      .text(opts.x, opts.y + 14, opts.sublabel, {
        fontFamily: "system-ui, sans-serif",
        fontSize: "12px",
        color: opts.primary ? "#ffeae8" : "#8a93a6",
      })
      .setOrigin(0.5);
  }

  const zone = scene.add
    .zone(opts.x, opts.y, opts.width, opts.height)
    .setInteractive({ useHandCursor: true })
    .setOrigin(0.5);

  let enabled = true;
  zone.on("pointerover", () => {
    if (!enabled) return;
    drawAt(topHover);
  });
  zone.on("pointerout", () => {
    if (!enabled) return;
    drawAt(topBase);
  });
  zone.on("pointerdown", () => {
    if (!enabled) return;
    scene.tweens.add({
      targets: [bg, shadow],
      y: "+=1",
      duration: 40,
      yoyo: true,
      ease: "Quad.easeOut",
    });
    opts.onClick();
  });

  return {
    destroy: () => {
      shadow.destroy();
      bg.destroy();
      label.destroy();
      sublabel?.destroy();
      zone.destroy();
    },
    setEnabled: (next: boolean) => {
      enabled = next;
      label.setAlpha(next ? 1 : 0.4);
      sublabel?.setAlpha(next ? 1 : 0.4);
      bg.setAlpha(next ? 1 : 0.45);
      shadow.setAlpha(next ? 1 : 0.15);
    },
  };
}

export function panel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: number = COLORS.panel,
  radius = 16,
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(fill, 1);
  g.fillRoundedRect(x, y, w, h, radius);
  return g;
}
