import Phaser from "phaser";
import { TIME_ATTACK_SECONDS } from "../config";
import { AdSpawner } from "../components/AdSpawner";
import { HUD } from "../components/HUD";
import { createRng, seedFromString } from "../lib/rng";
import { startSession } from "../api/client";
import { drawSceneBackground } from "../components/theme";

export interface TimeAttackInit {
  username: string;
}

export class TimeAttackScene extends Phaser.Scene {
  private spawner?: AdSpawner;
  private hud?: HUD;
  private loadingText?: Phaser.GameObjects.Text;
  private score = 0;
  private clicks = 0;
  private startedAt = 0;
  private sessionId = "";
  private signKey = "";
  private username = "";
  private ended = false;
  private ready = false;

  constructor() {
    super("TimeAttack");
  }

  init(data: TimeAttackInit): void {
    this.username = data.username;
    this.score = 0;
    this.clicks = 0;
    this.ended = false;
    this.ready = false;
    this.startedAt = Date.now();
  }

  create(): void {
    drawSceneBackground(this);
    this.hud = new HUD(this, { showTimer: true });
    this.hud.setScore(0);
    this.hud.setTimer(TIME_ATTACK_SECONDS);
    this.loadingText = this.add
      .text(512, 64, "connecting...", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "14px",
        color: "#93a4c4",
      })
      .setOrigin(0.5);

    void this.initializeSessionAndSpawner();
  }

  private async initializeSessionAndSpawner(): Promise<void> {
    let seed = seedFromString(`${this.username}:${Date.now()}`);
    try {
      const session = await startSession("time_attack");
      this.sessionId = session.sessionId;
      this.signKey = session.signKey;
      seed = session.seed >>> 0;
      this.startedAt = session.startedAt;
    } catch (err) {
      console.warn("[adpocalypse] start-session failed, going offline", err);
      this.sessionId = "";
      this.signKey = "";
      this.startedAt = Date.now();
    }

    this.spawner = new AdSpawner(this, createRng(seed), {
      onRealClose: () => this.handleReal(),
      onFakeClose: () => this.handleFake(),
    });
    this.spawner.start();
    this.ready = true;
    this.loadingText?.destroy();
    this.loadingText = undefined;
  }

  update(time: number, delta: number): void {
    if (!this.ready) return;
    this.spawner?.update(time, delta);
    if (this.ended) return;
    const elapsed = (Date.now() - this.startedAt) / 1000;
    const remaining = TIME_ATTACK_SECONDS - elapsed;
    this.hud?.setTimer(remaining);
    if (remaining <= 0) this.endGame();
  }

  private handleReal(): void {
    if (this.ended) return;
    this.score += 1;
    this.clicks += 1;
    this.hud?.setScore(this.score);
  }

  private handleFake(): void {
    if (this.ended) return;
    this.clicks += 1;
    this.score = Math.max(0, this.score - 1);
    this.hud?.setScore(this.score);
    this.cameras.main.shake(120, 0.008);
  }

  private endGame(): void {
    if (this.ended) return;
    this.ended = true;
    this.spawner?.destroyAll();
    const durationMs = Date.now() - this.startedAt;
    this.scene.start("GameOver", {
      mode: "time_attack",
      score: this.score,
      clicks: this.clicks,
      durationMs,
      sessionId: this.sessionId,
      signKey: this.signKey,
      username: this.username,
    });
  }

  shutdown(): void {
    this.spawner?.destroyAll();
    this.hud?.destroy();
    this.loadingText?.destroy();
  }
}
