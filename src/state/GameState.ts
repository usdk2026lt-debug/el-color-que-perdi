import Phaser from 'phaser';

export type DifficultyMode = 'reto' | 'sereno';

export interface CheckpointData {
  level: number;
  x: number;
  y: number;
}

export interface TouchInputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  dashJustPressed: boolean;
  pulseJustPressed: boolean;
  inspectJustPressed: boolean;
}

class GameStateManager extends Phaser.Events.EventEmitter {
  public photosCollected = 0; // 0..5
  public lives = 3;
  public readonly maxLives = 3;
  public currentLevel = 1; // 1..5
  public mode: DifficultyMode = 'reto';
  public checkpoint: CheckpointData | null = null;
  public bonusPetals = 0; // Collect 3 golden petals in Level 2 to halve Chispa Pulse cooldown!

  public muted = false;
  public paused = false;
  public chispaAwake = false;
  public heartsVisible = false;
  public debugHitboxes = false;
  public isTouchDevice = false;
  public touchControlsMode: 'auto' | 'off' = 'auto';

  public dashReadyRatio = 1;
  public pulseReadyRatio = 1;

  public touch: TouchInputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    jumpHeld: false,
    jumpJustPressed: false,
    dashJustPressed: false,
    pulseJustPressed: false,
    inspectJustPressed: false
  };

  constructor() {
    super();
    // Always start with touch controls disabled; UIOverlay only enables them after a real
    // touchstart on a genuine `(pointer: coarse) and (hover: none)` mobile/tablet device!
    this.isTouchDevice = false;
  }

  public startNewGame(): void {
    this.photosCollected = 0;
    this.lives = this.maxLives;
    this.currentLevel = 1;
    this.checkpoint = null;
    this.bonusPetals = 0;
    this.paused = false;
    this.chispaAwake = false;
    this.heartsVisible = false;
    this.dashReadyRatio = 1;
    this.pulseReadyRatio = 1;
    this.resetTouch();
    this.emit('state-updated');
  }

  public prepareForLevel(level: number, keepCheckpoint = false): void {
    const clamped = Phaser.Math.Clamp(level, 1, 5);
    if (!keepCheckpoint || this.checkpoint?.level !== clamped) {
      this.checkpoint = null;
      this.bonusPetals = 0;
    }
    this.currentLevel = clamped;
    this.lives = this.maxLives;
    this.paused = false;
    this.photosCollected = clamped - 1;
    this.chispaAwake = clamped > 1;
    this.heartsVisible = clamped === 2 || clamped === 3 || clamped === 4;
    this.dashReadyRatio = 1;
    this.pulseReadyRatio = 1;
    this.resetTouch();
    this.emit('level-changed', this.currentLevel);
    this.emit('state-updated');
  }

  public collectBonusPetal(): number {
    this.bonusPetals = Math.min(3, this.bonusPetals + 1);
    this.emit('state-updated');
    return this.bonusPetals;
  }

  public hasPulseBuff(): boolean {
    return this.bonusPetals >= 3;
  }

  public setHeartsVisible(visible: boolean): void {
    if (this.heartsVisible !== visible) {
      this.heartsVisible = visible;
      this.emit('state-updated');
    }
  }

  public saveCheckpoint(x: number, y: number): void {
    this.checkpoint = { level: this.currentLevel, x, y };
    this.emit('checkpoint-saved', this.checkpoint);
  }

  public toggleDifficultyMode(): DifficultyMode {
    this.mode = this.mode === 'reto' ? 'sereno' : 'reto';
    this.emit('state-updated');
    return this.mode;
  }

  public awakenChispa(): void {
    this.chispaAwake = true;
    this.emit('chispa-awake');
    this.emit('state-updated');
  }

  public collectPhoto(photoNumber: number): void {
    this.photosCollected = Phaser.Math.Clamp(Math.max(this.photosCollected, photoNumber), 0, 5);
    this.chispaAwake = true;
    this.emit('photo-collected', this.photosCollected);
    this.emit('state-updated');
  }

  public loseLife(): number {
    this.lives = Math.max(0, this.lives - 1);
    this.emit('lives-changed', this.lives);
    this.emit('state-updated');
    return this.lives;
  }

  public resetLives(): void {
    this.lives = this.maxLives;
    this.emit('lives-changed', this.lives);
    this.emit('state-updated');
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.emit('mute-changed', this.muted);
    return this.muted;
  }

  public setPaused(value: boolean): void {
    if (this.paused === value) return;
    this.paused = value;
    this.emit('pause-changed', this.paused);
  }

  public togglePause(): boolean {
    this.setPaused(!this.paused);
    return this.paused;
  }

  public toggleTouchControlsMode(): 'auto' | 'off' {
    this.touchControlsMode = this.touchControlsMode === 'auto' ? 'off' : 'auto';
    if (this.touchControlsMode === 'off') {
      this.resetTouch();
    }
    this.emit('touch-mode-changed', this.touchControlsMode);
    return this.touchControlsMode;
  }

  public updateCooldowns(dashRatio: number, pulseRatio: number): void {
    const d = Phaser.Math.Clamp(dashRatio, 0, 1);
    const p = Phaser.Math.Clamp(pulseRatio, 0, 1);
    if (Math.abs(d - this.dashReadyRatio) > 0.04 || Math.abs(p - this.pulseReadyRatio) > 0.04) {
      this.dashReadyRatio = d;
      this.pulseReadyRatio = p;
      this.emit('state-updated');
    }
  }

  public showAbuelitaQuote(quote: string): void {
    this.emit('abuelita-quote', quote);
  }

  public showMemoryThought(title: string, text: string): void {
    this.emit('memory-thought', { title, text });
  }

  public triggerHitstop(scene: Phaser.Scene, durationMs = 60): void {
    if (!scene?.physics?.world) return;
    scene.physics.world.pause();
    window.setTimeout(() => {
      if (scene?.scene?.isActive() && !this.paused) {
        scene.physics.world.resume();
      }
    }, durationMs);
  }

  public consumeTouchJump(): boolean {
    if (this.touch.jumpJustPressed) {
      this.touch.jumpJustPressed = false;
      return true;
    }
    return false;
  }

  public consumeTouchDash(): boolean {
    if (this.touch.dashJustPressed) {
      this.touch.dashJustPressed = false;
      return true;
    }
    return false;
  }

  public consumeTouchPulse(): boolean {
    if (this.touch.pulseJustPressed) {
      this.touch.pulseJustPressed = false;
      return true;
    }
    return false;
  }

  public consumeTouchInspect(): boolean {
    if (this.touch.inspectJustPressed) {
      this.touch.inspectJustPressed = false;
      return true;
    }
    return false;
  }

  public resetTouch(): void {
    this.touch.left = false;
    this.touch.right = false;
    this.touch.up = false;
    this.touch.down = false;
    this.touch.jumpHeld = false;
    this.touch.jumpJustPressed = false;
    this.touch.dashJustPressed = false;
    this.touch.pulseJustPressed = false;
    this.touch.inspectJustPressed = false;
  }
}

export const GameState = new GameStateManager();
