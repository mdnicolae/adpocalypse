import Phaser from "phaser";
import { DIFFICULTY, GAME_HEIGHT, GAME_WIDTH } from "../config";
import { Ad, type AdCloseResult } from "./Ad";

export interface AdSpawnerCallbacks {
  onRealClose: (id: number) => void;
  onFakeClose: (id: number) => void;
}

export class AdSpawner {
  private nextId = 1;
  private ads = new Map<number, Ad>();
  private spawnTimer?: Phaser.Time.TimerEvent;
  private elapsedMs = 0;
  private running = false;
  private readonly hudHeight = 64;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly rng: () => number,
    private readonly callbacks: AdSpawnerCallbacks,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.scheduleNext();
  }

  stop(): void {
    this.running = false;
    this.spawnTimer?.remove(false);
    this.spawnTimer = undefined;
  }

  destroyAll(): void {
    this.stop();
    for (const ad of this.ads.values()) ad.destroy(false);
    this.ads.clear();
  }

  update(_time: number, deltaMs: number): void {
    if (!this.running) return;
    this.elapsedMs += deltaMs;
  }

  activeCount(): number {
    let n = 0;
    for (const ad of this.ads.values()) if (!ad.isDestroyed()) n += 1;
    return n;
  }

  private currentSpawnInterval(): number {
    const ramps = Math.floor(this.elapsedMs / DIFFICULTY.difficultyRampMs);
    const interval =
      DIFFICULTY.initialSpawnIntervalMs * Math.pow(DIFFICULTY.spawnRamp, ramps);
    return Math.max(DIFFICULTY.minSpawnIntervalMs, interval);
  }

  private currentTrapProbability(): number {
    const ramps = this.elapsedMs / DIFFICULTY.difficultyRampMs;
    const p = DIFFICULTY.initialTrapProbability + DIFFICULTY.trapRamp * ramps;
    return Math.min(DIFFICULTY.maxTrapProbability, p);
  }

  private scheduleNext(): void {
    if (!this.running) return;
    const delay = this.currentSpawnInterval();
    this.spawnTimer = this.scene.time.delayedCall(delay, () => {
      this.spawnOne();
      this.scheduleNext();
    });
  }

  private spawnOne(): void {
    const id = this.nextId++;
    const ad = new Ad(
      this.scene,
      id,
      {
        rng: this.rng,
        trapProbability: this.currentTrapProbability(),
        worldWidth: GAME_WIDTH,
        worldHeight: GAME_HEIGHT,
        hudHeight: this.hudHeight,
      },
      (closedId, res) => this.handleClose(closedId, res),
    );
    this.ads.set(id, ad);
  }

  private handleClose(id: number, res: AdCloseResult): void {
    this.ads.delete(id);
    if (res.result === "real") {
      this.callbacks.onRealClose(id);
    } else {
      this.callbacks.onFakeClose(id);
    }
  }
}
