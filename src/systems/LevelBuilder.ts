import Phaser from 'phaser';
import { PaletteSystem } from '../art/PaletteSystem';
import { SoundManager } from '../audio/SoundManager';
import { GameState } from '../state/GameState';
import { UIOverlay } from '../ui/UIOverlay';
import { DEPTH } from './Depths';

export type PlatformStyle =
  | 'ash_stone'
  | 'ash_roof'
  | 'alley_stone'
  | 'alley_balcony'
  | 'clay_roof'
  | 'wood_beam'
  | 'fiesta_stone'
  | 'fiesta_roof'
  | 'marigold_bridge';

export interface MovingPlatformSpec {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  durationMs: number;
}

/**
 * MovingPlatformController powered strictly by Arcade Physics velocity (`body.setVelocityX/Y`,
 * `immovable: true`, `allowGravity: false`, `setFriction(1, 1)`), reversing cleanly at bounds
 * `[minX, maxX]` / `[minY, maxY]`. Zero manual x/y tween jitter or physics desync!
 */
export class MovingPlatformController {
  public readonly sprite: Phaser.Physics.Arcade.Image;

  private minX: number;
  private maxX: number;
  private minY: number;
  private maxY: number;
  private speedX: number;
  private speedY: number;
  private dirX: 1 | -1 = 1;
  private dirY: 1 | -1 = 1;

  constructor(
    scene: Phaser.Scene,
    texKey: string,
    w: number,
    h: number,
    spec: MovingPlatformSpec
  ) {
    const fx = Math.round(spec.fromX);
    const fy = Math.round(spec.fromY);
    const tx = Math.round(spec.toX);
    const ty = Math.round(spec.toY);

    this.minX = Math.min(fx, tx);
    this.maxX = Math.max(fx, tx);
    this.minY = Math.min(fy, ty);
    this.maxY = Math.max(fy, ty);

    const durSec = Math.max(0.5, spec.durationMs / 1000);
    this.speedX = (this.maxX - this.minX) / durSec;
    this.speedY = (this.maxY - this.minY) / durSec;
    this.dirX = tx >= fx ? 1 : -1;
    this.dirY = ty >= fy ? 1 : -1;

    this.sprite = scene.physics.add
      .image(fx, fy, texKey)
      .setOrigin(0, 0)
      .setDepth(DEPTH.PLATFORMS);

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setFriction(1, 1); // Transfers 100% of Arcade velocity cleanly to Emiliano!
    body.setSize(w, h, false);
    body.setOffset(0, 0);
    body.checkCollision.down = false;
    body.checkCollision.left = false;
    body.checkCollision.right = false;
    body.setVelocity(this.dirX * this.speedX, this.dirY * this.speedY);
  }

  public update(): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    if (!body) return;

    if (GameState.paused) {
      body.setVelocity(0, 0);
      return;
    }

    if (this.speedX > 0) {
      if (this.sprite.x >= this.maxX && this.dirX > 0) {
        this.sprite.x = this.maxX;
        this.dirX = -1;
      } else if (this.sprite.x <= this.minX && this.dirX < 0) {
        this.sprite.x = this.minX;
        this.dirX = 1;
      }
    }

    if (this.speedY > 0) {
      if (this.sprite.y >= this.maxY && this.dirY > 0) {
        this.sprite.y = this.maxY;
        this.dirY = -1;
      } else if (this.sprite.y <= this.minY && this.dirY < 0) {
        this.sprite.y = this.minY;
        this.dirY = 1;
      }
    }

    body.setVelocity(this.dirX * this.speedX, this.dirY * this.speedY);
  }
}

export class LooseTileHazard {
  public readonly sprite: Phaser.Physics.Arcade.Image;
  private warningShadow: Phaser.GameObjects.Rectangle;
  private startX: number;
  private startY: number;
  private groundY: number;
  private state: 'waiting' | 'telegraph' | 'falling' | 'cooldown' = 'waiting';
  private timer = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, groundY: number, initialDelay = 0) {
    this.startX = Math.round(x);
    this.startY = Math.round(y);
    this.groundY = Math.round(groundY);
    this.timer = initialDelay;

    const texKey = LevelBuilder.ensureBlockTexture(scene, 14, 10, 'clay_roof');
    this.sprite = scene.physics.add
      .image(this.startX, this.startY, texKey)
      .setOrigin(0, 0)
      .setDepth(DEPTH.ENEMIES);

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setSize(14, 10, false);
    body.setOffset(0, 0);

    this.warningShadow = scene.add
      .rectangle(this.startX + 7, this.groundY - 2, 16, 4, 0xef4444, 0)
      .setDepth(DEPTH.INTERACTABLES);
  }

  public isDangerous(): boolean {
    return this.state === 'falling';
  }

  public update(delta: number, playerX: number): void {
    if (GameState.paused || !this.sprite.active) return;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;

    if (this.state === 'waiting') {
      if (this.timer > 0) {
        this.timer -= delta;
        return;
      }
      if (Math.abs(playerX - (this.startX + 7)) < 68) {
        this.state = 'telegraph';
        this.timer = 550;
        SoundManager.playStep('stone');
      }
    } else if (this.state === 'telegraph') {
      this.timer -= delta;
      this.sprite.x = this.startX + (Math.floor(this.timer / 40) % 2 === 0 ? -1 : 1);
      this.warningShadow.setFillStyle(0xef4444, 0.55);
      if (this.timer <= 0) {
        this.state = 'falling';
        this.sprite.x = this.startX;
        body.setVelocityY(215);
      }
    } else if (this.state === 'falling') {
      if (this.sprite.y >= this.groundY - 10) {
        this.state = 'cooldown';
        this.timer = 2400;
        body.setVelocityY(0);
        this.sprite.setVisible(false);
        this.warningShadow.setFillStyle(0xef4444, 0);
      }
    } else if (this.state === 'cooldown') {
      this.timer -= delta;
      if (this.timer <= 0) {
        this.state = 'waiting';
        this.sprite.setPosition(this.startX, this.startY);
        this.sprite.setVisible(true);
        body.reset(this.startX, this.startY);
      }
    }
  }
}

export class WindUpdraft {
  public readonly bounds: Phaser.Geom.Rectangle;
  private particleTimer = 0;
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene, x: number, y: number, width: number, height: number) {
    this.scene = scene;
    this.bounds = new Phaser.Geom.Rectangle(x, y, width, height);

    const g = scene.add.graphics().setDepth(DEPTH.BG_PROPS + 1);
    g.fillStyle(0x38bdf8, 0.08);
    g.fillRect(x, y, width, height);
    g.lineStyle(1, 0xfde047, 0.28);
    g.strokeRect(x + 2, y, width - 4, height);
  }

  public update(delta: number): void {
    if (GameState.paused) return;
    this.particleTimer -= delta;
    if (this.particleTimer <= 0) {
      this.particleTimer = 115;
      const px = Phaser.Math.Between(this.bounds.left + 4, this.bounds.right - 4);
      const py = this.bounds.bottom - 4;
      const colors = [0xfde047, 0xf472b6, 0x38bdf8, 0xa855f7];
      const p = this.scene.add
        .image(px, py, 'pixel_dot')
        .setDepth(DEPTH.PARTICLES)
        .setTint(colors[Math.floor(Math.random() * colors.length)])
        .setAlpha(0.85);
      this.scene.tweens.add({
        targets: p,
        y: this.bounds.top + 4,
        alpha: 0,
        duration: 640,
        onComplete: () => p.destroy()
      });
    }
  }
}

export class LevelBuilder {
  public static configureWorldBounds(
    scene: Phaser.Scene,
    worldWidth: number,
    worldHeight: number,
    allowBottomPitFall = true
  ): void {
    scene.physics.world.setBounds(
      0,
      0,
      worldWidth,
      worldHeight,
      true,
      true,
      true,
      !allowBottomPitFall
    );
    scene.cameras.main.setBounds(0, 0, worldWidth, worldHeight);

    if (allowBottomPitFall) {
      const pit = scene.add.graphics().setDepth(DEPTH.PLATFORMS - 1);
      pit.fillStyle(0x05040a, 0.85);
      pit.fillRect(0, worldHeight - 6, worldWidth, 12);
    }
  }

  public static setupF1Debug(scene: Phaser.Scene): void {
    scene.physics.world.drawDebug = false;
    if (scene.physics.world.debugGraphic) {
      scene.physics.world.debugGraphic.clear();
      scene.physics.world.debugGraphic.setVisible(false);
    }

    scene.input.keyboard?.on('keydown-F1', (ev: KeyboardEvent) => {
      ev.preventDefault();
      if (!scene.physics.world.debugGraphic) {
        scene.physics.world.createDebugGraphic();
      }
      const next = !scene.physics.world.drawDebug;
      scene.physics.world.drawDebug = next;
      scene.physics.world.debugGraphic.setDepth(DEPTH.DEBUG);
      scene.physics.world.debugGraphic.setVisible(next);
      if (!next) {
        scene.physics.world.debugGraphic.clear();
      }
      GameState.debugHitboxes = next;
      UIOverlay.syncHud();
    });
  }

  public static addSolidPlatform(
    scene: Phaser.Scene,
    group: Phaser.Physics.Arcade.StaticGroup,
    x: number,
    y: number,
    width: number,
    height: number,
    style: PlatformStyle
  ): Phaser.Physics.Arcade.Image {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iw = Math.max(8, Math.round(width));
    const ih = Math.max(8, Math.round(height));

    const texKey = this.ensureBlockTexture(scene, iw, ih, style);
    const img = scene.add.image(ix, iy, texKey).setOrigin(0, 0).setDepth(DEPTH.PLATFORMS);
    scene.physics.add.existing(img, true);
    group.add(img);

    const body = img.body as Phaser.Physics.Arcade.StaticBody;
    body.setSize(iw, ih, false);
    body.setOffset(0, 0);
    body.position.set(ix, iy);
    body.updateFromGameObject();

    if (style === 'alley_balcony' && iw >= 48) {
      const rail = scene.add.graphics().setDepth(DEPTH.PLATFORMS - 1);
      rail.lineStyle(1, 0x1e1b2e, 0.9);
      rail.strokeRect(ix + 3, iy - 8, iw - 6, 8);
      for (let rx = ix + 9; rx < ix + iw - 6; rx += 8) {
        rail.lineBetween(rx, iy - 8, rx, iy);
      }
      rail.fillStyle(0xf7ad6a, 0.65);
      rail.fillRect(ix + 2, iy - 9, iw - 4, 1);
    }

    return img as unknown as Phaser.Physics.Arcade.Image;
  }

  public static addOneWayPlatform(
    scene: Phaser.Scene,
    group: Phaser.Physics.Arcade.StaticGroup,
    x: number,
    y: number,
    width: number,
    height: number,
    style: PlatformStyle
  ): Phaser.Physics.Arcade.Image {
    const img = this.addSolidPlatform(scene, group, x, y, width, height, style);
    const body = img.body as Phaser.Physics.Arcade.StaticBody;
    body.checkCollision.down = false;
    body.checkCollision.left = false;
    body.checkCollision.right = false;
    return img;
  }

  public static addMovingPlatform(
    scene: Phaser.Scene,
    width: number,
    height: number,
    style: PlatformStyle,
    spec: MovingPlatformSpec
  ): MovingPlatformController {
    const iw = Math.max(16, Math.round(width));
    const ih = Math.max(8, Math.round(height));
    const texKey = this.ensureBlockTexture(scene, iw, ih, style);
    return new MovingPlatformController(scene, texKey, iw, ih, spec);
  }

  public static ensureBlockTexture(
    scene: Phaser.Scene,
    w: number,
    h: number,
    style: PlatformStyle
  ): string {
    const key = `plat_${style}_${w}x${h}`;
    if (scene.textures.exists(key)) return key;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    const rampMap: Record<PlatformStyle, keyof typeof PaletteSystem.MATERIALS> = {
      ash_stone: 'ashStone',
      ash_roof: 'ashStone',
      alley_stone: 'volcanicStone',
      alley_balcony: 'terracotta',
      clay_roof: 'clayRoof',
      wood_beam: 'wetWood',
      fiesta_stone: 'fiestaStone',
      fiesta_roof: 'clayRoof',
      marigold_bridge: 'terracotta'
    };

    const ramp = PaletteSystem.MATERIALS[rampMap[style]];

    ctx.fillStyle = ramp.deepShadow;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = ramp.mid;
    ctx.fillRect(1, 2, w - 2, h - 3);
    if (h >= 10) {
      ctx.fillStyle = ramp.shadow;
      ctx.fillRect(1, Math.floor(h * 0.52), w - 2, h - 1 - Math.floor(h * 0.52));
    }

    ctx.fillStyle = ramp.highlight;
    ctx.fillRect(1, 1, w - 2, 2);
    ctx.fillRect(1, 1, 1, Math.min(h - 2, 6));
    ctx.fillStyle = ramp.light;
    ctx.fillRect(1, 3, w - 2, 2);

    if (style === 'ash_roof' || style === 'clay_roof' || style === 'fiesta_roof') {
      for (let rx = 2; rx < w - 4; rx += 7) {
        ctx.fillStyle = ramp.highlight;
        ctx.fillRect(rx, 1, 5, 2);
        ctx.fillStyle = style === 'ash_roof' ? '#e2e8f0' : '#fef08a';
        ctx.fillRect(rx + 1, 1, 2, 1);
        ctx.fillStyle = ramp.deepShadow;
        ctx.fillRect(rx + 5, 2, 2, 5);
      }
    } else if (style === 'marigold_bridge') {
      // Lush cempasúchil carpet bridge with illuminated stone curb & layered petals
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(1, 0, w - 2, 2);
      for (let px = 2; px < w - 4; px += 5) {
        ctx.fillStyle = px % 10 === 2 ? '#fde047' : px % 15 === 0 ? '#ec4899' : '#f97316';
        ctx.fillRect(px, 1, 4, 3);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(px + 1, 0, 2, 1);
      }
      ctx.fillStyle = ramp.deepShadow;
      for (let ax = 10; ax < w - 10; ax += 22) {
        ctx.fillRect(ax, 6, 1, h - 8);
      }
    } else {
      // Illuminated sidewalk curb (banqueta) at top 4px + varied cobblestone masonry below!
      const isGroundSlab = h >= 20 && (style === 'ash_stone' || style === 'alley_stone' || style === 'fiesta_stone');
      if (isGroundSlab) {
        ctx.fillStyle = ramp.highlight;
        ctx.fillRect(1, 1, w - 2, 2);
        ctx.fillStyle = ramp.light;
        ctx.fillRect(1, 3, w - 2, 2);
        ctx.fillStyle = ramp.deepShadow;
        ctx.fillRect(1, 5, w - 2, 1);
        for (let cx = 14; cx < w - 4; cx += 18) {
          ctx.fillStyle = ramp.shadow;
          ctx.fillRect(cx, 1, 1, 4);
        }
      }

      // Irregular cobblestones (adoquines) with multi-size & multi-tone variation
      const startRow = isGroundSlab ? 7 : 5;
      for (let rowY = startRow; rowY < h - 3; rowY += 6) {
        ctx.fillStyle = ramp.deepShadow;
        ctx.fillRect(1, rowY + 5, w - 2, 1);
        let colX = 2 + ((rowY * 5) % 7);
        let idx = rowY;
        while (colX < w - 5) {
          const stoneW = 6 + ((idx * 7) % 7); // 6..12 px varied stones!
          const drawW = Math.min(stoneW, w - 2 - colX);
          const tonePick = (idx * 13 + rowY) % 4;
          ctx.fillStyle =
            tonePick === 0 ? ramp.light : tonePick === 1 ? ramp.mid : ramp.shadow;
          ctx.fillRect(colX, rowY, drawW - 1, 5);
          ctx.fillStyle = ramp.deepShadow;
          ctx.fillRect(colX + drawW - 1, rowY, 1, 5);
          colX += stoneW;
          idx++;
        }
      }

      // Crack grass tufts & scattered petals for surface contrast!
      if (style === 'ash_stone') {
        for (let gx = 22; gx < w - 10; gx += 42) {
          ctx.fillStyle = '#475569';
          ctx.fillRect(gx, 0, 1, 2);
          ctx.fillRect(gx + 2, 1, 1, 1);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(gx + 14, 1, 2, 1);
        }
      } else if (style === 'alley_stone') {
        for (let mx = 16; mx < w - 10; mx += 34) {
          ctx.fillStyle = '#15803d';
          ctx.fillRect(mx, 1, 4, 2);
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(mx + 1, 0, 2, 2);
          if (mx % 68 === 16) {
            ctx.fillStyle = '#f97316';
            ctx.fillRect(mx + 15, 1, 2, 1);
          }
        }
      } else if (style === 'fiesta_stone') {
        for (let px = 4; px < w - 6; px += 11) {
          const c = px % 33 === 4 ? '#ec4899' : px % 22 === 4 ? '#fde047' : '#f97316';
          ctx.fillStyle = c;
          ctx.fillRect(px, 1, 3, 2);
          if (px % 22 === 15) {
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(px, 0, 1, 2);
          }
        }
      }
    }

    scene.textures.addCanvas(key, canvas);
    return key;
  }

  public static addGlowingStreetlamp(
    scene: Phaser.Scene,
    x: number,
    groundY: number,
    lit = true
  ): { lampX: number; lampTopY: number } {
    const ix = Math.round(x);
    const iy = Math.round(groundY);
    const texKey = !lit
      ? 'lamp_wrought_unlit'
      : scene.scene.key === 'Level5FestivalScene'
        ? 'lamp_wrought_fiesta'
        : 'lamp_wrought_warm';

    if (scene.textures.exists(texKey)) {
      scene.add
        .image(ix, iy, texKey)
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.BG_PROPS + 2);
    } else {
      const g = scene.add.graphics().setDepth(DEPTH.BG_PROPS + 2);
      g.fillStyle(0x181426, 1);
      g.fillRect(ix - 1, iy - 64, 3, 64);
      g.fillRect(ix - 5, iy - 72, 11, 9);
    }

    const lanternGlowY = iy - 64;
    if (lit) {
      scene.add
        .image(ix + 4, lanternGlowY, 'warm_glow_circle')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(0.96)
        .setAlpha(0.56)
        .setDepth(DEPTH.LIGHT_GLOW);
    }
    return { lampX: ix + 4, lampTopY: lanternGlowY };
  }
}
