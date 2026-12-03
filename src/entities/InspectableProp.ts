import Phaser from 'phaser';
import { SoundManager } from '../audio/SoundManager';
import { GameState } from '../state/GameState';
import { DEPTH } from '../systems/Depths';
import { Emiliano } from './Emiliano';

export class InspectableProp {
  public readonly sprite: Phaser.GameObjects.Image;
  public readonly x: number;
  public readonly y: number;
  private title: string;
  private memoryText: string;
  private inspectedOnce = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    textureKey: string,
    title: string,
    memoryText: string
  ) {
    this.x = Math.round(x);
    this.y = Math.round(y);
    this.title = title;
    this.memoryText = memoryText;
    this.sprite = scene.add.image(this.x, this.y, textureKey).setDepth(DEPTH.INTERACTABLES);
  }

  public checkInteraction(emiliano: Emiliano): { x: number; y: number; label: string } | null {
    const dist = Phaser.Math.Distance.Between(emiliano.x, emiliano.y, this.x, this.y);
    if (dist > 30 || emiliano.controlsLocked) return null;

    if (emiliano.isInspectJustPressed()) {
      SoundManager.playCandleLight();
      GameState.showMemoryThought(this.title, this.memoryText);
      if (!this.inspectedOnce) {
        this.inspectedOnce = true;
        for (let i = 0; i < 6; i++) {
          const sp = emiliano.scene.add
            .image(this.x + Phaser.Math.Between(-5, 5), this.y - 4, 'pixel_spark')
            .setDepth(DEPTH.PARTICLES)
            .setTint(0xfde047);
          emiliano.scene.tweens.add({
            targets: sp,
            y: sp.y - 16,
            alpha: 0,
            duration: 500,
            onComplete: () => sp.destroy()
          });
        }
      }
    }

    return { x: this.x, y: this.y - 14, label: '[E] Mirar recuerdo' };
  }
}

export class CheckpointCandle {
  public readonly x: number;
  public readonly y: number;
  public lit = false;

  private sprite: Phaser.GameObjects.Sprite;
  private halo: Phaser.GameObjects.Image;
  private whisper?: string;
  private pulse = Math.random() * Math.PI * 2;

  constructor(scene: Phaser.Scene, x: number, y: number, whisperQuote?: string) {
    this.x = Math.round(x);
    this.y = Math.round(y);
    this.whisper = whisperQuote;

    this.halo = scene.add
      .image(this.x, this.y - 4, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.LIGHT_GLOW)
      .setScale(0.75)
      .setVisible(false);

    this.sprite = scene.add.sprite(this.x, this.y, 'candle_prop', 0).setDepth(DEPTH.INTERACTABLES);
  }

  public update(delta: number, emiliano: Emiliano): void {
    this.pulse += (delta / 1000) * 4.5;
    if (!this.lit) {
      if (Phaser.Math.Distance.Between(emiliano.x, emiliano.y, this.x, this.y) < 26) {
        this.ignite(emiliano.scene);
      }
    } else {
      this.halo.setScale(0.76 + Math.sin(this.pulse) * 0.06);
      this.halo.setAlpha(0.65 + Math.cos(this.pulse * 1.3) * 0.08);
    }
  }

  public ignite(scene: Phaser.Scene, silent = false): void {
    if (this.lit) return;
    this.lit = true;
    this.sprite.play('candle_flame_loop');
    this.halo.setVisible(true);
    GameState.saveCheckpoint(this.x, this.y - 4);

    if (!silent) {
      SoundManager.playCandleLight();
      for (let i = 0; i < 10; i++) {
        const sp = scene.add
          .image(this.x + Phaser.Math.Between(-5, 5), this.y - 6, 'pixel_spark')
          .setDepth(DEPTH.PARTICLES)
          .setTint(i % 2 === 0 ? 0xfde047 : 0xf97316);
        scene.tweens.add({
          targets: sp,
          x: sp.x + Phaser.Math.Between(-14, 14),
          y: sp.y - Phaser.Math.Between(10, 24),
          alpha: 0,
          duration: 550,
          onComplete: () => sp.destroy()
        });
      }
      if (this.whisper) {
        GameState.showAbuelitaQuote(this.whisper);
      }
    }
  }
}

/**
 * Crash-proof Fragile Wooden Platform:
 * NEVER calls `destroy()` while colliders exist, and NEVER tweens the physics sprite directly!
 * Safely toggles `setVisible(false)`, `setActive(false)`, `body.enable = false`, and restores after 3.0s.
 */
export class FragilePlatform {
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  private baseX: number;
  private baseY: number;
  private state: 'idle' | 'shaking' | 'fallen' = 'idle';
  private timer = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.baseX = Math.round(x);
    this.baseY = Math.round(y);

    this.sprite = scene.physics.add
      .sprite(this.baseX, this.baseY, 'fragile_plank', 0)
      .setOrigin(0, 0)
      .setDepth(DEPTH.PLATFORMS);

    this.sprite.setImmovable(true);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setSize(48, 10, false);
    body.setOffset(0, 0);
    body.checkCollision.down = false;
    body.checkCollision.left = false;
    body.checkCollision.right = false;
  }

  public triggerStep(): void {
    if (this.state !== 'idle' || !this.sprite.active) return;
    this.state = 'shaking';
    this.timer = 500;
    this.sprite.setFrame(1);
    SoundManager.playStep('wood');
  }

  public update(delta: number): void {
    if (GameState.paused || !this.sprite.body) return;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;

    if (this.state === 'shaking') {
      this.timer -= delta;
      this.sprite.x = this.baseX + (Math.floor(this.timer / 35) % 2 === 0 ? -1 : 1);
      if (this.timer <= 0) {
        this.state = 'fallen';
        this.timer = 3000;
        this.sprite.x = this.baseX;
        this.sprite.setVisible(false);
        this.sprite.setActive(false);
        body.enable = false;
        body.checkCollision.none = true;
      }
    } else if (this.state === 'fallen') {
      this.timer -= delta;
      if (this.timer <= 0) {
        this.state = 'idle';
        this.sprite.setPosition(this.baseX, this.baseY);
        this.sprite.setFrame(0);
        this.sprite.setAlpha(1);
        this.sprite.setVisible(true);
        this.sprite.setActive(true);
        body.enable = true;
        body.checkCollision.none = false;
        body.checkCollision.up = true;
        body.checkCollision.down = false;
        body.checkCollision.left = false;
        body.checkCollision.right = false;
        body.reset(this.baseX, this.baseY);
      }
    }
  }
}

export class BoostPetal {
  public readonly sprite: Phaser.GameObjects.Image;
  private glow: Phaser.GameObjects.Image;
  private baseY: number;
  private t = Math.random() * Math.PI * 2;
  public collected = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.baseY = Math.round(y);
    this.glow = scene.add
      .image(x, y, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.32)
      .setAlpha(0.6)
      .setDepth(DEPTH.INTERACTABLES);
    this.sprite = scene.add
      .image(x, y, 'cempasuchil_petal')
      .setScale(1.4)
      .setDepth(DEPTH.INTERACTABLES + 1);
  }

  public update(delta: number, emiliano: Emiliano): void {
    if (this.collected) return;
    this.t += (delta / 1000) * 4;
    const ny = this.baseY + Math.sin(this.t) * 3;
    this.sprite.y = ny;
    this.glow.y = ny;

    if (Phaser.Math.Distance.Between(emiliano.x, emiliano.y, this.sprite.x, ny) < 20) {
      this.collected = true;
      SoundManager.playCandleLight();
      const count = GameState.collectBonusPetal();
      if (count === 3) {
        GameState.showMemoryThought(
          'Bendición de Cempasúchil (3/3)',
          '¡El Pulso de Luz de Chispa ahora se recarga el doble de rápido!'
        );
      }
      this.glow.setVisible(false);
      this.sprite.setVisible(false);
    }
  }
}
