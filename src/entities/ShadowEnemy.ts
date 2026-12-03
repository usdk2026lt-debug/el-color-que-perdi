import Phaser from 'phaser';
import { ShadowSpriteArchetype } from '../art/SpriteData';
import { SoundManager } from '../audio/SoundManager';
import { GameState } from '../state/GameState';
import { DEPTH } from '../systems/Depths';
import { StunnableSpirit } from './Chispa';
import { Emiliano } from './Emiliano';

export type ShadowBehaviorConfig =
  | { type: 'patrol'; minX: number; maxX: number; speed: number }
  | { type: 'stalker'; minX: number; maxX: number; patrolSpeed: number; dashSpeed: number }
  | { type: 'watcher'; minX: number; maxX: number; baseY: number; diveDepth: number; speed: number }
  | { type: 'river'; minX: number; maxX: number; speed: number; dir: 1 | -1; fastSurge?: boolean };

/**
 * ShadowEnemy with 6-frame billowing smoke silhouette, live pupil tracking toward Emiliano,
 * 0.45s vibrating charge telegraph, and unmistakable 2.2s Light Pulse stun halo!
 */
export class ShadowEnemy extends Phaser.Physics.Arcade.Sprite implements StunnableSpirit {
  private behavior: ShadowBehaviorConfig;
  private spriteKind: ShadowSpriteArchetype;
  private dir: 1 | -1 = 1;

  private pupilGfx: Phaser.GameObjects.Graphics;

  private stalkState: 'patrol' | 'telegraph' | 'lunge' | 'recover' = 'patrol';
  private stalkTimer = 0;
  private lungeDir: 1 | -1 = 1;
  private anchorX = 0;

  private watcherState: 'hover' | 'telegraph' | 'dive' | 'ascend' = 'hover';
  private watcherTimer = 1400 + Math.random() * 900;

  private riverState: 'waiting' | 'telegraph' | 'crossing' = 'crossing';
  private riverTimer = 0;

  private stunnedUntil = 0;
  private stunAnchorX = 0;

  private ashTimer = 0;
  public dissolved = false;

  constructor(scene: Phaser.Scene, x: number, y: number, behavior: ShadowBehaviorConfig) {
    const kind: ShadowSpriteArchetype =
      behavior.type === 'stalker'
        ? 'stalker'
        : behavior.type === 'watcher'
        ? 'watcher'
        : 'patrol';

    super(scene, Math.round(x), Math.round(y), `shadow_${kind}`, 0);
    this.behavior = behavior;
    this.spriteKind = kind;

    if (behavior.type === 'river') {
      this.dir = behavior.dir;
      if (behavior.fastSurge) {
        this.riverState = 'waiting';
        this.riverTimer = Math.random() * 900;
        this.x = behavior.dir > 0 ? behavior.minX + 12 : behavior.maxX - 12;
      }
    }

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setSize(14, 20, false);
    body.setOffset(5, 5);

    this.setDepth(DEPTH.ENEMIES);
    this.anims.play(`shadow_${this.spriteKind}_idle`, true);

    this.pupilGfx = scene.add.graphics().setDepth(DEPTH.ENEMIES + 1);
  }

  public isStunned(): boolean {
    return this.scene.time.now < this.stunnedUntil;
  }

  public isHarmless(): boolean {
    return this.dissolved || !this.active || this.isStunned();
  }

  public stunFromLightPulse(fromX: number, _fromY: number, durationMs = 2200): void {
    const pushDir = this.x >= fromX ? 1 : -1;
    this.x += pushDir * 18;
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body) {
      body.setVelocity(0, 0);
      body.updateFromGameObject();
    }
    this.stunAnchorX = this.x;
    this.stunnedUntil = this.scene.time.now + durationMs;
    this.stalkState = 'recover';
    this.stalkTimer = 600;
    this.watcherState = 'ascend';
    this.anims.play(`shadow_${this.spriteKind}_idle`, true);
    this.setTint(0x93c5fd);
    this.setAlpha(0.48);
  }

  public dissolveIntoPetals(): void {
    if (this.dissolved) return;
    this.dissolved = true;
    this.pupilGfx.clear();
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body) body.enable = false;

    for (let i = 0; i < 12; i++) {
      const petal = this.scene.add
        .image(
          this.x + Phaser.Math.Between(-8, 8),
          this.y + Phaser.Math.Between(-10, 10),
          'cempasuchil_petal'
        )
        .setDepth(DEPTH.PARTICLES);
      this.scene.tweens.add({
        targets: petal,
        x: petal.x + Phaser.Math.Between(-18, 18),
        y: petal.y - Phaser.Math.Between(12, 28),
        alpha: 0,
        duration: 750,
        onComplete: () => petal.destroy()
      });
    }

    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scaleX: 0.3,
      scaleY: 1.4,
      duration: 420,
      onComplete: () => this.destroy()
    });
  }

  private renderTrackingPupilsAndStun(emiliano?: Emiliano): void {
    this.pupilGfx.clear();
    if (this.dissolved || !this.visible) return;

    // Orbiting golden stun stars above head while stunned!
    if (this.isStunned()) {
      const t = this.scene.time.now * 0.008;
      for (let i = 0; i < 3; i++) {
        const ang = t + (Math.PI * 2 * i) / 3;
        const sx = Math.round(this.x + Math.cos(ang) * 8);
        const sy = Math.round(this.y - 13 + Math.sin(ang) * 3);
        this.pupilGfx.fillStyle(0xfde047, 0.95);
        this.pupilGfx.fillRect(sx, sy, 2, 2);
      }
      return;
    }

    // Subtle white/crimson pupil tracking toward Emiliano (±1.5 px)
    let lookX = this.flipX ? -1 : 1;
    let lookY = 0;
    if (emiliano) {
      const dx = emiliano.x - this.x;
      const dy = emiliano.y - this.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      lookX = Math.round((dx / len) * 1.5);
      lookY = Math.round((dy / len) * 1.2);
    }

    const isCharging =
      this.stalkState === 'telegraph' ||
      this.watcherState === 'telegraph' ||
      this.riverState === 'telegraph';

    this.pupilGfx.fillStyle(isCharging ? 0xfef08a : 0xffffff, 1);
    const baseEyeY = Math.round(this.y - 4 + lookY);
    this.pupilGfx.fillRect(Math.round(this.x - 4 + lookX), baseEyeY, 2, 2);
    this.pupilGfx.fillRect(Math.round(this.x + 2 + lookX), baseEyeY, 2, 2);
  }

  public update(delta: number, emiliano?: Emiliano): void {
    if (this.dissolved || !this.active) return;
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (!body) return;

    if (GameState.paused) {
      body.setVelocity(0, 0);
      return;
    }

    if (this.isStunned()) {
      body.setVelocity(0, 0);
      const rem = this.stunnedUntil - this.scene.time.now;
      this.x = this.stunAnchorX + (Math.floor(rem / 45) % 2 === 0 ? -1.5 : 1.5);
      this.setAlpha(0.46);
      this.renderTrackingPupilsAndStun(emiliano);
      return;
    } else if (this.alpha < 0.99) {
      this.setAlpha(1);
      this.clearTint();
    }

    if (this.behavior.type === 'patrol') {
      body.setVelocity(this.dir * this.behavior.speed, 0);
      if (this.x >= this.behavior.maxX) {
        this.dir = -1;
        this.setFlipX(true);
      } else if (this.x <= this.behavior.minX) {
        this.dir = 1;
        this.setFlipX(false);
      }
    } else if (this.behavior.type === 'stalker') {
      this.updateStalker(delta, body, emiliano);
    } else if (this.behavior.type === 'watcher') {
      this.updateWatcher(delta, body, emiliano);
    } else if (this.behavior.type === 'river') {
      this.updateRiverShadow(delta, body);
    }

    this.renderTrackingPupilsAndStun(emiliano);

    // Dark billowing smoke trail
    this.ashTimer -= delta;
    if (this.ashTimer <= 0) {
      this.ashTimer = 190;
      const ash = this.scene.add
        .image(
          this.x + Phaser.Math.Between(-6, 6),
          this.y + Phaser.Math.Between(-4, 9),
          'dust_puff'
        )
        .setDepth(DEPTH.ENEMIES - 1)
        .setTint(0x271e42)
        .setScale(0.65)
        .setAlpha(0.72);
      this.scene.tweens.add({
        targets: ash,
        y: ash.y - 9,
        alpha: 0,
        duration: 420,
        onComplete: () => ash.destroy()
      });
    }
  }

  private updateStalker(
    delta: number,
    body: Phaser.Physics.Arcade.Body,
    emiliano?: Emiliano
  ): void {
    if (this.behavior.type !== 'stalker') return;

    if (this.stalkState === 'patrol') {
      body.setVelocity(this.dir * this.behavior.patrolSpeed, 0);
      if (this.x >= this.behavior.maxX) {
        this.dir = -1;
        this.setFlipX(true);
      } else if (this.x <= this.behavior.minX) {
        this.dir = 1;
        this.setFlipX(false);
      }

      if (
        emiliano &&
        Math.abs(emiliano.x - this.x) < 135 &&
        Math.abs(emiliano.y - this.y) < 30
      ) {
        this.stalkState = 'telegraph';
        this.stalkTimer = 450;
        this.anchorX = this.x;
        this.lungeDir = emiliano.x >= this.x ? 1 : -1;
        this.setFlipX(this.lungeDir < 0);
        body.setVelocity(0, 0);
        this.anims.play('shadow_stalker_telegraph', true);
        SoundManager.playShadowAlert();
      }
    } else if (this.stalkState === 'telegraph') {
      body.setVelocity(0, 0);
      this.stalkTimer -= delta;
      this.x = this.anchorX + (Math.floor(this.stalkTimer / 35) % 2 === 0 ? -1.5 : 1.5);
      if (this.stalkTimer <= 0) {
        this.x = this.anchorX;
        this.stalkState = 'lunge';
        this.stalkTimer = 430;
      }
    } else if (this.stalkState === 'lunge') {
      body.setVelocity(this.lungeDir * this.behavior.dashSpeed, 0);
      if (
        (this.lungeDir > 0 && this.x >= this.behavior.maxX + 28) ||
        (this.lungeDir < 0 && this.x <= this.behavior.minX - 28)
      ) {
        this.stalkTimer = 0;
      }
      this.stalkTimer -= delta;
      if (this.stalkTimer <= 0) {
        this.stalkState = 'recover';
        this.stalkTimer = 550;
        this.anims.play('shadow_stalker_idle', true);
      }
    } else {
      body.setVelocity(0, 0);
      this.stalkTimer -= delta;
      if (this.stalkTimer <= 0) {
        this.stalkState = 'patrol';
      }
    }
  }

  private updateWatcher(
    delta: number,
    body: Phaser.Physics.Arcade.Body,
    emiliano?: Emiliano
  ): void {
    if (this.behavior.type !== 'watcher') return;

    if (this.watcherState === 'hover') {
      body.setVelocity(this.dir * this.behavior.speed, Math.sin(this.scene.time.now * 0.005) * 14);
      if (this.x >= this.behavior.maxX) {
        this.dir = -1;
        this.setFlipX(true);
      } else if (this.x <= this.behavior.minX) {
        this.dir = 1;
        this.setFlipX(false);
      }

      this.watcherTimer -= delta;
      const nearPlayer = emiliano ? Math.abs(emiliano.x - this.x) < 120 : true;
      if (this.watcherTimer <= 0 && nearPlayer) {
        this.watcherState = 'telegraph';
        this.watcherTimer = 450;
        this.anchorX = this.x;
        body.setVelocity(0, 0);
        this.anims.play('shadow_watcher_telegraph', true);
        SoundManager.playShadowAlert();
      }
    } else if (this.watcherState === 'telegraph') {
      body.setVelocity(0, 0);
      this.watcherTimer -= delta;
      this.x = this.anchorX + (Math.floor(this.watcherTimer / 35) % 2 === 0 ? -1.5 : 1.5);
      if (this.watcherTimer <= 0) {
        this.x = this.anchorX;
        this.watcherState = 'dive';
      }
    } else if (this.watcherState === 'dive') {
      body.setVelocity(this.dir * (this.behavior.speed * 0.6), 165);
      if (this.y >= this.behavior.baseY + this.behavior.diveDepth) {
        this.watcherState = 'ascend';
        this.anims.play('shadow_watcher_idle', true);
      }
    } else if (this.watcherState === 'ascend') {
      body.setVelocity(this.dir * (this.behavior.speed * 0.5), -110);
      if (this.y <= this.behavior.baseY) {
        this.y = this.behavior.baseY;
        this.watcherState = 'hover';
        this.watcherTimer = 1500;
      }
    }
  }

  private updateRiverShadow(delta: number, body: Phaser.Physics.Arcade.Body): void {
    if (this.behavior.type !== 'river') return;

    if (!this.behavior.fastSurge) {
      body.setVelocity(this.dir * this.behavior.speed, 0);
      this.setFlipX(this.dir < 0);
      if (this.dir > 0 && this.x > this.behavior.maxX) this.x = this.behavior.minX;
      else if (this.dir < 0 && this.x < this.behavior.minX) this.x = this.behavior.maxX;
      return;
    }

    if (this.riverState === 'waiting') {
      body.setVelocity(0, 0);
      this.riverTimer -= delta;
      if (this.riverTimer <= 0) {
        this.riverState = 'telegraph';
        this.riverTimer = 550; // Clear 0.55s warning flash before crossing!
        this.anchorX = this.x;
        this.anims.play(`shadow_${this.spriteKind}_telegraph`, true);
        if (this.scene.cameras.main.worldView.contains(this.x, this.y)) {
          SoundManager.playShadowAlert();
        }
      }
    } else if (this.riverState === 'telegraph') {
      body.setVelocity(0, 0);
      this.riverTimer -= delta;
      this.x = this.anchorX + (Math.floor(this.riverTimer / 35) % 2 === 0 ? -1.5 : 1.5);
      if (this.riverTimer <= 0) {
        this.x = this.anchorX;
        this.riverState = 'crossing';
        this.anims.play(`shadow_${this.spriteKind}_idle`, true);
      }
    } else {
      body.setVelocity(this.dir * this.behavior.speed, 0);
      this.setFlipX(this.dir < 0);
      if (
        (this.dir > 0 && this.x > this.behavior.maxX) ||
        (this.dir < 0 && this.x < this.behavior.minX)
      ) {
        this.x = this.dir > 0 ? this.behavior.minX + 12 : this.behavior.maxX - 12;
        this.riverState = 'waiting';
        this.riverTimer = 850;
      }
    }
  }

  public override destroy(fromScene?: boolean): void {
    this.pupilGfx?.destroy();
    super.destroy(fromScene);
  }
}
