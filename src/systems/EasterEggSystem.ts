import Phaser from 'phaser';
import { SoundManager } from '../audio/SoundManager';
import { Emiliano } from '../entities/Emiliano';
import { InspectableProp } from '../entities/InspectableProp';
import { GameState } from '../state/GameState';
import { DEPTH } from '../systems/Depths';

interface WindowSpiritEntry {
  spirit: Phaser.GameObjects.Image;
  curtain: Phaser.GameObjects.Image;
  wx: number;
  wy: number;
  state: 'idle' | 'surprised' | 'hidden';
  timer: number;
}

interface EyeTrackerEntry {
  body: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;
  eyeL: Phaser.GameObjects.Image;
  eyeR: Phaser.GameObjects.Image;
  baseX: number;
  baseY: number;
  eyeOffsetY: number;
  isXolo: boolean;
  earTimer: number;
  blinkTimer: number;
}

interface MirrorEasterEgg {
  wx: number;
  wy: number;
  reflSprite: Phaser.GameObjects.Sprite;
  heartGlow: Phaser.GameObjects.Image;
}

interface BalconySpiritEasterEgg {
  sprite: Phaser.GameObjects.Sprite;
  halo: Phaser.GameObjects.Image;
  wx: number;
  wy: number;
  greeted: boolean;
}

/**
 * EasterEggSystem ("Un niño vivo en una ciudad de muertos"):
 * 100% decorative & optional `[E]` narrative details — ZERO physics colliders or invisible walls!
 * - Shy calaverita silhouettes behind windows (`< 70 px` head-tilt surprise + curtain close)
 * - Spectral Xoloitzcuintle guardian (ear twitch + luminous eye tracking) & black rooftop cat
 * - Level 1: Cold-air warm breath vapor on Emiliano, stopped 12:00 clock & worn soul-town sign
 * - Level 2: Dusty facade mirror reflecting ONLY Emiliano with a warm pulsing heartbeat
 * - Level 5: Portal mural & waving balcony spirit with candle who dissolves into marigold petals
 */
export class EasterEggSystem {
  public static generateTextures(scene: Phaser.Scene): void {
    const make = (key: string, w: number, h: number, fn: (ctx: CanvasRenderingContext2D) => void) => {
      if (scene.textures.exists(key)) return;
      const tex = scene.textures.createCanvas(key, w, h)!;
      fn(tex.getContext());
      tex.refresh();
    };

    // 1. Translucent Window Calaverita Spirit Silhouette (14x18)
    make('ee_window_calaverita', 14, 18, (ctx) => {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.fillRect(3, 2, 8, 7);
      ctx.fillRect(4, 9, 6, 2);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(4, 4, 2, 2);
      ctx.fillRect(8, 4, 2, 2);
      ctx.fillRect(6, 7, 2, 1);
      ctx.fillStyle = 'rgba(196, 181, 253, 0.72)';
      ctx.fillRect(2, 11, 10, 7);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(4, 1, 2, 1);
      ctx.fillRect(8, 1, 2, 1);
    });

    // 2. Closing Window Curtain Panel (16x22)
    make('ee_window_curtain', 16, 22, (ctx) => {
      ctx.fillStyle = 'rgba(30, 18, 46, 0.92)';
      ctx.fillRect(0, 0, 16, 22);
      ctx.fillStyle = 'rgba(91, 33, 182, 0.55)';
      for (let x = 2; x < 15; x += 4) {
        ctx.fillRect(x, 0, 2, 22);
      }
    });

    // 3. Spectral Xoloitzcuintle Guardian (26x24 x 2 frames for ear twitch!)
    if (!scene.textures.exists('ee_xolo_spirit')) {
      const canvas = document.createElement('canvas');
      canvas.width = 52;
      canvas.height = 24;
      const ctx = canvas.getContext('2d')!;
      for (let f = 0; f < 2; f++) {
        const ox = f * 26;
        const earTilt = f === 1 ? 1 : 0;
        // Spectral indigo-slate body + cyan spirit rim + marigold collar!
        ctx.fillStyle = 'rgba(30, 27, 75, 0.88)';
        ctx.fillRect(ox + 6, 12, 12, 11); // seated torso
        ctx.fillRect(ox + 11, 6, 7, 7); // slender head
        ctx.fillRect(ox + 17, 8, 4, 4); // snout
        ctx.fillRect(ox + 3, 15, 3, 6); // curled tail
        // Tall Xolo ears!
        ctx.fillRect(ox + 11 - earTilt, 1 + earTilt, 2, 5);
        ctx.fillRect(ox + 15 + earTilt, 1, 2, 5);
        // Spirit glow rim
        ctx.fillStyle = 'rgba(125, 211, 252, 0.65)';
        ctx.fillRect(ox + 11, 6, 7, 1);
        ctx.fillRect(ox + 6, 12, 6, 1);
        // Cempasúchil collar
        ctx.fillStyle = '#f97316';
        ctx.fillRect(ox + 10, 12, 7, 2);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(ox + 12, 12, 3, 2);
      }
      scene.textures.addSpriteSheet('ee_xolo_spirit', canvas as unknown as HTMLImageElement, {
        frameWidth: 26,
        frameHeight: 24
      });
    }

    // 4. Black Rooftop Cat (18x16)
    make('ee_rooftop_cat', 18, 16, (ctx) => {
      ctx.fillStyle = '#090712';
      ctx.fillRect(5, 7, 8, 9);
      ctx.fillRect(6, 3, 7, 5);
      ctx.fillRect(6, 1, 2, 2);
      ctx.fillRect(11, 1, 2, 2);
      ctx.fillRect(2, 11, 3, 4);
      ctx.fillRect(1, 9, 2, 3);
      ctx.fillStyle = '#312e81';
      ctx.fillRect(6, 7, 5, 1);
    });

    // 5. Level 1 Weathered Wooden Sign (22x22) & Stopped 12:00 Clock (18x18)
    make('ee_sign_worn', 22, 22, (ctx) => {
      ctx.fillStyle = '#1e212d';
      ctx.fillRect(10, 8, 3, 14);
      ctx.fillStyle = '#383d52';
      ctx.fillRect(2, 3, 18, 9);
      ctx.fillStyle = '#646d87';
      ctx.fillRect(3, 4, 16, 2);
      ctx.fillStyle = '#1e212d';
      ctx.fillRect(5, 7, 11, 1);
      ctx.fillRect(6, 9, 8, 1);
    });

    make('ee_stopped_clock', 18, 18, (ctx) => {
      ctx.fillStyle = '#11131c';
      ctx.fillRect(2, 2, 14, 14);
      ctx.fillStyle = '#4b5269';
      ctx.fillRect(3, 3, 12, 12);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(4, 4, 10, 10);
      // Both hands frozen strictly straight up at 12:00!
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(8, 5, 2, 5);
      ctx.fillRect(8, 4, 1, 1);
    });

    // 6. Level 2 Dusty Colonial Mirror / Vitrine (24x32)
    make('ee_dusty_mirror', 24, 32, (ctx) => {
      ctx.fillStyle = '#29152e';
      ctx.fillRect(0, 2, 24, 30);
      ctx.fillRect(4, 0, 16, 3);
      ctx.fillStyle = '#7c5869';
      ctx.fillRect(1, 3, 22, 28);
      ctx.fillStyle = '#161b33';
      ctx.fillRect(3, 5, 18, 24);
      // Dusty diagonal sheen streaks
      ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.fillRect(5, 7, 4, 1);
      ctx.fillRect(4, 8, 4, 1);
      ctx.fillRect(14, 22, 5, 1);
    });

    // 7. Level 5 Festive Portal Mural (34x22) & Waving Balcony Spirit (18x24 x 2 frames)
    make('ee_festive_mural', 34, 22, (ctx) => {
      ctx.fillStyle = '#3b0764';
      ctx.fillRect(0, 0, 34, 22);
      ctx.fillStyle = '#fbbf24';
      ctx.strokeRect(1, 1, 32, 20);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(13, 5, 8, 8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(15, 7, 4, 4);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(5, 8, 5, 6);
      ctx.fillRect(24, 8, 5, 6);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(6, 16, 22, 2);
    });

    if (!scene.textures.exists('ee_balcony_spirit')) {
      const canvas = document.createElement('canvas');
      canvas.width = 36;
      canvas.height = 24;
      const ctx = canvas.getContext('2d')!;
      for (let f = 0; f < 2; f++) {
        const ox = f * 18;
        const armY = f === 0 ? 8 : 5;
        ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
        ctx.fillRect(ox + 5, 3, 7, 7);
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(ox + 6, 5, 2, 2);
        ctx.fillRect(ox + 9, 5, 2, 2);
        ctx.fillStyle = 'rgba(192, 132, 252, 0.78)';
        ctx.fillRect(ox + 4, 10, 9, 13);
        // Waving arm + warm lit candle in other hand!
        ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
        ctx.fillRect(ox + 13, armY, 3, 5);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(ox + 2, 10, 2, 5);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(ox + 2, 7, 2, 3);
      }
      scene.textures.addSpriteSheet('ee_balcony_spirit', canvas as unknown as HTMLImageElement, {
        frameWidth: 18,
        frameHeight: 24
      });
    }
  }
}

export class EasterEggController {
  private scene: Phaser.Scene;
  private windows: WindowSpiritEntry[] = [];
  private trackers: EyeTrackerEntry[] = [];
  private mirror: MirrorEasterEgg | null = null;
  private balconySpirit: BalconySpiritEasterEgg | null = null;
  private enableColdBreath = false;
  private breathTimer = 1200;

  constructor(scene: Phaser.Scene, options?: { coldBreath?: boolean }) {
    this.scene = scene;
    this.enableColdBreath = Boolean(options?.coldBreath);
  }

  public addWindowSpirit(wx: number, wy: number): void {
    const spirit = this.scene.add
      .image(wx, wy, 'ee_window_calaverita')
      .setDepth(DEPTH.BG_PROPS + 1.2)
      .setAlpha(0.78);
    const curtain = this.scene.add
      .image(wx - 7, wy, 'ee_window_curtain')
      .setOrigin(0, 0.5)
      .setScale(0.15, 1)
      .setAlpha(0.7)
      .setDepth(DEPTH.BG_PROPS + 1.3);

    this.windows.push({ spirit, curtain, wx, wy, state: 'idle', timer: 0 });
  }

  public addSpectralXolo(wx: number, groundY: number): void {
    const body = this.scene.add
      .sprite(wx, groundY, 'ee_xolo_spirit', 0)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.BG_PROPS + 1.5)
      .setAlpha(0.88);
    this.scene.add
      .image(wx, groundY - 10, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.35)
      .setAlpha(0.32)
      .setDepth(DEPTH.LIGHT_GLOW);

    const eyeL = this.scene.add
      .image(wx + 1, groundY - 16, 'pixel_dot')
      .setTint(0x7dd3fc)
      .setScale(0.8)
      .setDepth(DEPTH.BG_PROPS + 1.6);
    const eyeR = this.scene.add
      .image(wx + 4, groundY - 16, 'pixel_dot')
      .setTint(0x7dd3fc)
      .setScale(0.8)
      .setDepth(DEPTH.BG_PROPS + 1.6);

    this.trackers.push({
      body,
      eyeL,
      eyeR,
      baseX: wx + 2,
      baseY: groundY - 16,
      eyeOffsetY: -16,
      isXolo: true,
      earTimer: 1600,
      blinkTimer: 2800
    });
  }

  public addRooftopBlackCat(wx: number, roofY: number): void {
    const body = this.scene.add
      .image(wx, roofY, 'ee_rooftop_cat')
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.BG_PROPS + 1.5);
    const eyeL = this.scene.add
      .image(wx - 1, roofY - 11, 'pixel_dot')
      .setTint(0xfacc15)
      .setScale(0.75)
      .setDepth(DEPTH.BG_PROPS + 1.6);
    const eyeR = this.scene.add
      .image(wx + 2, roofY - 11, 'pixel_dot')
      .setTint(0xfacc15)
      .setScale(0.75)
      .setDepth(DEPTH.BG_PROPS + 1.6);

    this.trackers.push({
      body,
      eyeL,
      eyeR,
      baseX: wx,
      baseY: roofY - 11,
      eyeOffsetY: -11,
      isXolo: false,
      earTimer: 0,
      blinkTimer: 2400
    });
  }

  public addStoppedClock(wx: number, wy: number): void {
    this.scene.add
      .image(wx, wy, 'ee_stopped_clock')
      .setDepth(DEPTH.BG_PROPS + 1.5);
  }

  public addLevel1EntranceSign(propsList: InspectableProp[], wx: number, groundY: number): void {
    propsList.push(
      new InspectableProp(
        this.scene,
        wx,
        groundY - 10,
        'ee_sign_worn',
        'Letrero de madera desgastado',
        '“Pueblo de los que ya cruzaron — Paso reservado a las almas.”'
      )
    );
  }

  public addLevel2LivingMirror(propsList: InspectableProp[], wx: number, groundY: number): void {
    const wy = groundY - 18;
    this.scene.add.image(wx, wy, 'ee_dusty_mirror').setDepth(DEPTH.BG_PROPS + 1.2);

    const reflSprite = this.scene.add
      .sprite(wx, wy + 12, 'emiliano_stage_1', 0)
      .setOrigin(0.5, 1)
      .setScale(0.72)
      .setAlpha(0)
      .setTint(0xfda4af)
      .setDepth(DEPTH.BG_PROPS + 1.3);

    const heartGlow = this.scene.add
      .image(wx, wy + 2, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0xf43f5e)
      .setScale(0.28)
      .setAlpha(0)
      .setDepth(DEPTH.BG_PROPS + 1.4);

    this.mirror = { wx, wy, reflSprite, heartGlow };

    propsList.push(
      new InspectableProp(
        this.scene,
        wx,
        groundY - 8,
        'pixel_dot',
        'Vitrina empolvada',
        'Un corazón latiendo… hace mucho que no se escuchaba uno en este callejón.'
      )
    );
    propsList[propsList.length - 1].sprite.setAlpha(0);
  }

  public addLevel5MuralAndBalconySpirit(
    propsList: InspectableProp[],
    muralX: number,
    muralY: number,
    balconyX: number,
    balconyY: number,
    groundY: number
  ): void {
    this.scene.add.image(muralX, muralY, 'ee_festive_mural').setDepth(DEPTH.BG_PROPS + 1.2);
    propsList.push(
      new InspectableProp(
        this.scene,
        muralX,
        groundY - 8,
        'pixel_dot',
        'Mural en el portal',
        '“Bienvenidos quienes regresan una noche.”'
      )
    );
    propsList[propsList.length - 1].sprite.setAlpha(0);

    const halo = this.scene.add
      .image(balconyX, balconyY - 6, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.6)
      .setAlpha(0.5)
      .setDepth(DEPTH.LIGHT_GLOW);

    const sprite = this.scene.add
      .sprite(balconyX, balconyY, 'ee_balcony_spirit', 0)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.BG_PROPS + 1.5);

    this.balconySpirit = { sprite, halo, wx: balconyX, wy: balconyY, greeted: false };

    propsList.push(
      new InspectableProp(
        this.scene,
        balconyX,
        groundY - 8,
        'candle_prop',
        'Vela caída del balcón',
        '“Tú todavía tienes camino allá afuera, niño… vuelve antes del amanecer.”'
      )
    );
  }

  public update(time: number, delta: number, emiliano: Emiliano): void {
    if (GameState.paused) return;

    // 1. Cold-air warm breath puff from Emiliano in Level 1 (subtle proof he is alive!)
    if (this.enableColdBreath) {
      this.breathTimer -= delta;
      if (this.breathTimer <= 0) {
        this.breathTimer = 2150;
        const bx = emiliano.x + emiliano.facingDir * 6;
        const by = emiliano.y - 9;
        const puff = this.scene.add
          .image(bx, by, 'dust_puff')
          .setDepth(DEPTH.PLAYER + 1)
          .setTint(0xf8fafc)
          .setScale(0.45)
          .setAlpha(0.56);
        this.scene.tweens.add({
          targets: puff,
          x: bx + emiliano.facingDir * 6,
          y: by - 8,
          scaleX: 0.9,
          scaleY: 0.9,
          alpha: 0,
          duration: 920,
          ease: 'Sine.easeOut',
          onComplete: () => puff.destroy()
        });
      }
    }

    // 2. Shy Window Calaverita Silhouettes (< 70 px -> tilt head surprised, then close curtain!)
    for (const w of this.windows) {
      if (w.state === 'idle') {
        w.spirit.y = w.wy + Math.sin(time * 0.003 + w.wx) * 0.8;
        const dist = Phaser.Math.Distance.Between(emiliano.x, emiliano.y, w.wx, w.wy);
        if (dist < 70) {
          w.state = 'surprised';
          w.timer = 340;
          w.spirit.setRotation(emiliano.x < w.wx ? -0.2 : 0.2); // Surprised head tilt!
        }
      } else if (w.state === 'surprised') {
        w.timer -= delta;
        if (w.timer <= 0) {
          w.state = 'hidden';
          this.scene.tweens.add({
            targets: w.spirit,
            alpha: 0,
            x: w.wx + 3,
            duration: 420,
            ease: 'Sine.easeIn'
          });
          this.scene.tweens.add({
            targets: w.curtain,
            scaleX: 1,
            alpha: 0.95,
            duration: 440,
            ease: 'Cubic.easeOut'
          });
        }
      }
    }

    // 3. Spectral Xoloitzcuintle & Rooftop Black Cat tracking Emiliano with luminous eyes!
    for (const tr of this.trackers) {
      const dx = emiliano.x - tr.baseX;
      const dy = emiliano.y - tr.baseY;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const lookX = (dx / dist) * 1.4;
      const lookY = Phaser.Math.Clamp((dy / dist) * 0.9, -1, 1);

      tr.eyeL.setPosition(tr.baseX - 1.5 + lookX, tr.baseY + lookY);
      tr.eyeR.setPosition(tr.baseX + 1.5 + lookX, tr.baseY + lookY);

      if (tr.isXolo && tr.body instanceof Phaser.GameObjects.Sprite) {
        tr.earTimer -= delta;
        if (tr.earTimer <= 0) {
          tr.earTimer = dist < 110 ? 520 : 1700;
          tr.body.setFrame(String(tr.body.frame.name) === '0' ? 1 : 0);
        }
      } else {
        tr.blinkTimer -= delta;
        if (tr.blinkTimer <= 0) {
          tr.blinkTimer = 2700 + (tr.baseX % 900);
          tr.eyeL.setVisible(false);
          tr.eyeR.setVisible(false);
          this.scene.time.delayedCall(140, () => {
            tr.eyeL.setVisible(true);
            tr.eyeR.setVisible(true);
          });
        }
      }
    }

    // 4. Level 2 Dusty Mirror: reflects ONLY Emiliano + a warm pulsing heartbeat!
    if (this.mirror) {
      const dx = emiliano.x - this.mirror.wx;
      if (Math.abs(dx) < 26 && Math.abs(emiliano.y - (this.mirror.wy + 18)) < 34) {
        const proximity = 1 - Math.abs(dx) / 26;
        this.mirror.reflSprite.setPosition(this.mirror.wx + dx * 0.42, this.mirror.wy + 13);
        this.mirror.reflSprite.setFlipX(emiliano.visual.flipX);
        this.mirror.reflSprite.setAlpha(proximity * 0.62);
        const beat = 0.5 + 0.5 * Math.sin(time * 0.011); // Warm living heartbeat!
        this.mirror.heartGlow.setPosition(this.mirror.reflSprite.x, this.mirror.wy + 4);
        this.mirror.heartGlow.setAlpha(proximity * (0.25 + beat * 0.55));
        this.mirror.heartGlow.setScale(0.22 + beat * 0.14);
      } else {
        this.mirror.reflSprite.setAlpha(0);
        this.mirror.heartGlow.setAlpha(0);
      }
    }

    // 5. Level 5 Friendly Balcony Spirit: waves warmly with candle, then dissolves into petals!
    if (this.balconySpirit && !this.balconySpirit.greeted) {
      this.balconySpirit.sprite.setFrame(Math.floor(time / 320) % 2);
      const dist = Math.abs(emiliano.x - this.balconySpirit.wx);
      if (dist < 78) {
        this.balconySpirit.greeted = true;
        SoundManager.playCandleLight();
        const bx = this.balconySpirit.wx;
        const by = this.balconySpirit.wy - 10;

        this.scene.time.delayedCall(650, () => {
          if (!this.balconySpirit) return;
          this.scene.tweens.add({
            targets: [this.balconySpirit.sprite, this.balconySpirit.halo],
            alpha: 0,
            y: '-=8',
            duration: 620,
            onComplete: () => {
              this.balconySpirit?.sprite.setVisible(false);
              this.balconySpirit?.halo.setVisible(false);
            }
          });
          for (let i = 0; i < 12; i++) {
            const pt = this.scene.add
              .image(bx + Phaser.Math.Between(-6, 6), by + Phaser.Math.Between(-6, 6), 'cempasuchil_petal')
              .setDepth(DEPTH.PARTICLES);
            this.scene.tweens.add({
              targets: pt,
              x: pt.x + Phaser.Math.Between(-20, 20),
              y: pt.y - Phaser.Math.Between(10, 26),
              alpha: 0,
              duration: 900,
              onComplete: () => pt.destroy()
            });
          }
        });
      }
    }
  }
}
