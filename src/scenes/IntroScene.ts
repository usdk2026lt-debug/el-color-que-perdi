import Phaser from 'phaser';
import { SoundManager } from '../audio/SoundManager';
import { GameState } from '../state/GameState';
import { DEPTH } from '../systems/Depths';
import { UIOverlay } from '../ui/UIOverlay';

const INTRO_SLIDES: string[] = [
  'En México creemos que la muerte no es el final, sino un viaje. Pero cuando alguien se va, a veces nosotros nos quedamos atrapados en un mundo gris sin saber cómo regresar al color.',
  'Tú eres Emiliano, un niño de la ciudad que perdió a su abuelita. Una noche de Día de Muertos, mientras prendes una vela, una luz parpadea en tu pecho. De ella nace un alebrije pequeño y desconocido.',
  'Ese alebrije es tu memoria y juntos deben cruzar los 5 senderos del Mictlán para recordar lo que el dolor te hizo olvidar: que el amor nunca se apaga, solo se transforma.'
];

export class IntroScene extends Phaser.Scene {
  private slideIndex = 0;
  private isTransitioning = false;
  private artworkContainer!: Phaser.GameObjects.Container;
  private finishTypingFn: () => boolean = () => false;

  constructor() {
    super('IntroScene');
  }

  public create(): void {
    this.slideIndex = 0;
    this.isTransitioning = false;

    this.cameras.main.setBackgroundColor('#080811');
    this.cameras.main.fadeIn(450, 0, 0, 0);
    SoundManager.playMusic('intro');

    const frame = this.add.graphics().setDepth(DEPTH.BG_PROPS);
    frame.lineStyle(1, 0x3f3f54, 1);
    frame.strokeRect(32, 16, 416, 144);

    this.artworkContainer = this.add.container(0, 0).setDepth(DEPTH.INTERACTABLES);
    this.showSlide(0);

    const handleKey = () => {
      if (this.isTransitioning) return;
      if (this.finishTypingFn()) return;
      this.advanceSlide();
    };

    this.input.keyboard?.on('keydown-SPACE', handleKey);
    this.input.keyboard?.on('keydown-Z', handleKey);
    this.input.keyboard?.on('keydown-ENTER', handleKey);
    this.input.keyboard?.on('keydown-E', handleKey);
  }

  private advanceSlide(): void {
    if (this.isTransitioning) return;
    SoundManager.playUiConfirm();

    if (this.slideIndex < INTRO_SLIDES.length - 1) {
      this.isTransitioning = true;
      this.tweens.add({
        targets: this.artworkContainer,
        alpha: 0,
        duration: 260,
        onComplete: () => {
          this.slideIndex++;
          this.showSlide(this.slideIndex);
          this.tweens.add({
            targets: this.artworkContainer,
            alpha: 1,
            duration: 260,
            onComplete: () => {
              this.isTransitioning = false;
            }
          });
        }
      });
    } else {
      this.isTransitioning = true;
      UIOverlay.clearScreenLayer();
      GameState.prepareForLevel(1);
      this.cameras.main.fadeOut(450, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start('Level1HouseScene');
        this.scene.launch('HUDScene');
      });
    }
  }

  private showSlide(index: number): void {
    this.artworkContainer.removeAll(true);
    const g = this.add.graphics();
    this.artworkContainer.add(g);

    if (index === 0) {
      g.fillStyle(0x1c1d26, 1);
      g.fillRect(34, 18, 412, 140);
      g.fillStyle(0x363847, 1);
      g.fillTriangle(55, 158, 145, 52, 240, 158);
      g.fillTriangle(205, 158, 315, 44, 430, 158);
      g.fillStyle(0x262833, 1);
      g.fillRect(160, 102, 68, 56);
      g.fillRect(245, 110, 58, 48);
      g.fillStyle(0x9ca3af, 0.22);
      g.fillRect(50, 80, 190, 6);
      g.fillRect(220, 118, 200, 6);
      const emi = this.add.sprite(130, 140, 'emiliano_stage_0', 0);
      emi.play('emiliano_0_idle');
      this.artworkContainer.add(emi);
    } else if (index === 1) {
      g.fillStyle(0x141422, 1);
      g.fillRect(34, 18, 412, 140);
      g.fillStyle(0x232333, 1);
      g.fillRect(34, 142, 412, 16);

      const halo = this.add
        .image(244, 116, 'warm_glow_circle')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(1.1);
      const emi = this.add.sprite(206, 126, 'emiliano_stage_0', 0);
      emi.play('emiliano_0_idle');
      const candle = this.add.sprite(244, 130, 'candle_prop', 1);
      candle.play('candle_flame_loop');
      const spark = this.add.image(208, 124, 'pixel_spark').setTint(0xfde047).setScale(1.4);
      const chispa = this.add.sprite(280, 102, 'chispa_stage_0', 0);
      chispa.play('chispa_0_flap');
      this.artworkContainer.add([halo, emi, candle, spark, chispa]);
    } else {
      g.fillStyle(0x15112b, 1);
      g.fillRect(34, 18, 412, 140);
      const cols = [0x9ca3af, 0xfde047, 0xf97316, 0x9333ea, 0x38bdf8];
      cols.forEach((col, i) => {
        const px = 104 + i * 68;
        g.fillStyle(col, 0.22);
        g.fillCircle(px, 100, 22);
        g.fillStyle(col, 0.9);
        g.fillRect(px - 14, 138, 28, 5);
      });
      const emi = this.add.sprite(104, 122, 'emiliano_stage_3', 4);
      emi.play('emiliano_3_run');
      const chispa = this.add.sprite(144, 100, 'chispa_stage_4', 0);
      chispa.play('chispa_4_flap');
      const photo = this.add.sprite(376, 98, 'memory_photo', 0);
      photo.play('memory_photo_float');
      this.artworkContainer.add([emi, chispa, photo]);
    }

    const ctrl = UIOverlay.renderIntroSlide(index, INTRO_SLIDES.length, INTRO_SLIDES[index], () =>
      this.advanceSlide()
    );
    this.finishTypingFn = ctrl.finishTyping;
  }
}
