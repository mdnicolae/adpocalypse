import Phaser from "phaser";
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from "../config";

export function drawSceneBackground(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillGradientStyle(COLORS.bg, COLORS.bg, 0x0e1630, 0x0a1228, 1);
  g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  g.fillStyle(COLORS.accent, 0.1);
  g.fillCircle(-80, -40, 260);
  g.fillStyle(0x6d5cff, 0.08);
  g.fillCircle(GAME_WIDTH + 120, GAME_HEIGHT * 0.4, 240);
  g.fillStyle(0xffffff, 0.04);
  g.fillCircle(GAME_WIDTH * 0.72, GAME_HEIGHT + 110, 220);
  return g;
}

export function drawGlassPanel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  radius = 20,
): Phaser.GameObjects.Graphics {
  const panel = scene.add.graphics();
  panel.fillStyle(COLORS.panel, 0.88);
  panel.fillRoundedRect(x, y, width, height, radius);
  panel.lineStyle(1.5, 0xffffff, 0.12);
  panel.strokeRoundedRect(x, y, width, height, radius);
  return panel;
}
