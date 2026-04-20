import Phaser from "phaser";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("Boot");
  }

  preload(): void {
    // No external assets in MVP - all visuals are drawn with Graphics.
    // Reserve here for future atlases/sounds.
  }

  create(): void {
    this.scene.start("Menu");
  }
}
