import Phaser from "phaser";
import { COLORS } from "../config";
import { randomChoice, randomInt } from "../lib/rng";

export type AdStyle = "banner" | "popup" | "video" | "cookie" | "newsletter";

export interface AdOptions {
  rng: () => number;
  trapProbability: number;
  worldWidth: number;
  worldHeight: number;
  hudHeight: number;
}

export interface AdCloseResult {
  result: "real" | "fake";
}

interface CloseVisualStyle {
  bgColor: number;
  bgAlpha: number;
  borderColor: number;
  borderAlpha: number;
  crossColor: number;
  crossAlpha: number;
}

const STYLE_POOL: AdStyle[] = ["banner", "popup", "video", "cookie", "newsletter"];

const HEADLINES: Record<AdStyle, string[]> = {
  banner: [
    "DOCTORS HATE THIS",
    "1 WEIRD TRICK",
    "YOU WON'T BELIEVE #4",
    "LOSE 30LBS IN A WEEK",
  ],
  popup: [
    "CONGRATS! YOU WON!",
    "CLAIM YOUR PRIZE",
    "FREE iPHONE WAITING",
    "YOU ARE VISITOR #1,000,000",
  ],
  video: [
    "YOUR AD WILL BEGIN SHORTLY",
    "SKIP IN 5...4...3...",
    "SPONSORED CONTENT",
  ],
  cookie: [
    "We value your privacy.",
    "We and our 1,847 partners",
    "Manage your preferences",
  ],
  newsletter: [
    "JOIN OUR NEWSLETTER",
    "DON'T MISS A POST",
    "SUBSCRIBE FOR 10% OFF",
  ],
};

const SUBLINES: Record<AdStyle, string[]> = {
  banner: ["click here", "limited time", "tap to learn more"],
  popup: ["click OK to claim", "verify now", "tap to continue"],
  video: ["unskippable", "loading sponsor", "advertisement"],
  cookie: [
    "By clicking accept you agree to literally everything.",
    "Reject all (jk you can't)",
  ],
  newsletter: [
    "Get the same email 4 times a week.",
    "Unsubscribe? No.",
  ],
};

export class Ad {
  readonly id: number;
  readonly container: Phaser.GameObjects.Container;
  readonly style: AdStyle;
  private destroyed = false;
  private realCloseZone!: Phaser.GameObjects.Zone;
  private realCloseRect?: Phaser.Geom.Rectangle;
  private fakeCloseZones: Phaser.GameObjects.Zone[] = [];
  private bodyZone!: Phaser.GameObjects.Zone;

  constructor(
    private readonly scene: Phaser.Scene,
    id: number,
    private readonly opts: AdOptions,
    private readonly onClose: (id: number, result: AdCloseResult) => void,
  ) {
    this.id = id;
    this.style = randomChoice(opts.rng, STYLE_POOL);
    this.container = scene.add.container(0, 0);
    this.build();
  }

  private build(): void {
    const { rng, worldWidth, worldHeight, hudHeight } = this.opts;
    const dims = this.dimsForStyle();
    const x = randomInt(rng, 20, Math.max(20, worldWidth - dims.w - 20));
    const y = randomInt(
      rng,
      hudHeight + 10,
      Math.max(hudHeight + 10, worldHeight - dims.h - 10),
    );

    this.container.setPosition(x, y);
    this.drawBackground(dims);
    this.drawContent(dims);
    this.placeBodyZone(dims);
    this.placeRealClose(dims);
    this.maybePlaceFakeClose(dims);
    this.animateIn();
  }

  private dimsForStyle(): { w: number; h: number } {
    switch (this.style) {
      case "banner":
        return { w: 360, h: 90 };
      case "popup":
        return { w: 280, h: 200 };
      case "video":
        return { w: 320, h: 220 };
      case "cookie":
        return { w: 420, h: 150 };
      case "newsletter":
        return { w: 300, h: 180 };
    }
  }

  private fillForStyle(): number {
    switch (this.style) {
      case "banner":
        return 0x1a2845;
      case "popup":
        return 0x14213e;
      case "video":
        return 0x090d17;
      case "cookie":
        return 0x111b30;
      case "newsletter":
        return 0x1f1740;
    }
  }

  private textColorForStyle(): string {
    switch (this.style) {
      case "cookie":
        return "#dce5ff";
      case "banner":
        return "#f2f6ff";
      default:
        return "#ffffff";
    }
  }

  private drawBackground(dims: { w: number; h: number }): void {
    const bg = this.scene.add.graphics();
    bg.fillGradientStyle(
      this.fillForStyle(),
      this.fillForStyle(),
      0x0a1224,
      0x0d162c,
      0.96,
    );
    bg.fillRoundedRect(0, 0, dims.w, dims.h, 12);
    bg.lineStyle(1.5, 0xffffff, 0.16);
    bg.strokeRoundedRect(0, 0, dims.w, dims.h, 12);

    const glow = this.scene.add.graphics();
    glow.fillStyle(0xffffff, 0.05);
    glow.fillRoundedRect(0, 0, dims.w, 34, 12);
    this.container.add(bg);
    this.container.add(glow);
  }

  private drawContent(dims: { w: number; h: number }): void {
    const headline = randomChoice(this.opts.rng, HEADLINES[this.style]);
    const sub = randomChoice(this.opts.rng, SUBLINES[this.style]);
    const color = this.textColorForStyle();

    const title = this.scene.add.text(12, 12, headline, {
      fontFamily: "system-ui, sans-serif",
      fontSize: "18px",
      color,
      fontStyle: "900",
      wordWrap: { width: dims.w - 50 },
    });
    this.container.add(title);

    const subtitle = this.scene.add.text(12, dims.h - 28, sub, {
      fontFamily: "system-ui, sans-serif",
      fontSize: "12px",
      color: this.style === "video" ? "#8ea4d1" : color,
      fontStyle: "500",
      wordWrap: { width: dims.w - 50 },
    });
    this.container.add(subtitle);

    const cta = this.scene.add.graphics();
    cta.fillStyle(this.style === "cookie" ? 0x4f8cff : 0x30476b, 1);
    cta.fillRoundedRect(12, dims.h - 58, 110, 30, 15);
    this.container.add(cta);
    this.container.add(
      this.scene.add
        .text(66, dims.h - 43, this.style === "cookie" ? "Allow all" : "Click here", {
          fontFamily: "system-ui, sans-serif",
          fontSize: "12px",
          color: "#ffffff",
          fontStyle: "700",
        })
        .setOrigin(0.5),
    );

    if (this.style === "video") {
      const playBtn = this.scene.add.graphics();
      playBtn.fillStyle(0x4f8cff, 1);
      playBtn.fillCircle(dims.w / 2, dims.h / 2, 24);
      playBtn.fillStyle(0xffffff, 1);
      playBtn.fillTriangle(
        dims.w / 2 - 8,
        dims.h / 2 - 12,
        dims.w / 2 - 8,
        dims.h / 2 + 12,
        dims.w / 2 + 14,
        dims.h / 2,
      );
      this.container.add(playBtn);
    }
  }

  private placeBodyZone(dims: { w: number; h: number }): void {
    const bodyHit = new Phaser.Geom.Rectangle(0, 0, dims.w, dims.h);
    this.bodyZone = this.scene.add
      .zone(0, 0, dims.w, dims.h)
      .setOrigin(0)
      .setInteractive(bodyHit, Phaser.Geom.Rectangle.Contains);
    this.bodyZone.on("pointerdown", () => {
      this.fail();
    });
    this.container.add(this.bodyZone);
  }

  private placeRealClose(dims: { w: number; h: number }): void {
    const size = randomInt(this.opts.rng, 18, 28);
    const pos = this.pickClosePosition(dims, size);
    const style = randomChoice(this.opts.rng, this.realCloseStyles());
    const close = this.drawCloseGlyph(pos.x, pos.y, size, style);
    this.container.add(close);
    this.realCloseRect = new Phaser.Geom.Rectangle(pos.x, pos.y, size, size);

    const zone = this.scene.add
      .zone(pos.x, pos.y, size, size)
      .setOrigin(0)
      .setInteractive(
        new Phaser.Geom.Rectangle(0, 0, size, size),
        Phaser.Geom.Rectangle.Contains,
      );
    zone.on("pointerdown", (
      _pointer: Phaser.Input.Pointer,
      _x: number,
      _y: number,
      event: Phaser.Types.Input.EventData,
    ) => {
      event.stopPropagation();
      this.success();
    });
    this.container.add(zone);
    this.realCloseZone = zone;
  }

  private maybePlaceFakeClose(dims: { w: number; h: number }): void {
    if (this.opts.rng() > this.opts.trapProbability) return;
    const size = randomInt(this.opts.rng, 16, 26);
    const positions: Array<{ x: number; y: number }> = [
      { x: 6, y: 6 },
      { x: dims.w - size - 6, y: 6 },
      { x: 6, y: dims.h - size - 6 },
      { x: dims.w - size - 6, y: dims.h - size - 6 },
      { x: dims.w / 2 - size / 2, y: 6 },
      { x: dims.w / 2 - size / 2, y: dims.h - size - 6 },
      { x: 8, y: dims.h / 2 - size / 2 },
      { x: dims.w - size - 8, y: dims.h / 2 - size / 2 },
    ];
    const safe = positions.filter((candidate) => {
      if (!this.realCloseRect) return true;
      const fakeRect = new Phaser.Geom.Rectangle(
        candidate.x - 4,
        candidate.y - 4,
        size + 8,
        size + 8,
      );
      return !Phaser.Geom.Intersects.RectangleToRectangle(fakeRect, this.realCloseRect);
    });
    if (safe.length === 0) return;
    const pos = randomChoice(this.opts.rng, safe);
    const style = randomChoice(this.opts.rng, this.fakeCloseStyles());
    const close = this.drawCloseGlyph(pos.x, pos.y, size, style);
    this.container.add(close);

    const zone = this.scene.add
      .zone(pos.x, pos.y, size, size)
      .setOrigin(0)
      .setInteractive(
        new Phaser.Geom.Rectangle(0, 0, size, size),
        Phaser.Geom.Rectangle.Contains,
      );
    zone.on("pointerdown", (
      _pointer: Phaser.Input.Pointer,
      _x: number,
      _y: number,
      event: Phaser.Types.Input.EventData,
    ) => {
      event.stopPropagation();
      this.fail();
    });
    this.container.add(zone);
    this.fakeCloseZones.push(zone);
  }

  private drawCloseGlyph(
    x: number,
    y: number,
    size: number,
    style: CloseVisualStyle,
  ): Phaser.GameObjects.Graphics {
    const g = this.scene.add.graphics();
    if (style.bgAlpha > 0) {
      g.fillStyle(style.bgColor, style.bgAlpha);
      g.fillRoundedRect(x, y, size, size, Math.min(7, size / 2));
    }
    if (style.borderAlpha > 0) {
      g.lineStyle(1.6, style.borderColor, style.borderAlpha);
      g.strokeRoundedRect(x, y, size, size, Math.min(7, size / 2));
    }
    g.lineStyle(2, style.crossColor, style.crossAlpha);
    const pad = Math.max(4, Math.floor(size * 0.22));
    g.beginPath();
    g.moveTo(x + pad, y + pad);
    g.lineTo(x + size - pad, y + size - pad);
    g.moveTo(x + size - pad, y + pad);
    g.lineTo(x + pad, y + size - pad);
    g.strokePath();
    return g;
  }

  private pickClosePosition(
    dims: { w: number; h: number },
    size: number,
  ): { x: number; y: number } {
    const margin = 6;
    const positions: Array<{ x: number; y: number }> = [
      { x: margin, y: margin },
      { x: dims.w - size - margin, y: margin },
      { x: margin, y: dims.h - size - margin },
      { x: dims.w - size - margin, y: dims.h - size - margin },
      { x: dims.w / 2 - size / 2, y: margin },
      { x: dims.w / 2 - size / 2, y: dims.h - size - margin },
      { x: margin, y: dims.h / 2 - size / 2 },
      { x: dims.w - size - margin, y: dims.h / 2 - size / 2 },
    ];
    return randomChoice(this.opts.rng, positions);
  }

  private realCloseStyles(): CloseVisualStyle[] {
    return [
      {
        bgColor: 0xffffff,
        bgAlpha: 0.2,
        borderColor: 0xffffff,
        borderAlpha: 0.45,
        crossColor: 0xffffff,
        crossAlpha: 1,
      },
      {
        bgColor: 0x000000,
        bgAlpha: 0.24,
        borderColor: 0xb9c8e8,
        borderAlpha: 0.42,
        crossColor: 0xe6efff,
        crossAlpha: 0.95,
      },
      {
        bgColor: 0x000000,
        bgAlpha: 0.08,
        borderColor: 0xffffff,
        borderAlpha: 0.18,
        crossColor: 0xd6e5ff,
        crossAlpha: 0.9,
      },
      {
        bgColor: 0x000000,
        bgAlpha: 0,
        borderColor: 0xffffff,
        borderAlpha: 0,
        crossColor: 0xdce8ff,
        crossAlpha: 0.88,
      },
    ];
  }

  private fakeCloseStyles(): CloseVisualStyle[] {
    return [
      {
        bgColor: 0xffffff,
        bgAlpha: 0.16,
        borderColor: 0xffffff,
        borderAlpha: 0.4,
        crossColor: 0xff6f6f,
        crossAlpha: 0.95,
      },
      {
        bgColor: 0x4f8cff,
        bgAlpha: 0.2,
        borderColor: 0x8cb4ff,
        borderAlpha: 0.45,
        crossColor: 0xffffff,
        crossAlpha: 0.95,
      },
      {
        bgColor: 0x000000,
        bgAlpha: 0,
        borderColor: 0xffffff,
        borderAlpha: 0,
        crossColor: 0xffffff,
        crossAlpha: 0.84,
      },
    ];
  }

  private animateIn(): void {
    this.container.setAlpha(0);
    this.container.setScale(0.85);
    this.scene.tweens.add({
      targets: this.container,
      alpha: 1,
      scale: 1,
      duration: 140,
      ease: "Back.easeOut",
    });
  }

  private success(): void {
    if (this.destroyed) return;
    this.flash(COLORS.good);
    this.onClose(this.id, { result: "real" });
    this.destroy(true);
  }

  private fail(): void {
    if (this.destroyed) return;
    this.flash(COLORS.accent);
    this.onClose(this.id, { result: "fake" });
    this.destroy(true);
  }

  private flash(color: number): void {
    const flash = this.scene.add.graphics();
    const b = this.container.getBounds();
    flash.fillStyle(color, 0.5);
    flash.fillRect(b.x, b.y, b.width, b.height);
    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 220,
      onComplete: () => flash.destroy(),
    });
  }

  destroy(animate: boolean): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.realCloseZone?.removeAllListeners();
    this.fakeCloseZones.forEach((z) => z.removeAllListeners());
    this.bodyZone?.removeAllListeners();
    if (!animate) {
      this.container.destroy(true);
      return;
    }
    this.scene.tweens.add({
      targets: this.container,
      alpha: 0,
      scale: 0.7,
      duration: 160,
      ease: "Quad.easeIn",
      onComplete: () => this.container.destroy(true),
    });
  }

  isDestroyed(): boolean {
    return this.destroyed;
  }
}
