import Phaser from 'phaser';
import { PaletteSystem } from '../art/PaletteSystem';
import { SoundManager, StepSurface } from '../audio/SoundManager';
import { GameState } from '../state/GameState';
import { DEPTH } from '../systems/Depths';

export type EmilianoMode = 'sidescroller' | 'topdown' | 'river';

export class Emiliano extends Phaser.Physics.Arcade.Sprite {
  public mode: EmilianoMode;
  public facingDir: 1 | -1 = 1;
  public controlsLocked = false;
  public surfaceType: StepSurface = 'stone';

  public readonly visual: Phaser.GameObjects.Sprite;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyS!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;
  private keyZ!: Phaser.Input.Keyboard.Key;
  private keyShift!: Phaser.Input.Keyboard.Key;
  private keyK!: Phaser.Input.Keyboard.Key;
  private keyX!: Phaser.Input.Keyboard.Key;
  private keyJ!: Phaser.Input.Keyboard.Key;
  private keyE!: Phaser.Input.Keyboard.Key;

  private paletteStage = 0;
  private invulnUntil = 0;
  private knockbackTimer = 0;

  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private wasOnFloor = false;
  private prevVx = 0;

  // Dash with 180ms i-frames & 4 Chispa-colored translucent copies!
  private dashTimer = 0;
  private dashCooldown = 0;
  private readonly dashDurationMs = 180;
  private readonly dashCooldownMax = 1100;
  private dashVx = 0;
  private dashVy = 0;
  private ghostCount = 0;

  private hopTimer = 0;
  private readonly hopDuration = 230;
  private riverShadow?: Phaser.GameObjects.Ellipse;

  private stepTimer = 0;

  private readonly onStateChange = () => {
    this.refreshPaletteStage();
  };

  constructor(scene: Phaser.Scene, x: number, y: number, mode: EmilianoMode) {
    const initialStage =
      GameState.currentLevel === 5 ? 5 : Math.max(0, Math.min(5, GameState.photosCollected));
    super(scene, Math.round(x), Math.round(y), `emiliano_stage_${initialStage}`, 0);

    this.mode = mode;
    this.paletteStage = initialStage;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setAlpha(0);
    this.setDepth(DEPTH.PLAYER);

    this.visual = scene.add
      .sprite(Math.round(x), Math.round(y), `emiliano_stage_${initialStage}`, 0)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.PLAYER);

    const body = this.body as Phaser.Physics.Arcade.Body;

    if (mode === 'sidescroller') {
      body.setGravityY(690);
      body.setSize(12, 24, false);
      body.setOffset(6, 4);
      body.setMaxVelocity(330, 430);
      body.setCollideWorldBounds(true);
    } else {
      body.setAllowGravity(false);
      body.setSize(10, 10, false);
      body.setOffset(7, 18);
      body.setCollideWorldBounds(true);

      if (mode === 'river') {
        this.riverShadow = scene.add
          .ellipse(x, y + 6, 13, 5, 0x040b17, 0.62)
          .setDepth(DEPTH.PLAYER - 1);
      }
    }

    if (scene.input.keyboard) {
      this.cursors = scene.input.keyboard.createCursorKeys();
      this.keyW = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.keyA = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyS = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
      this.keyD = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.keySpace = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.keyZ = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
      this.keyShift = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
      this.keyK = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K);
      this.keyX = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.X);
      this.keyJ = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.J);
      this.keyE = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    }

    GameState.on('state-updated', this.onStateChange);
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      GameState.off('state-updated', this.onStateChange);
    });

    this.playAnim('idle');
    this.syncVisualPosition();
  }

  public isDashing(): boolean {
    return this.dashTimer > 0;
  }

  public isInvulnerable(): boolean {
    return this.dashTimer > 0 || this.scene.time.now < this.invulnUntil;
  }

  public isHopping(): boolean {
    return this.hopTimer > 0;
  }

  public grantInvulnerability(durationMs = 1400): void {
    this.invulnUntil = Math.max(this.invulnUntil, this.scene.time.now + durationMs);
  }

  public getDashReadyRatio(): number {
    return 1 - this.dashCooldown / this.dashCooldownMax;
  }

  public applyPlatformCarry(dx: number, dy = 0): void {
    if (dx === 0 && dy === 0) return;
    this.x += dx;
    this.y += dy;
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body) {
      body.position.x += dx;
      body.position.y += dy;
    }
    this.syncVisualPosition();
  }

  public applyUpdraft(delta: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (!body) return;
    body.setVelocityY(Math.max(-235, body.velocity.y - 1150 * (delta / 1000)));
  }

  public refreshPaletteStage(): void {
    const targetStage =
      GameState.currentLevel === 5 ? 5 : Math.max(0, Math.min(5, GameState.photosCollected));
    if (targetStage !== this.paletteStage) {
      this.paletteStage = targetStage;
      const suffix = this.visual.anims.currentAnim?.key.split('_').slice(2).join('_') || 'idle';
      this.visual.setTexture(`emiliano_stage_${this.paletteStage}`);
      this.playAnim(suffix);
    }
  }

  private playAnim(suffix: string): void {
    const key = `emiliano_${this.paletteStage}_${suffix}`;
    if (this.visual.anims.currentAnim?.key !== key) {
      this.visual.anims.play(key, true);
    }
  }

  private triggerSquashStretch(sx: number, sy: number): void {
    this.scene.tweens.killTweensOf(this.visual);
    this.visual.setScale(sx, sy);
    this.scene.tweens.add({
      targets: this.visual,
      scaleX: 1,
      scaleY: 1,
      duration: 155,
      ease: 'Back.easeOut'
    });
  }

  public isInteractJustPressed(): boolean {
    if (this.controlsLocked || GameState.paused) return false;
    return (
      Phaser.Input.Keyboard.JustDown(this.keySpace) ||
      Phaser.Input.Keyboard.JustDown(this.keyZ) ||
      Phaser.Input.Keyboard.JustDown(this.keyE) ||
      GameState.consumeTouchInspect()
    );
  }

  public isInspectJustPressed(): boolean {
    if (this.controlsLocked || GameState.paused) return false;
    return Phaser.Input.Keyboard.JustDown(this.keyE) || GameState.consumeTouchInspect();
  }

  public isPulseJustPressed(): boolean {
    if (this.controlsLocked || GameState.paused) return false;
    return (
      Phaser.Input.Keyboard.JustDown(this.keyX) ||
      Phaser.Input.Keyboard.JustDown(this.keyJ) ||
      GameState.consumeTouchPulse()
    );
  }

  private spawnDust(count = 4): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const fx = body ? body.center.x : this.x;
    const fy = body ? body.bottom : this.y + 12;

    for (let i = 0; i < count; i++) {
      const puff = this.scene.add
        .image(fx + Phaser.Math.Between(-5, 5), fy - 1, 'dust_puff')
        .setDepth(DEPTH.PARTICLES)
        .setAlpha(0.82);
      this.scene.tweens.add({
        targets: puff,
        x: puff.x + Phaser.Math.Between(-11, 11),
        y: puff.y - Phaser.Math.Between(4, 11),
        alpha: 0,
        scale: 0.35,
        duration: 280,
        onComplete: () => puff.destroy()
      });
    }
  }

  /**
   * Spawns 4 translucent dash copies tinted with Chispa's currently unlocked memory colors!
   */
  private spawnDashAfterimage(index: number): void {
    const chispaStage = GameState.currentLevel === 5 ? 5 : GameState.photosCollected;
    const sparkColors = PaletteSystem.getChispaSparkColors(chispaStage);

    const ghost = this.scene.add
      .image(this.visual.x, this.visual.y, this.visual.texture.key, this.visual.frame.name)
      .setOrigin(0.5, 1)
      .setFlipX(this.visual.flipX)
      .setDepth(DEPTH.PLAYER - 1)
      .setTint(sparkColors[index % sparkColors.length])
      .setAlpha(0.68);

    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      duration: 260,
      onComplete: () => ghost.destroy()
    });
  }

  public takeHitAndKnockback(sourceX: number, sourceY: number): boolean {
    if (this.isInvulnerable()) return false;

    const body = this.body as Phaser.Physics.Arcade.Body;
    const dirX = body.center.x >= sourceX ? 1 : -1;

    this.dashTimer = 0;
    this.knockbackTimer = 250;
    this.invulnUntil = this.scene.time.now + 1400;

    if (this.mode === 'sidescroller') {
      body.setAllowGravity(true);
      body.setVelocity(dirX * 170, -175);
    } else {
      const dx = body.center.x - sourceX;
      const dy = body.center.y - sourceY;
      const len = Math.max(1, Math.hypot(dx, dy));
      body.setVelocity((dx / len) * 165, (dy / len) * 165);
    }

    this.playAnim('hurt');
    this.triggerSquashStretch(1.22, 0.8);
    SoundManager.playShadowHit();
    GameState.triggerHitstop(this.scene, 60);
    this.scene.cameras.main.shake(140, 0.011);
    return true;
  }

  public update(delta: number, tileBlockedAt?: (worldX: number, worldY: number) => boolean): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (!body) return;

    if (GameState.paused) {
      body.setVelocity(0, 0);
      this.syncVisualPosition();
      return;
    }

    if (this.dashCooldown > 0) {
      this.dashCooldown = Math.max(0, this.dashCooldown - delta);
    }

    const now = this.scene.time.now;
    if (now < this.invulnUntil) {
      this.visual.setAlpha(Math.floor((this.invulnUntil - now) / 70) % 2 === 0 ? 0.32 : 1);
    } else if (this.visual.alpha !== 1) {
      this.visual.setAlpha(1);
    }

    if (this.knockbackTimer > 0) {
      this.knockbackTimer = Math.max(0, this.knockbackTimer - delta);
      this.playAnim('hurt');
      this.syncVisualPosition();
      return;
    }

    if (this.controlsLocked) {
      body.setVelocityX(0);
      if (this.mode !== 'sidescroller') body.setVelocityY(0);
      this.playAnim('idle');
      this.syncVisualPosition();
      return;
    }

    const left = this.cursors.left.isDown || this.keyA.isDown || GameState.touch.left;
    const right = this.cursors.right.isDown || this.keyD.isDown || GameState.touch.right;
    const up = this.cursors.up.isDown || this.keyW.isDown || GameState.touch.up;
    const down = this.cursors.down.isDown || this.keyS.isDown || GameState.touch.down;

    const dashPressed =
      Phaser.Input.Keyboard.JustDown(this.keyShift) ||
      Phaser.Input.Keyboard.JustDown(this.keyK) ||
      GameState.consumeTouchDash();

    if (dashPressed && this.dashCooldown <= 0 && this.dashTimer <= 0) {
      this.startDash(left, right, up, down);
    }

    if (this.dashTimer > 0) {
      const prevSlot = Math.floor(this.dashTimer / 45); // 180ms / 45ms = 4 ghost copies!
      this.dashTimer = Math.max(0, this.dashTimer - delta);
      const nextSlot = Math.floor(this.dashTimer / 45);
      body.setVelocity(this.dashVx, this.dashVy);

      if (prevSlot !== nextSlot && this.ghostCount < 4) {
        this.spawnDashAfterimage(this.ghostCount++);
      }
      if (this.dashTimer <= 0 && this.mode === 'sidescroller') {
        body.setAllowGravity(true);
        body.setVelocityX(this.dashVx * 0.45);
      }
      this.syncVisualPosition();
      return;
    }

    if (this.mode === 'sidescroller') {
      this.updateSidescroller(delta, body, left, right);
    } else {
      this.updateTopDown(delta, body, left, right, up, down, tileBlockedAt);
    }

    this.syncVisualPosition();
  }

  private startDash(left: boolean, right: boolean, up: boolean, down: boolean): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    this.dashCooldown = this.dashCooldownMax;
    this.dashTimer = this.dashDurationMs;
    this.ghostCount = 1;

    if (this.mode === 'sidescroller') {
      const dir = right ? 1 : left ? -1 : this.facingDir;
      this.facingDir = dir;
      this.visual.setFlipX(dir < 0);
      this.dashVx = dir * 250;
      this.dashVy = 0;
      body.setAllowGravity(false);
    } else {
      let dx = (right ? 1 : 0) - (left ? 1 : 0);
      let dy = (down ? 1 : 0) - (up ? 1 : 0);
      if (dx === 0 && dy === 0) dx = this.facingDir;
      const len = Math.max(1, Math.hypot(dx, dy));
      this.dashVx = (dx / len) * 230;
      this.dashVy = (dy / len) * 230;
    }

    this.playAnim('dash');
    this.triggerSquashStretch(1.24, 0.82);
    this.spawnDashAfterimage(0);
    this.spawnDust(5);
    SoundManager.playDash();
  }

  private updateSidescroller(
    delta: number,
    body: Phaser.Physics.Arcade.Body,
    left: boolean,
    right: boolean
  ): void {
    const moveSpeed = 112;
    let vx = 0;
    if (left && !right) {
      vx = -moveSpeed;
      this.facingDir = -1;
      this.visual.setFlipX(true);
    } else if (right && !left) {
      vx = moveSpeed;
      this.facingDir = 1;
      this.visual.setFlipX(false);
    }

    const onFloor = body.blocked.down || body.touching.down;

    if (onFloor && Math.abs(this.prevVx) > 50 && Math.sign(vx) !== Math.sign(this.prevVx)) {
      this.spawnDust(3);
    }
    this.prevVx = vx;
    body.setVelocityX(vx);

    if (onFloor && !this.wasOnFloor) {
      SoundManager.playLand(this.surfaceType);
      this.triggerSquashStretch(1.22, 0.8);
      this.spawnDust(5);
    }
    this.wasOnFloor = onFloor;

    if (onFloor) {
      this.coyoteTimer = 110;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - delta);
    }

    const jumpJustDown =
      Phaser.Input.Keyboard.JustDown(this.keySpace) ||
      Phaser.Input.Keyboard.JustDown(this.keyZ) ||
      Phaser.Input.Keyboard.JustDown(this.keyW) ||
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      GameState.consumeTouchJump();

    if (jumpJustDown) {
      this.jumpBufferTimer = 120;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - delta);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      body.setVelocityY(-268);
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;
      SoundManager.playJump();
      this.triggerSquashStretch(0.82, 1.2);
      this.spawnDust(4);
    }

    const jumpHeld =
      this.keySpace.isDown ||
      this.keyZ.isDown ||
      this.keyW.isDown ||
      this.cursors.up.isDown ||
      GameState.touch.jumpHeld;

    if (!jumpHeld && body.velocity.y < -85) {
      body.setVelocityY(body.velocity.y * 0.52);
    }

    if (!onFloor) {
      this.playAnim(body.velocity.y < 0 ? 'jump_up' : 'fall');
    } else if (Math.abs(vx) > 1) {
      this.playAnim('run');
      this.stepTimer -= delta;
      if (this.stepTimer <= 0) {
        SoundManager.playStep(this.surfaceType);
        this.spawnDust(1);
        this.stepTimer = 215;
      }
    } else {
      this.playAnim('idle');
      this.stepTimer = 0;
    }
  }

  private updateTopDown(
    delta: number,
    body: Phaser.Physics.Arcade.Body,
    left: boolean,
    right: boolean,
    up: boolean,
    down: boolean,
    tileBlockedAt?: (worldX: number, worldY: number) => boolean
  ): void {
    if (this.mode === 'river') {
      const hopDown =
        Phaser.Input.Keyboard.JustDown(this.keySpace) ||
        Phaser.Input.Keyboard.JustDown(this.keyZ) ||
        GameState.consumeTouchJump();
      if (hopDown && this.hopTimer <= 0) {
        this.hopTimer = this.hopDuration;
        SoundManager.playJump();
        this.triggerSquashStretch(0.85, 1.18);
      }
      if (this.hopTimer > 0) {
        this.hopTimer = Math.max(0, this.hopTimer - delta);
      }
    }

    const baseSpeed = this.mode === 'river' && this.hopTimer > 0 ? 128 : 92;
    let dx = (right ? 1 : 0) - (left ? 1 : 0);
    let dy = (down ? 1 : 0) - (up ? 1 : 0);

    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }

    let vx = dx * baseSpeed;
    let vy = dy * baseSpeed;

    if (tileBlockedAt && (dx !== 0 || dy !== 0) && !(dx !== 0 && dy !== 0)) {
      const cx = body.center.x;
      const cy = body.center.y;
      const probe = 7;
      const edge = 4.5;

      if (dx !== 0 && ((dx < 0 && body.blocked.left) || (dx > 0 && body.blocked.right))) {
        const topB = tileBlockedAt(cx + Math.sign(dx) * probe, cy - edge);
        const botB = tileBlockedAt(cx + Math.sign(dx) * probe, cy + edge);
        if (topB && !botB) vy = baseSpeed * 0.8;
        else if (botB && !topB) vy = -baseSpeed * 0.8;
      } else if (dy !== 0 && ((dy < 0 && body.blocked.up) || (dy > 0 && body.blocked.down))) {
        const leftB = tileBlockedAt(cx - edge, cy + Math.sign(dy) * probe);
        const rightB = tileBlockedAt(cx + edge, cy + Math.sign(dy) * probe);
        if (leftB && !rightB) vx = baseSpeed * 0.8;
        else if (rightB && !leftB) vx = -baseSpeed * 0.8;
      }
    }

    body.setVelocity(vx, vy);
    this.visual.setFlipX(false);

    if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
      if (Math.abs(dx) >= Math.abs(dy)) {
        this.facingDir = dx > 0 ? 1 : -1;
        this.playAnim(dx > 0 ? 'td_right' : 'td_left');
      } else {
        this.playAnim(dy > 0 ? 'td_down' : 'td_up');
      }
      this.stepTimer -= delta;
      if (this.stepTimer <= 0 && this.hopTimer <= 0) {
        SoundManager.playStep(this.surfaceType);
        this.stepTimer = 245;
      }
    } else {
      this.playAnim('idle');
    }
  }

  private syncVisualPosition(): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (!body) return;

    let hopArcOffset = 0;
    if (this.mode === 'river' && this.hopTimer > 0) {
      const phase = Math.sin((1 - this.hopTimer / this.hopDuration) * Math.PI);
      hopArcOffset = -Math.round(phase * 11);
      if (this.riverShadow) {
        this.riverShadow.setPosition(Math.round(body.center.x), Math.round(body.bottom - 2));
        this.riverShadow.setScale(1 - phase * 0.34, 1 - phase * 0.34);
      }
    } else if (this.riverShadow) {
      this.riverShadow.setPosition(Math.round(body.center.x), Math.round(body.bottom - 2));
      this.riverShadow.setScale(1, 1);
    }

    this.visual.setPosition(Math.round(body.center.x), Math.round(body.bottom + 2 + hopArcOffset));
  }

  public override setPosition(x?: number, y?: number, z?: number, w?: number): this {
    super.setPosition(x, y, z, w);
    if (this.visual && this.body) {
      this.syncVisualPosition();
    }
    return this;
  }

  public override destroy(fromScene?: boolean): void {
    this.visual?.destroy();
    this.riverShadow?.destroy();
    super.destroy(fromScene);
  }
}
