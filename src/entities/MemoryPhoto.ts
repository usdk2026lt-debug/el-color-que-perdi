import Phaser from 'phaser';
import { SoundManager } from '../audio/SoundManager';
import { GameState } from '../state/GameState';
import { DEPTH } from '../systems/Depths';
import { Chispa } from './Chispa';
import { Emiliano } from './Emiliano';

export class MemoryPhoto extends Phaser.Physics.Arcade.Sprite {
  public readonly photoNumber: number;
  public collected = false;

  private baseY: number;
  private innerRing: Phaser.GameObjects.Image[] = [];
  private outerRing: Phaser.GameObjects.Image[] = [];
  private glow: Phaser.GameObjects.Image;
  private elapsed = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, photoNumber: number) {
    super(scene, Math.round(x), Math.round(y), 'memory_photo', 0);
    this.photoNumber = photoNumber;
    this.baseY = Math.round(y);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setSize(16, 18, false);
    body.setOffset(1, 1);

    this.setDepth(DEPTH.INTERACTABLES + 2);
    this.anims.play('memory_photo_float', true);

    this.glow = scene.add
      .image(x, y, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.65)
      .setAlpha(0.55)
      .setDepth(DEPTH.INTERACTABLES + 1);

    for (let i = 0; i < 4; i++) {
      this.innerRing.push(
        scene.add.image(x, y, 'pixel_dot').setDepth(DEPTH.PARTICLES).setTint(0xfef08a)
      );
      this.outerRing.push(
        scene.add.image(x, y, 'pixel_spark').setDepth(DEPTH.PARTICLES).setTint(0xfde047).setScale(0.8)
      );
    }
  }

  public update(delta: number): void {
    if (this.collected || GameState.paused) return;

    this.elapsed += delta * 0.0035;
    this.y = this.baseY + Math.sin(this.elapsed) * 3.2;
    this.glow.setPosition(this.x, this.y);

    this.innerRing.forEach((dot, idx) => {
      const a = this.elapsed * 1.6 + (Math.PI * 2 * idx) / 4;
      dot.setPosition(Math.round(this.x + Math.cos(a) * 11), Math.round(this.y + Math.sin(a) * 11));
    });
    this.outerRing.forEach((sp, idx) => {
      const a = -this.elapsed * 1.0 + (Math.PI * 2 * idx) / 4;
      sp.setPosition(Math.round(this.x + Math.cos(a) * 17), Math.round(this.y + Math.sin(a) * 17));
    });
  }

  public collect(emiliano: Emiliano, chispa: Chispa, onFinished: () => void): void {
    if (this.collected) return;
    this.collected = true;

    emiliano.controlsLocked = true;
    GameState.triggerHitstop(this.scene, 60);
    SoundManager.playPhotoCollect();

    this.glow.destroy();
    [...this.innerRing, ...this.outerRing].forEach((p) => {
      this.scene.tweens.add({
        targets: p,
        x: chispa.x,
        y: chispa.y,
        duration: 440,
        ease: 'Quad.easeIn',
        onComplete: () => p.destroy()
      });
    });
    this.innerRing = [];
    this.outerRing = [];

    this.scene.tweens.add({
      targets: this,
      y: this.y - 10,
      scaleX: 1.3,
      scaleY: 1.3,
      duration: 380,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.scene.cameras.main.flash(300, 253, 224, 71, true);
        GameState.collectPhoto(this.photoNumber);
        chispa.syncStageWithState(true);
        emiliano.refreshPaletteStage();

        this.scene.tweens.add({
          targets: this,
          x: chispa.x,
          y: chispa.y,
          scaleX: 0.2,
          scaleY: 0.2,
          alpha: 0,
          duration: 360,
          ease: 'Quad.easeIn',
          onComplete: () => {
            emiliano.controlsLocked = false;
            this.destroy();
            onFinished();
          }
        });
      }
    });
  }
}
