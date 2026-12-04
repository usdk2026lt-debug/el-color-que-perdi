import Phaser from 'phaser';
import { MemoryArtFactory } from '../art/MemoryArtFactory';
import { PaletteSystem } from '../art/PaletteSystem';
import { SoundManager } from '../audio/SoundManager';
import { DEPTH } from '../systems/Depths';
import { UIOverlay } from '../ui/UIOverlay';

interface RevealData {
  photoNumber?: number;
  nextScene?: string;
}

interface MicroMote {
  img: Phaser.GameObjects.Image;
  baseX: number;
  baseY: number;
  vx: number;
  vy: number;
  phase: number;
  mode: 'steam' | 'sparkle' | 'petal';
}

const PHOTO_CAPTIONS: Record<number, { title: string; line: string; colorLabel: string }> = {
  1: {
    title: 'Recuerdo I — La Cocina de la Abuelita',
    line: '“Aunque la casa hoy esté en silencio, el calor del chocolate que preparabas sigue vivo en mi pecho.”',
    colorLabel: 'Chispa despierta su luz dorada'
  },
  2: {
    title: 'Recuerdo II — Tarde en la Plaza',
    line: '“Cuando el enojo me nublaba, me tomabas de la mano junto a la fuente hasta enseñarme a respirar.”',
    colorLabel: 'Chispa recupera el naranja alebrije'
  },
  3: {
    title: 'Recuerdo III — La Milpa al Atardecer',
    line: '“Entre el maíz alto aprendí que perderse un instante no da miedo si escucho hacia dónde late el corazón.”',
    colorLabel: 'Las alas de Chispa se tiñen de rojo y morado'
  },
  4: {
    title: 'Recuerdo IV — Orilla del Río',
    line: '“Con tu pañuelo bordado secaste mis lágrimas… como el río que refleja la luna después de la lluvia.”',
    colorLabel: 'La cola de Chispa brilla en azul celeste y rojo'
  },
  5: {
    title: 'Recuerdo V — La Ofrenda Juntos',
    line: '“Rodeados de cempasúchil y veladoras entendí que el amor verdadero jamás pierde su color.”',
    colorLabel: 'Chispa resplandece con todos los colores de la memoria'
  }
};

export class MemoryRevealScene extends Phaser.Scene {
  private photoNumber = 1;
  private nextScene = 'Level2AlleyScene';
  private transitioning = false;

  private polaroidContainer!: Phaser.GameObjects.Container;
  private chispaPreview!: Phaser.GameObjects.Sprite;
  private chispaHalo!: Phaser.GameObjects.Image;
  private microMotes: MicroMote[] = [];
  private microActive = false;
  private floatTime = 0;

  constructor() {
    super('MemoryRevealScene');
  }

  public init(data: RevealData): void {
    this.photoNumber = Phaser.Math.Clamp(data.photoNumber ?? 1, 1, 5);
    this.nextScene = data.nextScene ?? 'Level2AlleyScene';
    this.transitioning = false;
    this.microMotes = [];
    this.microActive = false;
    this.floatTime = 0;
  }

  public create(): void {
    UIOverlay.setHudVisible(false);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.tweens.killAll();
      this.time.removeAllEvents();
    });

    this.cameras.main.setBackgroundColor('#080614');
    this.cameras.main.fadeIn(450, 0, 0, 0);
    SoundManager.setTension(0);
    SoundManager.playMusic('reveal');

    // Subtle starry sanctuary backdrop
    for (let i = 0; i < 28; i++) {
      const star = this.add
        .image((i * 73 + 17) % 472, (i * 31 + 11) % 260, i % 5 === 0 ? 'pixel_spark' : 'pixel_dot')
        .setDepth(DEPTH.SKY)
        .setTint(i % 2 === 0 ? 0xfde047 : 0xc4b5fd)
        .setAlpha(0.35 + (i % 4) * 0.12)
        .setScale(i % 5 === 0 ? 0.7 : 0.9);
      this.tweens.add({
        targets: star,
        alpha: 0.15,
        duration: 1100 + (i % 5) * 320,
        yoyo: true,
        repeat: -1
      });
    }

    const meta = PHOTO_CAPTIONS[this.photoNumber] ?? PHOTO_CAPTIONS[1];
    const polaroidX = 186;
    const polaroidY = 104;
    const fw = MemoryArtFactory.FRAME_W; // 144
    const fh = MemoryArtFactory.FRAME_H; // 122

    // Warm soft halo behind the Polaroid
    const photoBackdropGlow = this.add
      .image(polaroidX, polaroidY, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(2.2)
      .setAlpha(0)
      .setDepth(DEPTH.INTERACTABLES - 1);

    // Polaroid Container (slides in from below with slight tilt, then straightens!)
    this.polaroidContainer = this.add
      .container(polaroidX, polaroidY + 86)
      .setRotation(-0.12)
      .setScale(0.92)
      .setAlpha(0)
      .setDepth(DEPTH.INTERACTABLES);

    const sepiaImg = this.add.image(0, 0, `portrait_sepia_${this.photoNumber}`);
    const colorImg = this.add.image(0, 0, `portrait_color_${this.photoNumber}`);
    colorImg.setCrop(0, 0, 0, fh);

    // Golden wave shimmer beam sweeping left-to-right across the Polaroid!
    const waveBeam = this.add
      .rectangle(-fw / 2, -5, 5, fh - 16, 0xfef08a, 0.92)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setVisible(false);
    const waveGlow = this.add
      .image(-fw / 2, -5, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.55, 1.85)
      .setAlpha(0.75)
      .setVisible(false);

    this.polaroidContainer.add([sepiaImg, colorImg]);
    this.buildPhotoMicroLife(); // Adds scene-specific live micro-details inside the Polaroid!
    this.polaroidContainer.add([waveGlow, waveBeam]);

    // Chispa floating on the right side awaiting the memory's light!
    const chispaX = 344;
    const chispaY = 104;
    const prevStage = Math.max(0, this.photoNumber - 1);

    this.chispaHalo = this.add
      .image(chispaX, chispaY, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.9)
      .setAlpha(0.38)
      .setDepth(DEPTH.CHISPA - 1);

    this.chispaPreview = this.add
      .sprite(chispaX, chispaY, `chispa_stage_${prevStage}`, 0)
      .setScale(2)
      .setDepth(DEPTH.CHISPA);
    this.chispaPreview.play(`chispa_${prevStage}_flap`);

    // 1. Polaroid smooth slide-in & straighten
    this.tweens.add({
      targets: this.polaroidContainer,
      y: polaroidY,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 740,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        // 2. Progressive Left-to-Right Golden Wave Color Reveal!
        SoundManager.playPhotoCollect();
        waveBeam.setVisible(true);
        waveGlow.setVisible(true);
        this.microActive = true;

        this.tweens.add({
          targets: photoBackdropGlow,
          alpha: 0.58,
          duration: 1650,
          ease: 'Sine.easeOut'
        });

        const waveState = { w: 0 };
        let sparkTick = 0;
        this.tweens.add({
          targets: waveState,
          w: fw,
          duration: 1750,
          ease: 'Sine.easeInOut',
          onUpdate: () => {
            const cw = Math.round(waveState.w);
            colorImg.setCrop(0, 0, cw, fh);
            const localX = -fw / 2 + cw;
            waveBeam.x = localX;
            waveGlow.x = localX;

            sparkTick++;
            if (sparkTick % 3 === 0 && cw > 8 && cw < fw - 8) {
              const sp = this.add
                .image(
                  this.polaroidContainer.x + localX,
                  this.polaroidContainer.y + Phaser.Math.Between(-44, 34),
                  'pixel_spark'
                )
                .setDepth(DEPTH.PARTICLES)
                .setTint(sparkTick % 2 === 0 ? 0xfef08a : 0xf97316)
                .setScale(0.85);
              this.tweens.add({
                targets: sp,
                x: sp.x - Phaser.Math.Between(6, 16),
                y: sp.y - Phaser.Math.Between(6, 14),
                alpha: 0,
                duration: 480,
                onComplete: () => sp.destroy()
              });
            }
          },
          onComplete: () => {
            sepiaImg.setVisible(false);
            waveBeam.setVisible(false);
            waveGlow.setVisible(false);
            // 3. Curved Luminous Particle Stream from Polaroid -> Chispa!
            this.streamLightToChispa(polaroidX + fw / 2 - 8, polaroidY, chispaX, chispaY);
          }
        });
      }
    });

    const proceed = () => {
      if (this.transitioning) return;
      this.transitioning = true;
      SoundManager.playUiConfirm();
      UIOverlay.clearScreenLayer();
      this.cameras.main.fadeOut(400, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start(this.nextScene);
        if (!this.scene.isActive('HUDScene')) {
          this.scene.launch('HUDScene');
        } else {
          this.scene.bringToTop('HUDScene');
          UIOverlay.setHudVisible(true);
        }
      });
    };

    UIOverlay.renderMemoryReveal(meta.title, meta.line, meta.colorLabel, proceed);

    this.input.keyboard?.on('keydown-SPACE', proceed);
    this.input.keyboard?.on('keydown-Z', proceed);
    this.input.keyboard?.on('keydown-ENTER', proceed);
    this.input.keyboard?.on('keydown-E', proceed);
  }

  /**
   * Builds live micro-details inside the 128x96 Polaroid frame (local coords: x in [-64..64], y in [-53..43])
   */
  private buildPhotoMicroLife(): void {
    const ox = -64; // top-left of inner 128x96 image inside 144x122 Polaroid!
    const oy = -53;

    if (this.photoNumber === 1) {
      // Animated hot-chocolate steam wisps curling up from the clay mug at (63, 58)!
      for (let i = 0; i < 5; i++) {
        const wisp = this.add
          .image(ox + 61 + (i % 2) * 4, oy + 56 - i * 4, 'dust_puff')
          .setTint(0xfef9c3)
          .setAlpha(0)
          .setScale(0.65);
        this.polaroidContainer.add(wisp);
        this.microMotes.push({
          img: wisp,
          baseX: ox + 62 + (i % 2) * 3,
          baseY: oy + 57,
          vx: 0,
          vy: -9 - i * 1.5,
          phase: i * 1.25,
          mode: 'steam'
        });
      }
    } else if (this.photoNumber === 2) {
      // Sparkling sunset fountain droplets & warm plaza light motes
      for (let i = 0; i < 6; i++) {
        const drop = this.add
          .image(ox + 18 + i * 16, oy + 36 + (i % 3) * 8, 'pixel_dot')
          .setTint(i < 2 ? 0xbae6fd : 0xfde047)
          .setAlpha(0);
        this.polaroidContainer.add(drop);
        this.microMotes.push({
          img: drop,
          baseX: drop.x,
          baseY: drop.y,
          vx: 0,
          vy: 0,
          phase: i * 1.1,
          mode: 'sparkle'
        });
      }
    } else if (this.photoNumber === 3) {
      // Sunset milpa fireflies & golden pollen
      for (let i = 0; i < 6; i++) {
        const ff = this.add
          .image(ox + 16 + i * 18, oy + 26 + (i % 3) * 14, 'pixel_dot')
          .setTint(0xfef08a)
          .setAlpha(0);
        this.polaroidContainer.add(ff);
        this.microMotes.push({
          img: ff,
          baseX: ff.x,
          baseY: ff.y,
          vx: 3,
          vy: -4,
          phase: i * 1.3,
          mode: 'sparkle'
        });
      }
    } else if (this.photoNumber === 4) {
      // Shimmering moonlight river ripples & lavender glints
      for (let i = 0; i < 6; i++) {
        const gl = this.add
          .image(ox + 12 + (i % 3) * 10, oy + 48 + i * 6, 'pixel_dot')
          .setTint(i % 2 === 0 ? 0xe0f2fe : 0xd8b4fe)
          .setAlpha(0);
        this.polaroidContainer.add(gl);
        this.microMotes.push({
          img: gl,
          baseX: gl.x,
          baseY: gl.y,
          vx: 0,
          vy: 0,
          phase: i * 1.4,
          mode: 'sparkle'
        });
      }
    } else {
      // Falling cempasúchil petals & flickering veladora sparks
      for (let i = 0; i < 6; i++) {
        const pt = this.add
          .image(ox + 18 + i * 18, oy + 12 + (i % 3) * 14, 'pixel_dot')
          .setTint(i % 2 === 0 ? 0xf97316 : 0xfde047)
          .setAlpha(0);
        this.polaroidContainer.add(pt);
        this.microMotes.push({
          img: pt,
          baseX: pt.x,
          baseY: oy + 10,
          vx: -4,
          vy: 10,
          phase: i * 1.2,
          mode: 'petal'
        });
      }
    }
  }

  /**
   * Sends curved Bézier light particles from the revealed Polaroid into Chispa,
   * triggering Chispa's joyful spin + flash + new color unlock!
   */
  private streamLightToChispa(fromX: number, fromY: number, toX: number, toY: number): void {
    const sparkColors = PaletteSystem.getChispaSparkColors(this.photoNumber);

    for (let i = 0; i < 14; i++) {
      this.time.delayedCall(i * 38, () => {
        const startY = fromY + Phaser.Math.Between(-32, 28);
        const ctrlX = (fromX + toX) * 0.5;
        const ctrlY = Math.min(fromY, toY) - 38 + (i % 3) * 18;
        const orb = this.add
          .image(fromX, startY, i % 2 === 0 ? 'pixel_spark' : 'pixel_dot')
          .setDepth(DEPTH.LIGHT_GLOW)
          .setTint(sparkColors[i % sparkColors.length])
          .setScale(i % 2 === 0 ? 1.15 : 1.4);

        const st = { t: 0 };
        this.tweens.add({
          targets: st,
          t: 1,
          duration: 540,
          ease: 'Cubic.easeInOut',
          onUpdate: () => {
            const u = 1 - st.t;
            orb.x = u * u * fromX + 2 * u * st.t * ctrlX + st.t * st.t * toX;
            orb.y = u * u * startY + 2 * u * st.t * ctrlY + st.t * st.t * toY;
          },
          onComplete: () => orb.destroy()
        });
      });
    }

    // Chispa receives the memory light: joyful spin, hop, halo burst & color unlock!
    this.time.delayedCall(560, () => {
      SoundManager.playCandleLight();
      this.chispaPreview.setTexture(`chispa_stage_${this.photoNumber}`);
      this.chispaPreview.play(`chispa_${this.photoNumber}_flap`);
      this.chispaHalo.setTint(sparkColors[0] ?? 0xfde047);

      this.tweens.add({
        targets: this.chispaPreview,
        angle: 360,
        y: toY - 12,
        scaleX: 2.35,
        scaleY: 2.35,
        duration: 420,
        yoyo: true,
        ease: 'Back.easeOut',
        onComplete: () => {
          this.chispaPreview.setAngle(0);
          this.chispaPreview.setScale(2);
        }
      });

      this.tweens.add({
        targets: this.chispaHalo,
        scaleX: 1.85,
        scaleY: 1.85,
        alpha: 0.9,
        duration: 320,
        yoyo: true
      });

      for (let i = 0; i < 20; i++) {
        const ang = (Math.PI * 2 * i) / 20;
        const sp = this.add
          .image(toX, toY, 'pixel_spark')
          .setDepth(DEPTH.PARTICLES)
          .setTint(sparkColors[i % sparkColors.length]);
        this.tweens.add({
          targets: sp,
          x: toX + Math.cos(ang) * 38,
          y: toY + Math.sin(ang) * 38,
          alpha: 0,
          duration: 680,
          onComplete: () => sp.destroy()
        });
      }
    });
  }

  public update(_time: number, rawDelta: number): void {
    const delta = Math.min(rawDelta, 33);
    const dt = delta / 1000;
    this.floatTime += dt * 2.8;

    // Gentle breathing float on Chispa & the revealed Polaroid
    if (this.chispaPreview) {
      this.chispaPreview.x = 344 + Math.cos(this.floatTime * 0.8) * 2;
      this.chispaHalo.setPosition(this.chispaPreview.x, this.chispaPreview.y);
    }

    if (!this.microActive) return;

    for (const m of this.microMotes) {
      m.phase += dt * 3.2;
      if (m.mode === 'steam') {
        m.img.y += m.vy * dt;
        m.img.x = m.baseX + Math.sin(m.phase) * 2.2;
        const progress = (m.baseY - m.img.y) / 22;
        m.img.setAlpha(Math.max(0, Math.sin(progress * Math.PI) * 0.72));
        if (m.img.y < m.baseY - 22) {
          m.img.y = m.baseY;
        }
      } else if (m.mode === 'petal') {
        m.img.y += m.vy * dt;
        m.img.x += (m.vx + Math.sin(m.phase) * 4) * dt;
        m.img.setAlpha(0.82);
        if (m.img.y > 38) {
          m.img.y = m.baseY;
          m.img.x = m.baseX;
        }
      } else {
        m.img.x = m.baseX + Math.cos(m.phase) * 2;
        m.img.y = m.baseY + Math.sin(m.phase * 1.4) * 2;
        m.img.setAlpha(0.3 + 0.6 * (0.5 + 0.5 * Math.sin(m.phase * 1.7)));
      }
    }
  }
}
