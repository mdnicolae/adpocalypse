import Phaser from "phaser";
import { GAME_HEIGHT, GAME_WIDTH } from "./config";
import { BootScene } from "./scenes/BootScene";
import { MenuScene } from "./scenes/MenuScene";
import { SurvivalScene } from "./scenes/SurvivalScene";
import { TimeAttackScene } from "./scenes/TimeAttackScene";
import { GameOverScene } from "./scenes/GameOverScene";
import { LeaderboardScene } from "./scenes/LeaderboardScene";

function hideBootLoader(): void {
  const el = document.getElementById("boot-loader");
  if (el) el.classList.add("hidden");
}

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "game",
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: "#070b16",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  fps: { target: 60, forceSetTimeOut: false },
  render: { antialias: true, pixelArt: false },
  banner: false,
  scene: [
    BootScene,
    MenuScene,
    SurvivalScene,
    TimeAttackScene,
    GameOverScene,
    LeaderboardScene,
  ],
};

const game = new Phaser.Game(config);
game.events.once(Phaser.Core.Events.READY, hideBootLoader);

if (typeof window !== "undefined") {
  (window as unknown as { __ADPOCALYPSE__?: Phaser.Game }).__ADPOCALYPSE__ = game;
}
