import Phaser from 'phaser';
import { PaletteSystem } from '../art/PaletteSystem';
import { SoundManager } from '../audio/SoundManager';
import { GameState } from '../state/GameState';
import { DEPTH } from '../systems/Depths';
import { Emiliano } from './Emiliano';

export interface StunnableSpirit {
  x: number;
  y: number;
  active: boolean;
  stunFromLightPulse: (fromX: number, fromY: number, durationMs: number) => void;
}

export class Chispa extends Phaser.GameObjects.Sprite {
  private target: Emiliano;
  private floatTime = 0;
  private sparkTimer = 0;
  private currentStage = 0;
  public inCutscene = false;

  // Light Pulse (3.5s base cooldown; 1.75s when 3 bonus petals collected!)
  private pulseCooldown = 0;
  private readonly basePulseCooldownMs = 3500;
  private lightBoostTimer = 0;
  private additiveGlow!: Phaser.GameObjects.Image;

  private readonly onStateUpdated = () => {
    this.syncStageWithState(false);
  };

  constructor(scene: Phaser.Scene, x: number, y: number, target: Emiliano, initiallyVisible = true) {
    const stage = GameState.currentLevel === 5 ? 5 : Math.max(0, Math.min(5, GameState.photosCollected));
    super(scene, x, y, `chispa_stage_${stage}`, 0);

    this.target = target;
    this.currentStage = stage;

    scene.add.existing(this);
    this.setDepth(DEPTH.CHISPA);
    this.setVisible(initiallyVisible);
    this.anims.play(`chispa_${this.currentStage}_flap`, true);

    this.additiveGlow = scene.add
      .image(x, y, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.45)
      .setAlpha(0.5)
      .setDepth(DEPTH.CHISPA - 1)
      .setVisible(initiallyVisible);

    GameState.on('state-updated', this.onStateUpdated);
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      GameState.off('state-updated', this.onStateUpdated);
    });
  }

  private getEffectiveMaxCooldown(): number {
    return GameState.hasPulseBuff() ? this.basePulseCooldownMs * 0.5 : this.basePulseCooldownMs;
  }

  public getPulseReadyRatio(): number {
    return 1 - Math.min(1, this.pulseCooldown / this.getEffectiveMaxCooldown());
  }

  public getLightRadiusBonus(): number {
    if (this.lightBoostTimer <= 0) return 0;
    return Math.sin(Math.min(1, this.lightBoostTimer / 600) * (Math.PI / 2)) * 58;
  }

  public syncStageWithState(emitBurst = false): void {
    const nextStage =
      GameState.currentLevel === 5 ? 5 : Math.max(0, Math.min(5, GameState.photosCollected));

    if (nextStage !== this.currentStage) {
      this.currentStage = nextStage;
      this.setTexture(`chispa_stage_${this.currentStage}`);
      if (!this.inCutscene) {
        this.anims.play(`chispa_${this.currentStage}_flap`, true);
      }
      if (emitBurst) {
        this.burstSparks(20);
      }
    }
  }

  public forceFullFestivalStage(): void {
    this.currentStage = 5;
    this.setTexture('chispa_stage_5');
    this.anims.play('chispa_5_flap', true);
  }

  public awakenAt(x: number, y: number): void {
    this.setPosition(x, y);
    this.setScale(0.2);
    this.setAlpha(0);
    this.setVisible(true);
    this.additiveGlow.setVisible(true);
    this.scene.tweens.add({
      targets: this,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      y: y - 16,
      duration: 680,
      ease: 'Back.easeOut'
    });
    this.burstSparks(22);
  }

  /**
   * Chispa's Light Pulse (X / J):
   * Emits a warm circular wave that STUNS and pushes nearby Shadows for 2.2s (harmless while stunned!)
   * and expands vision / guides toward the objective in Level 3.
   */
  public tryTriggerLightPulse(
    enemies: StunnableSpirit[],
    guideTarget?: { x: number; y: number }
  ): boolean {
    if (!this.visible || this.inCutscene || this.pulseCooldown > 0) return false;

    this.pulseCooldown = this.getEffectiveMaxCooldown();
    this.lightBoostTimer = 3400;
    SoundManager.playLightPulse();
    this.burstSparks(16);

    const ring = this.scene.add.graphics().setDepth(DEPTH.LIGHT_GLOW);
    ring.setBlendMode(Phaser.BlendModes.ADD);
    const wave = { r: 8, alpha: 0.95 };
    this.scene.tweens.add({
      targets: wave,
      r: 118,
      alpha: 0,
      duration: 460,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        ring.clear();
        ring.lineStyle(3, 0xfde047, wave.alpha);
        ring.strokeCircle(this.x, this.y, wave.r);
        ring.lineStyle(1, 0xffffff, wave.alpha * 0.8);
        ring.strokeCircle(this.x, this.y, wave.r * 0.76);
      },
      onComplete: () => ring.destroy()
    });

    for (const e of enemies) {
      if (!e.active) continue;
      const dist = Phaser.Math.Distance.Between(this.x, this.y, e.x, e.y);
      if (dist <= 122) {
        e.stunFromLightPulse(this.x, this.y, 2200);
      }
    }

    if (guideTarget) {
      const ang = Math.atan2(guideTarget.y - this.y, guideTarget.x - this.x);
      for (let i = 0; i < 4; i++) {
        const wisp = this.scene.add
          .image(this.x, this.y, 'pixel_spark')
          .setDepth(DEPTH.LIGHT_GLOW)
          .setTint(0xfde047)
          .setScale(1.3 - i * 0.15);
        this.scene.tweens.add({
          targets: wisp,
          x: this.x + Math.cos(ang) * (62 + i * 18),
          y: this.y + Math.sin(ang) * (62 + i * 18),
          alpha: 0,
          duration: 780 + i * 90,
          ease: 'Sine.easeOut',
          onComplete: () => wisp.destroy()
        });
      }
    }

    return true;
  }

  public burstSparks(count = 12): void {
    const colors = PaletteSystem.getChispaSparkColors(this.currentStage);
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const dist = 12 + Math.random() * 22;
      const p = this.scene.add
        .image(this.x, this.y, 'pixel_spark')
        .setDepth(DEPTH.PARTICLES)
        .setTint(colors[i % colors.length]);

      this.scene.tweens.add({
        targets: p,
        x: this.x + Math.cos(angle) * dist,
        y: this.y + Math.sin(angle) * dist,
        alpha: 0,
        duration: 460 + Math.random() * 240,
        onComplete: () => p.destroy()
      });
    }
  }

  public update(delta: number): void {
    if (!this.visible || GameState.paused) return;

    if (this.pulseCooldown > 0) {
      this.pulseCooldown = Math.max(0, this.pulseCooldown - delta);
    }
    if (this.lightBoostTimer > 0) {
      this.lightBoostTimer = Math.max(0, this.lightBoostTimer - delta);
    }

    GameState.updateCooldowns(this.target.getDashReadyRatio(), this.getPulseReadyRatio());

    if (this.inCutscene) {
      this.additiveGlow.setPosition(this.x, this.y);
      return;
    }

    this.floatTime += delta * 0.0048;

    const desiredX = this.target.x - this.target.facingDir * 19;
    const desiredY = this.target.y - 14 + Math.sin(this.floatTime) * 3.8;

    const prevX = this.x;
    const lerp = 1 - Math.pow(0.0011, delta / 1000);
    this.x = Phaser.Math.Linear(this.x, desiredX, lerp);
    this.y = Phaser.Math.Linear(this.y, desiredY, lerp);
    this.setFlipX(this.target.facingDir < 0);

    // Subtle expressive tilt based on horizontal flight velocity!
    const vx = (this.x - prevX) / Math.max(0.001, delta / 1000);
    this.setRotation(Phaser.Math.Clamp(vx * 0.0015, -0.22, 0.22));

    this.additiveGlow.setPosition(this.x, this.y);
    this.additiveGlow.setScale(this.pulseCooldown <= 0 ? 0.55 + Math.sin(this.floatTime * 2) * 0.06 : 0.34);
    this.additiveGlow.setAlpha(this.pulseCooldown <= 0 ? 0.6 : 0.25);

    this.sparkTimer -= delta;
    if (this.sparkTimer <= 0) {
      this.sparkTimer = 115;
      const colors = PaletteSystem.getChispaSparkColors(this.currentStage);
      const col = colors[Math.floor(Math.random() * colors.length)];
      const dot = this.scene.add
        .image(
          this.x + Phaser.Math.Between(-5, 5),
          this.y + Phaser.Math.Between(-4, 5),
          'pixel_dot'
        )
        .setDepth(DEPTH.CHISPA - 1)
        .setTint(col)
        .setAlpha(0.88);

      this.scene.tweens.add({
        targets: dot,
        y: dot.y + 8,
        alpha: 0,
        duration: 480,
        onComplete: () => dot.destroy()
      });
    }
  }

  public playShootingStarFinale(altarX: number, altarY: number, onComplete: () => void): void {
    this.inCutscene = true;
    this.setRotation(0);
    this.forceFullFestivalStage();

    const startX = this.x;
    const startY = this.y;
    const apexX = altarX;
    const apexY = altarY - 68;
    // Chispa's 4 unlocked memory colors: Gold, Alebrije Orange, Crimson-Violet, Celestial Blue!
    const fourMemoryColors = [0xfde047, 0xf97316, 0xd946ef, 0x38bdf8];
    const spiralState = { p: 0 };
    let spiralTick = 0;

    // Phase 1: 3-Turn Ascending Spiral shedding 4-color spark rings!
    this.scene.tweens.add({
      targets: spiralState,
      p: 1,
      duration: 1850,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        const p = spiralState.p;
        const angle = p * Math.PI * 2 * 3; // 3 full graceful spiral turns!
        const radius = Math.sin(p * Math.PI) * 28;
        const baseX = Phaser.Math.Linear(startX, apexX, p);
        const baseY = Phaser.Math.Linear(startY, apexY, p);

        this.setPosition(baseX + Math.cos(angle) * radius, baseY + Math.sin(angle) * (radius * 0.42));
        this.setRotation(Math.cos(angle) * 0.25);
        this.additiveGlow.setPosition(this.x, this.y);
        this.additiveGlow.setScale(0.75 + p * 0.65);
        this.additiveGlow.setAlpha(0.75);

        spiralTick++;
        if (spiralTick % 5 === 0) {
          const ringCol = fourMemoryColors[(spiralTick / 5) % fourMemoryColors.length | 0];
          for (let k = 0; k < 4; k++) {
            const a = angle + (Math.PI * 2 * k) / 4;
            const sp = this.scene.add
              .image(this.x, this.y, 'pixel_spark')
              .setDepth(DEPTH.LIGHT_GLOW)
              .setTint(ringCol)
              .setScale(0.95);
            this.scene.tweens.add({
              targets: sp,
              x: this.x + Math.cos(a) * 16,
              y: this.y + Math.sin(a) * 10 + 8,
              alpha: 0,
              duration: 560,
              onComplete: () => sp.destroy()
            });
          }
        }
      },
      onComplete: () => {
        // Phase 2: Soft White-Gold Flash & Transformation into Multicolored Shooting Star!
        SoundManager.playShootingStar();
        const cam = this.scene.cameras.main;
        cam.flash(520, 255, 250, 205, true);

        const bloom = this.scene.add
          .image(this.x, this.y, 'warm_glow_circle')
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(DEPTH.LIGHT_GLOW + 1)
          .setScale(0.4)
          .setAlpha(1);
        this.scene.tweens.add({
          targets: bloom,
          scaleX: 2.8,
          scaleY: 2.8,
          alpha: 0,
          duration: 680,
          ease: 'Cubic.easeOut',
          onComplete: () => bloom.destroy()
        });

        this.burstSparks(32);
        this.setTexture('chispa_star');
        this.anims.play('chispa_star_fly', true);
        this.setFlipX(false);

        // Phase 3: Sweeping Shooting Star Arc across the Starry Sky with Long Comet Tail!
        const sX = this.x;
        const sY = this.y;
        const controlX = cam.scrollX + 74;
        const controlY = cam.scrollY - 12;
        const endX = cam.scrollX + 456;
        const endY = cam.scrollY + 18;

        const trailColors = [0xffffff, 0xfef08a, 0xfde047, 0xf97316, 0xec4899, 0xa855f7, 0x38bdf8];
        let stepCount = 0;
        const tweenState = { t: 0 };

        this.scene.tweens.add({
          targets: tweenState,
          t: 1,
          duration: 2800,
          ease: 'Sine.easeInOut',
          onUpdate: () => {
            const t = tweenState.t;
            const inv = 1 - t;
            const nx = inv * inv * sX + 2 * inv * t * controlX + t * t * endX;
            const ny = inv * inv * sY + 2 * inv * t * controlY + t * t * endY;

            const ang = Math.atan2(ny - this.y, nx - this.x);
            this.setRotation(ang);
            this.setPosition(nx, ny);
            this.additiveGlow.setPosition(nx, ny);

            stepCount++;
            for (let b = 0; b < 2; b++) {
              const col = trailColors[(stepCount + b * 2) % trailColors.length];
              const star = this.scene.add
                .image(
                  nx + Phaser.Math.Between(-3, 3),
                  ny + Phaser.Math.Between(-3, 3),
                  b === 0 ? 'pixel_spark' : 'pixel_dot'
                )
                .setDepth(DEPTH.LIGHT_GLOW)
                .setTint(col)
                .setScale(b === 0 ? 1.1 : 1.3);
              this.scene.tweens.add({
                targets: star,
                x: star.x - Math.cos(ang) * Phaser.Math.Between(10, 26),
                y: star.y + Phaser.Math.Between(4, 16),
                alpha: 0,
                scale: 0.3,
                duration: 1450,
                onComplete: () => star.destroy()
              });
            }
          },
          onComplete: () => {
            this.setVisible(false);
            this.additiveGlow.setVisible(false);
            this.burstSparks(36);
            cam.flash(720, 254, 240, 138, true);
            this.scene.time.delayedCall(650, onComplete);
          }
        });
      }
    });
  }

  public override destroy(fromScene?: boolean): void {
    this.additiveGlow?.destroy();
    super.destroy(fromScene);
  }
}
