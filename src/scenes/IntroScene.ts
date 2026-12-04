import Phaser from 'phaser';
import { ArchitectureFactory } from '../art/ArchitectureFactory';
import { PixelFactory } from '../art/PixelFactory';
import { SoundManager } from '../audio/SoundManager';
import { GameState } from '../state/GameState';
import { DEPTH } from '../systems/Depths';
import { LevelBuilder } from '../systems/LevelBuilder';
import { UIOverlay } from '../ui/UIOverlay';

const INTRO_SLIDES: string[] = [
  'En México creemos que la muerte no es el final, sino un viaje. Pero cuando alguien se va, a veces nosotros nos quedamos atrapados en un mundo gris sin saber cómo regresar al color.',
  'Tú eres Emiliano, un niño de la ciudad que perdió a su abuelita. Una noche de Día de Muertos, mientras prendes una vela, una luz parpadea en tu pecho. De ella nace un alebrije pequeño y desconocido.',
  'Ese alebrije es tu memoria y juntos deben cruzar los 5 senderos del Mictlán para recordar lo que el dolor te hizo olvidar: que el amor nunca se apaga, solo se transforma.'
];

interface SlideRig {
  container: Phaser.GameObjects.Container;
  update: (time: number, dt: number) => void;
  destroy: () => void;
}

interface FloatingMote {
  img: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  baseAlpha: number;
  wrapMinX: number;
  wrapMaxX: number;
  wrapMinY: number;
  wrapMaxY: number;
}

interface TransientParticle {
  img: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
  maxAlpha: number;
}

export class IntroScene extends Phaser.Scene {
  private slideIndex = 0;
  private isTransitioning = false;
  private activeRigs: SlideRig[] = [];
  private finishTypingFn: () => boolean = () => false;

  constructor() {
    super('IntroScene');
  }

  public create(): void {
    this.scene.stop('HUDScene');
    UIOverlay.setHudVisible(false);

    this.slideIndex = 0;
    this.isTransitioning = false;
    this.activeRigs = [];

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.tweens.killAll();
      this.time.removeAllEvents();
      for (const rig of this.activeRigs) {
        rig.destroy();
      }
      this.activeRigs = [];
    });

    this.ensureIntroTextures();

    this.cameras.main.setBackgroundColor('#070710');
    this.cameras.main.fadeIn(500, 0, 0, 0);
    SoundManager.setTension(0);
    SoundManager.playMusic('intro');

    // Subtle cinematic top/bottom letterbox trim & fine inner frame
    const cineFrame = this.add.graphics().setDepth(DEPTH.FG_SILHOUETTE + 2);
    cineFrame.fillStyle(0x05050c, 0.92);
    cineFrame.fillRect(0, 0, 480, 6);
    cineFrame.fillRect(0, 264, 480, 6);
    cineFrame.lineStyle(1, 0xfde047, 0.16);
    cineFrame.strokeRect(6, 7, 468, 256);

    const firstRig = this.createSlideRig(0);
    firstRig.container.setAlpha(1);
    this.activeRigs.push(firstRig);
    this.syncDialogueOverlay(0);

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

  public update(time: number, rawDelta: number): void {
    const dt = Math.min(rawDelta, 33) / 1000;
    for (const rig of this.activeRigs) {
      rig.update(time, dt);
    }
  }

  private syncDialogueOverlay(index: number): void {
    const ctrl = UIOverlay.renderIntroSlide(index, INTRO_SLIDES.length, INTRO_SLIDES[index], () =>
      this.advanceSlide()
    );
    this.finishTypingFn = ctrl.finishTyping;
  }

  private advanceSlide(): void {
    if (this.isTransitioning) return;
    SoundManager.playUiConfirm();

    if (this.slideIndex < INTRO_SLIDES.length - 1) {
      this.isTransitioning = true;
      const prevRig = this.activeRigs[this.activeRigs.length - 1];
      this.slideIndex++;

      const nextRig = this.createSlideRig(this.slideIndex);
      nextRig.container.setAlpha(0);
      this.activeRigs.push(nextRig);

      // True simultaneous crossfade between dioramas (zero black cuts!)
      this.syncDialogueOverlay(this.slideIndex);

      if (prevRig) {
        this.tweens.add({
          targets: prevRig.container,
          alpha: 0,
          duration: 680,
          ease: 'Sine.easeInOut'
        });
      }

      this.tweens.add({
        targets: nextRig.container,
        alpha: 1,
        duration: 680,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          if (prevRig) {
            prevRig.destroy();
            this.activeRigs = this.activeRigs.filter((r) => r !== prevRig);
          }
          this.isTransitioning = false;
        }
      });
    } else {
      this.isTransitioning = true;
      UIOverlay.clearScreenLayer();
      GameState.prepareForLevel(1);
      this.cameras.main.fadeOut(480, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start('Level1HouseScene');
        this.scene.launch('HUDScene');
      });
    }
  }

  private createSlideRig(index: number): SlideRig {
    if (index === 0) return this.buildSlide1GreyWorld();
    if (index === 1) return this.buildSlide2CandleAndChispaBirth();
    return this.buildSlide3FivePathsHorizon();
  }

  // ===========================================================================
  // PRE-RENDERED HI-BIT CANVAS TEXTURES FOR INTRO DIORAMAS (60 FPS CACHED)
  // ===========================================================================

  private ensureIntroTextures(): void {
    // 1. Neutral Pure-White Radial Halo (64x64) for crisp untainted ADD color tinting
    if (!this.textures.exists('intro_white_halo_64')) {
      const tex = this.textures.createCanvas('intro_white_halo_64', 64, 64)!;
      const ctx = tex.getContext();
      const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.90)');
      grad.addColorStop(0.42, 'rgba(255, 255, 255, 0.34)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
      tex.refresh();
    }

    // 2. Soft Pixel Breath Vapor Puff (10x8) for Emiliano's warm breath in cold air
    if (!this.textures.exists('intro_breath_puff')) {
      const tex = this.textures.createCanvas('intro_breath_puff', 10, 8)!;
      const ctx = tex.getContext();
      ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.fillRect(2, 2, 5, 4);
      ctx.fillRect(1, 3, 7, 2);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
      ctx.fillRect(3, 3, 3, 2);
      ctx.fillStyle = 'rgba(203, 213, 225, 0.38)';
      ctx.fillRect(7, 1, 2, 2);
      ctx.fillRect(0, 4, 2, 2);
      tex.refresh();
    }

    // 3. Graded Dithered Mist Band (520x44) between mountain cordilleras & village
    if (!this.textures.exists('intro_valley_mist_band')) {
      const tex = this.textures.createCanvas('intro_valley_mist_band', 520, 44)!;
      const ctx = tex.getContext();
      for (let y = 0; y < 44; y++) {
        const env = Math.sin((y / 43) * Math.PI);
        for (let x = 0; x < 520; x++) {
          const undulate = Math.sin((x / 520) * Math.PI * 6) * 0.12;
          if (env * 0.56 + undulate > PixelFactory.bayerThreshold(x, y)) {
            ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      tex.refresh();
    }

    // 4. Slide 1 Sky: Bayer-dithered cold ash night sky + full moon with soft multi-ring halo
    if (!this.textures.exists('intro_slide1_sky')) {
      const tex = this.textures.createCanvas('intro_slide1_sky', 520, 270)!;
      const ctx = tex.getContext();
      PixelFactory.drawDitheredGradient(ctx, 0, 0, 520, 200, [
        '#070810',
        '#0f1320',
        '#1b2133',
        '#2b334a',
        '#3a435e'
      ]);
      ctx.fillStyle = '#141824';
      ctx.fillRect(0, 200, 520, 70);

      // Dithered multi-ring lunar halo around (432, 34) — clear above Sierra saddle!
      const mx = 432;
      const my = 34;
      for (let py = my - 34; py <= my + 34; py++) {
        for (let px = mx - 34; px <= mx + 34; px++) {
          const dist = Math.hypot(px - mx, py - my);
          if (dist < 34 && dist > 11) {
            const strength = (1 - (dist - 11) / 23) * 0.52;
            if (strength > PixelFactory.bayerThreshold(px, py)) {
              ctx.fillStyle = dist < 21 ? 'rgba(226, 232, 240, 0.24)' : 'rgba(148, 163, 184, 0.14)';
              ctx.fillRect(px, py, 1, 1);
            }
          }
        }
      }
      // Crisp pixel full moon + subtle craters
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(mx - 9, my - 9, 18, 18);
      ctx.fillRect(mx - 7, my - 11, 14, 22);
      ctx.fillRect(mx - 11, my - 7, 22, 14);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(mx - 5, my - 4, 4, 3);
      ctx.fillRect(mx + 2, my + 2, 4, 3);
      ctx.fillRect(mx - 2, my + 5, 3, 2);
      tex.refresh();
    }

    // 5. Slide 2 Intimate Home Ofrenda Interior (480x270 Hi-Bit Pixel Art)
    if (!this.textures.exists('intro_slide2_room')) {
      const tex = this.textures.createCanvas('intro_slide2_room', 480, 270)!;
      const ctx = tex.getContext();

      // Penumbrous adobe wall with Bayer dithered vignette
      PixelFactory.drawDitheredGradient(ctx, 0, 0, 480, 144, [
        '#090813',
        '#121022',
        '#1b1830',
        '#231f3b'
      ]);

      // Subtle adobe plaster patches & exposed warm-muted adobe bricks
      for (let i = 0; i < 26; i++) {
        const px = 22 + ((i * 37) % 430);
        const py = 24 + ((i * 19) % 102);
        ctx.fillStyle = i % 2 === 0 ? '#292445' : '#161329';
        ctx.fillRect(px, py, 6 + (i % 5), 2 + (i % 2));
      }
      // Small exposed adobe brick cluster on right wall
      for (const [bx, by] of [
        [398, 66],
        [406, 66],
        [402, 70],
        [410, 70]
      ]) {
        ctx.fillStyle = '#33243b';
        ctx.fillRect(bx, by, 7, 3);
        ctx.fillStyle = '#47314f';
        ctx.fillRect(bx + 1, by, 5, 2);
      }

      // Carved dark wood ceiling vigas
      ctx.fillStyle = '#0c0a17';
      ctx.fillRect(0, 0, 480, 15);
      for (let vx = 14; vx < 470; vx += 32) {
        ctx.fillStyle = '#181326';
        ctx.fillRect(vx, 6, 12, 13);
        ctx.fillStyle = '#2d2442';
        ctx.fillRect(vx + 1, 7, 10, 3);
      }

      // Muted Puebla Talavera Tile Wainscot Frieze (y = 136..154)
      ctx.fillStyle = '#2e294e';
      ctx.fillRect(0, 135, 480, 2);
      ctx.fillStyle = '#17152b';
      ctx.fillRect(0, 137, 480, 16);
      for (let tx = 4; tx < 476; tx += 16) {
        ctx.fillStyle = '#252347';
        ctx.fillRect(tx, 138, 14, 14);
        // Classic Talavera cobalt-indigo diamond &muted ochre center dot
        ctx.fillStyle = '#3b3b75';
        ctx.fillRect(tx + 5, 140, 4, 10);
        ctx.fillRect(tx + 2, 143, 10, 4);
        ctx.fillStyle = '#785c3a';
        ctx.fillRect(tx + 6, 144, 2, 2);
      }
      ctx.fillStyle = '#131122';
      ctx.fillRect(0, 153, 480, 31);
      ctx.fillStyle = '#39325c';
      ctx.fillRect(0, 153, 480, 1);

      // Terracotta & volcanic stone interior floor (y = 184..270)
      PixelFactory.drawDitheredGradient(ctx, 0, 184, 480, 86, ['#1c162b', '#130f20', '#0a0814']);
      ctx.fillStyle = '#2e2545';
      ctx.fillRect(0, 184, 480, 2);
      for (let fx = 0; fx < 480; fx += 28) {
        ctx.fillStyle = '#0e0b1a';
        ctx.fillRect(fx, 185, 1, 85);
      }

      // Nocturnal Colonial Window (x = 64..142, y = 30..114)
      ctx.fillStyle = '#0e0c1b';
      ctx.fillRect(60, 26, 86, 92);
      ctx.fillStyle = '#2d243d';
      ctx.fillRect(62, 28, 82, 88);
      PixelFactory.drawDitheredGradient(ctx, 68, 34, 70, 76, ['#060814', '#10172b', '#1f2942']);
      // Pale crescent moon + tiny stars outside window
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(114, 44, 9, 9);
      ctx.fillStyle = '#0d1324';
      ctx.fillRect(117, 43, 7, 8);
      for (const [sx, sy] of [
        [76, 42],
        [92, 50],
        [82, 64],
        [126, 62],
        [98, 40]
      ]) {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(sx, sy, 1, 1);
      }
      // Distant rooftop & church spire silhouette through window
      ctx.fillStyle = '#111626';
      ctx.fillRect(68, 92, 70, 18);
      ctx.fillRect(82, 80, 12, 14);
      ctx.fillRect(87, 74, 2, 6);
      // Wrought-iron window bars + wooden sill
      ctx.fillStyle = '#090812';
      for (let bx = 80; bx <= 128; bx += 12) {
        ctx.fillRect(bx, 34, 2, 76);
      }
      ctx.fillRect(68, 60, 70, 2);
      ctx.fillRect(68, 86, 70, 2);
      ctx.fillStyle = '#3f3354';
      ctx.fillRect(58, 114, 90, 5);

      // Soft diagonal cool moonbeam slanting from window onto wall/floor
      ctx.fillStyle = 'rgba(148, 163, 184, 0.05)';
      ctx.beginPath();
      ctx.moveTo(68, 110);
      ctx.lineTo(138, 110);
      ctx.lineTo(192, 184);
      ctx.lineTo(104, 184);
      ctx.closePath();
      ctx.fill();

      // Woven Zapotec-style rug under table & Emiliano
      ctx.fillStyle = '#2d1c3d';
      ctx.fillRect(166, 185, 228, 5);
      ctx.fillStyle = '#6b3446';
      ctx.fillRect(176, 186, 208, 3);

      // Intimate Home Ofrenda Table (x = 228..388, y = 132..185)
      ctx.fillStyle = '#261729';
      ctx.fillRect(234, 136, 148, 49);
      ctx.fillStyle = '#3d2538';
      ctx.fillRect(228, 132, 160, 6);
      // Table legs
      ctx.fillStyle = '#1b1020';
      ctx.fillRect(238, 152, 8, 33);
      ctx.fillRect(370, 152, 8, 33);

      // Deep purple altar tablecloth + scalloped papel picado trim
      ctx.fillStyle = '#3b1c59';
      ctx.fillRect(232, 133, 152, 16);
      ctx.fillStyle = '#58287a';
      ctx.fillRect(232, 133, 152, 3);
      const trimCols = ['#7e22ce', '#b45309', '#9d174d', '#ca8a04'];
      for (let px = 234; px < 380; px += 12) {
        ctx.fillStyle = trimCols[(px / 12) % trimCols.length | 0];
        ctx.fillRect(px, 148, 10, 7);
        ctx.clearRect(px + 3, 150, 4, 2);
        ctx.clearRect(px + 2, 154, 6, 2);
      }

      // Upper altar tier box (x = 290..356, y = 118..133)
      ctx.fillStyle = '#2e1647';
      ctx.fillRect(290, 118, 66, 15);
      ctx.fillStyle = '#6d3594';
      ctx.fillRect(290, 118, 66, 2);

      // Shadowed Portrait Frame on upper tier (x = 308..338, y = 84..118) — memory still in shadow!
      ctx.fillStyle = '#4a2c2a';
      ctx.fillRect(308, 84, 30, 34);
      ctx.fillStyle = '#784737';
      ctx.fillRect(309, 85, 28, 2);
      ctx.fillRect(309, 85, 2, 32);
      ctx.fillStyle = '#12101f';
      ctx.fillRect(312, 88, 22, 26);
      // Faint silhouette of Abuelita in shadow inside the frame
      ctx.fillStyle = '#221e38';
      ctx.fillRect(319, 95, 8, 8);
      ctx.fillRect(316, 103, 14, 11);

      // Clay jarrito, pan de muerto & copalera on table
      ctx.fillStyle = '#6e3426';
      ctx.fillRect(360, 122, 10, 11);
      ctx.fillStyle = '#9a4a35';
      ctx.fillRect(361, 124, 5, 7);
      // Pan de muerto
      ctx.fillStyle = '#92400e';
      ctx.fillRect(280, 126, 14, 7);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(282, 124, 10, 4);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(286, 123, 2, 2);

      // Scattered bright Cempasúchil petals on table & floor
      const petalSpots = [
        [242, 132],
        [250, 134],
        [272, 133],
        [296, 117],
        [346, 117],
        [352, 133],
        [374, 132],
        [218, 185],
        [228, 186],
        [248, 185],
        [308, 186],
        [342, 185]
      ];
      for (const [cx, cy] of petalSpots) {
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(cx, cy, 4, 2);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(cx + 1, cy, 2, 1);
      }

      tex.refresh();
    }

    // 6. Slide 3 Sky & Luminous Petal Cobblestone Path toward Mictlán Arch
    if (!this.textures.exists('intro_slide3_sky')) {
      const tex = this.textures.createCanvas('intro_slide3_sky', 520, 270)!;
      const ctx = tex.getContext();
      PixelFactory.drawDitheredGradient(ctx, 0, 0, 520, 200, [
        '#060412',
        '#0f0a26',
        '#1c133d',
        '#2c1d56',
        '#3b266b'
      ]);
      ctx.fillStyle = '#120b24';
      ctx.fillRect(0, 200, 520, 70);
      tex.refresh();
    }

    if (!this.textures.exists('intro_slide3_sendero')) {
      const tex = this.textures.createCanvas('intro_slide3_sendero', 480, 96)!;
      const ctx = tex.getContext();

      // Base twilight volcanic ground (local y = 0 corresponds to world y = 174)
      PixelFactory.drawDitheredGradient(ctx, 0, 8, 480, 88, ['#24193d', '#18102b', '#0d081a']);
      ctx.fillStyle = '#3b2c5e';
      ctx.fillRect(0, 8, 480, 2);

      // Cobblestone courses with lunar-violet rim highlights
      for (let row = 0; row < 5; row++) {
        const ry = 11 + row * 8;
        const step = 14 + row * 2;
        for (let sx = (row % 2) * 7; sx < 480; sx += step) {
          ctx.fillStyle = '#31234f';
          ctx.fillRect(sx, ry, step - 2, 6);
          ctx.fillStyle = '#4c3a75';
          ctx.fillRect(sx + 1, ry, step - 4, 1);
        }
      }

      // Radiant Cempasúchil Petal Trail streaming right through the Colonial Arch (x = 40..440)
      for (let px = 24; px < 456; px += 5) {
        const wave = Math.round(Math.sin(px * 0.045) * 2.5);
        const cy = 13 + wave;
        ctx.fillStyle = '#9a3412';
        ctx.fillRect(px - 1, cy, 7, 6);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(px, cy + 1, 5, 4);
        if (px % 10 === 4) {
          ctx.fillStyle = '#fde047';
          ctx.fillRect(px + 1, cy + 1, 3, 2);
        }
        if (px % 15 === 9) {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(px + 2, cy - 2, 2, 2);
        }
      }

      tex.refresh();
    }
  }

  // ===========================================================================
  // PANTALLA 1: MUNDO GRIS (4-LAYER PARALLAX + WALKING EMILIANO + WARM BREATH)
  // ===========================================================================

  private buildSlide1GreyWorld(): SlideRig {
    const container = this.add.container(0, 0).setDepth(DEPTH.INTERACTABLES);

    // Layer 1: Dithered Night Sky + Moon Halo + Twinkling Stars + Drifting Clouds
    const skyLayer = this.add.container(0, 0);
    const skyImg = this.add.image(250, 135, 'intro_slide1_sky');
    const moonGlow = this.add
      .image(432, 34, 'intro_white_halo_64')
      .setTint(0xcbd5e1)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(1.35)
      .setAlpha(0.32);
    skyLayer.add([skyImg, moonGlow]);

    const stars: Array<{ img: Phaser.GameObjects.Image; phase: number; speed: number }> = [];
    for (let i = 0; i < 32; i++) {
      const sx = 14 + ((i * 67 + 19) % 456);
      const sy = 12 + ((i * 29 + 7) % 106);
      if (Math.hypot(sx - 432, sy - 34) < 28) continue;
      const st = this.add
        .image(sx, sy, i % 6 === 0 ? 'pixel_spark' : 'pixel_dot')
        .setTint(0xe2e8f0)
        .setScale(i % 6 === 0 ? 0.65 : 0.8);
      skyLayer.add(st);
      stars.push({ img: st, phase: i * 1.3, speed: 2.1 + (i % 4) * 0.6 });
    }

    const clouds: Array<{ img: Phaser.GameObjects.Image; speed: number }> = [];
    for (let c = 0; c < 3; c++) {
      const cl = this.add
        .image(70 + c * 170, 28 + (c % 2) * 20, `cloud_wispy_mono_${c % 2}`)
        .setAlpha(0.75);
      skyLayer.add(cl);
      clouds.push({ img: cl, speed: 3.4 + c * 1.1 });
    }

    // Layer 2: Dual Sierra Mountain Ranges + Graded Valley Mist
    const farSierraLayer = this.add.container(0, 0);
    const farSierra = this.add.image(-30, -44, 'sierra_far_mono').setOrigin(0, 0);
    const mistUpper = this.add.image(240, 122, 'intro_valley_mist_band').setAlpha(0.85);
    farSierraLayer.add([farSierra, mistUpper]);

    const nearSierraLayer = this.add.container(0, 0);
    const nearSierra = this.add.image(-60, -40, 'sierra_near_mono').setOrigin(0, 0);
    const mistLower = this.add.image(240, 146, 'intro_valley_mist_band').setAlpha(0.95);
    nearSierraLayer.add([nearSierra, mistLower]);

    // Layer 3: Grey Colonial Village Silhouette (Parroquia, Tile Roofs, Unlit Lamps, Trees)
    const puebloLayer = this.add.container(0, 0);
    const puebloSil = this.add.image(-10, -28, 'pueblo_silhouette_mono').setOrigin(0, 0);
    puebloLayer.add(puebloSil);

    // Subtle cold flickering windows in distant grey pueblo
    for (let wx = 44; wx < 440; wx += 58) {
      const win = this.add
        .image(wx, 158 + ((wx * 5) % 14), 'pixel_dot')
        .setTint(0x94a3b8)
        .setAlpha(0.28);
      puebloLayer.add(win);
      stars.push({ img: win, phase: wx * 0.2, speed: 1.8 });
    }

    // Flanking monochrome colonial facades & swaying trees framing the Parroquia horizon
    const leftHouse = this.add
      .image(-22, 184, ArchitectureFactory.getHouseKey('mono', 'casona_2story', 0))
      .setOrigin(0, 1)
      .setScale(0.76)
      .setTint(0x94a3b8);
    const rightHouse = this.add
      .image(392, 184, ArchitectureFactory.getHouseKey('mono', 'portales_arches', 1))
      .setOrigin(0, 1)
      .setScale(0.74)
      .setTint(0x94a3b8);
    const treeL = this.add
      .sprite(116, 184, 'tree_colonial_mono', 0)
      .setOrigin(0.5, 1)
      .setScale(0.82);
    treeL.play('tree_colonial_mono_sway');
    const treeR = this.add
      .sprite(366, 184, 'tree_colonial_mono', 1)
      .setOrigin(0.5, 1)
      .setScale(0.8);
    treeR.play('tree_colonial_mono_sway');

    const garland = this.add
      .sprite(56, 108, 'catenary_papel_mono', 0)
      .setOrigin(0.5, 0)
      .setScale(0.85)
      .setAlpha(0.75);
    garland.play('catenary_papel_mono_wave');

    const lamp1 = this.add.image(96, 184, 'lamp_wrought_unlit').setOrigin(0.5, 1).setScale(0.92);
    const lamp2 = this.add.image(344, 184, 'lamp_wrought_unlit').setOrigin(0.5, 1).setScale(0.9);
    puebloLayer.add([leftHouse, rightHouse, treeL, treeR, garland, lamp1, lamp2]);

    // Layer 4: Foreground Cobblestone Alley Mirador + Low Drifting Mist + Greyscale Emiliano
    const fgLayer = this.add.container(0, 0);
    const cobbleTex = LevelBuilder.ensureBlockTexture(this, 520, 92, 'ash_stone');
    const cobbleImg = this.add.image(-20, 182, cobbleTex).setOrigin(0, 0);

    // Wrought-iron mirador railing overlooking the grey pueblo on the right
    const rail = this.add.graphics();
    rail.fillStyle(0x161926, 1);
    rail.fillRect(236, 170, 248, 2);
    rail.fillStyle(0x475569, 0.55);
    rail.fillRect(236, 170, 248, 1);
    for (let rx = 242; rx < 480; rx += 8) {
      rail.fillStyle(0x161926, 1);
      rail.fillRect(rx, 171, 1, 12);
    }

    const fogBack = this.add
      .tileSprite(0, 158, 480, 32, 'low_mist_strip')
      .setOrigin(0, 0)
      .setAlpha(0.42);

    const emiliano = this.add
      .sprite(108, 184, 'emiliano_stage_0', 0)
      .setOrigin(0.5, 1)
      .setScale(1.18);
    emiliano.play('emiliano_0_run');

    const fogFront = this.add
      .tileSprite(0, 170, 480, 32, 'low_mist_strip')
      .setOrigin(0, 0)
      .setAlpha(0.32);

    fgLayer.add([cobbleImg, rail, fogBack, emiliano, fogFront]);

    // Floating ash & mist particles across the grey night
    const ashLayer = this.add.container(0, 0);
    const motes: FloatingMote[] = [];
    for (let i = 0; i < 28; i++) {
      const mx = Phaser.Math.Between(8, 472);
      const my = Phaser.Math.Between(18, 182);
      const m = this.add
        .image(mx, my, 'pixel_dot')
        .setTint(i % 2 === 0 ? 0xcbd5e1 : 0x94a3b8)
        .setScale(i % 3 === 0 ? 0.9 : 0.65)
        .setAlpha(0.42);
      ashLayer.add(m);
      motes.push({
        img: m,
        x: mx,
        y: my,
        vx: -7 - (i % 4) * 2.5,
        vy: 2.5 + (i % 3) * 1.4,
        phase: i * 0.9,
        baseAlpha: 0.28 + (i % 3) * 0.12,
        wrapMinX: -8,
        wrapMaxX: 488,
        wrapMinY: 12,
        wrapMaxY: 186
      });
    }

    const breathPuffs: TransientParticle[] = [];
    container.add([skyLayer, farSierraLayer, nearSierraLayer, puebloLayer, fgLayer, ashLayer]);

    let elapsed = 0;
    let stoppedWalking = false;
    let breathCooldown = 0.25;

    const spawnBreathPuff = () => {
      for (let b = 0; b < 2; b++) {
        const puff = this.add
          .image(emiliano.x + 7 + b * 2, emiliano.y - 25 - b, 'intro_breath_puff')
          .setAlpha(0)
          .setScale(0.65 + b * 0.15);
        fgLayer.add(puff);
        breathPuffs.push({
          img: puff,
          vx: 5.5 + b * 2.2,
          vy: -5.2 - b * 1.4,
          age: 0,
          life: 1.55,
          startScale: 0.65 + b * 0.12,
          endScale: 1.35 + b * 0.2,
          maxAlpha: 0.56 - b * 0.14
        });
      }
    };

    return {
      container,
      update: (time: number, dt: number) => {
        elapsed += dt;

        // Subtle multi-layer parallax drift as Emiliano walks & gazes over the valley
        const camDrift = Math.min(1, elapsed / 6.5);
        farSierraLayer.x = -camDrift * 6;
        nearSierraLayer.x = -camDrift * 11;
        puebloLayer.x = -camDrift * 17;

        moonGlow.setAlpha(0.28 + Math.sin(time * 0.0022) * 0.06);

        for (const st of stars) {
          st.img.setAlpha(0.22 + 0.65 * (0.5 + 0.5 * Math.sin(time * 0.001 * st.speed + st.phase)));
        }

        for (const cl of clouds) {
          cl.img.x += cl.speed * dt;
          if (cl.img.x > 540) cl.img.x = -80;
        }

        // Emiliano walks a few calm steps (x: 108 -> 192) then stops gazing at the grey pueblo
        if (!stoppedWalking) {
          emiliano.x += 44 * dt;
          if (emiliano.x >= 192) {
            emiliano.x = 192;
            stoppedWalking = true;
            emiliano.play('emiliano_0_idle');
          }
        } else {
          breathCooldown -= dt;
          if (breathCooldown <= 0) {
            breathCooldown = 2.05;
            spawnBreathPuff();
          }
        }

        fogBack.tilePositionX += 8.5 * dt;
        fogFront.tilePositionX += 13.5 * dt;

        for (const m of motes) {
          m.phase += dt * 2.1;
          m.x += (m.vx + Math.sin(m.phase) * 3) * dt;
          m.y += m.vy * dt;
          if (m.x < m.wrapMinX) m.x = m.wrapMaxX;
          if (m.y > m.wrapMaxY) m.y = m.wrapMinY;
          m.img.setPosition(m.x, m.y);
          m.img.setAlpha(m.baseAlpha + Math.sin(m.phase * 1.3) * 0.1);
        }

        for (let i = breathPuffs.length - 1; i >= 0; i--) {
          const p = breathPuffs[i];
          p.age += dt;
          const t = p.age / p.life;
          if (t >= 1) {
            p.img.destroy();
            breathPuffs.splice(i, 1);
            continue;
          }
          p.img.x += p.vx * dt;
          p.img.y += p.vy * dt;
          p.img.setScale(Phaser.Math.Linear(p.startScale, p.endScale, t));
          p.img.setAlpha(Math.sin(t * Math.PI) * p.maxAlpha);
        }
      },
      destroy: () => {
        container.destroy(true);
      }
    };
  }

  // ===========================================================================
  // PANTALLA 2: LA VELA Y EL NACIMIENTO DE CHISPA (OFRENDA + SPIRAL BIRTH)
  // ===========================================================================

  private buildSlide2CandleAndChispaBirth(): SlideRig {
    const container = this.add.container(0, 0).setDepth(DEPTH.INTERACTABLES);

    const roomBg = this.add.image(240, 135, 'intro_slide2_room');
    container.add(roomBg);

    // Subtle cool moonbeam dust motes near the nocturnal window
    const motes: FloatingMote[] = [];
    for (let i = 0; i < 14; i++) {
      const mx = 74 + ((i * 19) % 104);
      const my = 46 + ((i * 23) % 126);
      const d = this.add
        .image(mx, my, 'pixel_dot')
        .setTint(i % 3 === 0 ? 0xfde047 : 0xcbd5e1)
        .setScale(0.65)
        .setAlpha(0.26);
      container.add(d);
      motes.push({
        img: d,
        x: mx,
        y: my,
        vx: 1.6,
        vy: -3.2 - (i % 3),
        phase: i * 1.1,
        baseAlpha: 0.24,
        wrapMinX: 68,
        wrapMaxX: 196,
        wrapMinY: 38,
        wrapMaxY: 176
      });
    }

    // Lit Altar Candle + Dual Warm ADD Halos softly illuminating Emiliano's face & the table
    const outerCandleHalo = this.add
      .image(262, 114, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(2.15)
      .setAlpha(0.58);
    const innerCandleHalo = this.add
      .image(262, 117, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.95)
      .setAlpha(0.78);

    const candle = this.add.sprite(262, 121, 'candle_prop', 1).setScale(1.08);
    candle.play('candle_flame_loop');

    // Emiliano standing beside the home ofrenda, bathed in warm candle rim-light
    const emiliano = this.add
      .sprite(194, 185, 'emiliano_stage_0', 0)
      .setOrigin(0.5, 1)
      .setScale(1.24);
    emiliano.play('emiliano_0_idle');

    // Warm golden rim-light overlay on Emiliano's face & chest from the candle (`BLEND_MODE.ADD`)
    const emilianoWarmRim = this.add
      .sprite(195, 185, 'emiliano_stage_2', 0)
      .setOrigin(0.5, 1)
      .setScale(1.24)
      .setTint(0xfde047)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.26);
    emilianoWarmRim.play('emiliano_2_idle');

    const faceRimGlow = this.add
      .image(202, 152, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.72)
      .setAlpha(0.28);

    // Golden Heartbeat Light in Emiliano's chest -> Spiral -> Chispa Birth!
    const chestGlow = this.add
      .image(198, 158, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.45)
      .setAlpha(0);
    const chestSpark = this.add
      .image(198, 158, 'pixel_spark')
      .setTint(0xfef08a)
      .setScale(1.25)
      .setAlpha(0);

    // Newborn Chispa (appears at end of the luminous spiral!)
    const chispaHalo = this.add
      .image(280, 96, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.85)
      .setAlpha(0);
    const chispa = this.add
      .sprite(280, 96, 'chispa_stage_1', 0)
      .setScale(0.2)
      .setAlpha(0);
    chispa.play('chispa_1_flap');

    const sparkLayer = this.add.container(0, 0);
    const sparks: TransientParticle[] = [];

    container.add([
      outerCandleHalo,
      emiliano,
      emilianoWarmRim,
      faceRimGlow,
      candle,
      innerCandleHalo,
      chestGlow,
      chestSpark,
      chispaHalo,
      chispa,
      sparkLayer
    ]);

    let elapsed = 0;
    let chispaBorn = false;
    let spiralSparkTimer = 0;
    let ambientSparkTimer = 0;

    const emitSpark = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      tint: number,
      life = 0.75,
      scale = 0.95
    ) => {
      const sp = this.add
        .image(x, y, Math.random() < 0.65 ? 'pixel_spark' : 'pixel_dot')
        .setTint(tint)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(scale);
      sparkLayer.add(sp);
      sparks.push({
        img: sp,
        vx,
        vy,
        age: 0,
        life,
        startScale: scale,
        endScale: 0.2,
        maxAlpha: 0.95
      });
    };

    return {
      container,
      update: (time: number, dt: number) => {
        elapsed += dt;

        // Warm living candle flicker illuminating Emiliano's face
        const flicker = Math.sin(time * 0.008) * 0.05 + Math.cos(time * 0.019) * 0.03;
        outerCandleHalo.setScale(2.15 + flicker * 1.4);
        outerCandleHalo.setAlpha(0.56 + flicker);
        innerCandleHalo.setScale(0.95 + flicker);
        emilianoWarmRim.setAlpha(0.25 + flicker * 0.9);
        faceRimGlow.setAlpha(0.26 + flicker * 0.8);

        for (const m of motes) {
          m.phase += dt * 1.8;
          m.x += Math.sin(m.phase) * 2.5 * dt;
          m.y += m.vy * dt;
          if (m.y < m.wrapMinY) m.y = m.wrapMaxY;
          m.img.setPosition(m.x, m.y);
        }

        // Phase 1 (0.0s .. 1.05s): Golden heartbeat flickering inside Emiliano's chest
        if (elapsed < 1.05) {
          const pulse = Math.abs(Math.sin(elapsed * Math.PI * 3.2));
          chestSpark.setPosition(198, 158);
          chestGlow.setPosition(198, 158);
          chestSpark.setAlpha(0.25 + pulse * 0.75);
          chestSpark.setScale(0.8 + pulse * 0.9);
          chestGlow.setAlpha(0.18 + pulse * 0.55);
          chestGlow.setScale(0.35 + pulse * 0.45);
        }
        // Phase 2 (1.05s .. 2.30s): Detaches in a 2.5-turn luminous spiral of sparks!
        else if (elapsed < 2.3) {
          const p = Phaser.Math.Clamp((elapsed - 1.05) / 1.25, 0, 1);
          const easeP = 1 - Math.pow(1 - p, 2);
          const baseX = Phaser.Math.Linear(198, 280, easeP);
          const baseY = Phaser.Math.Linear(158, 96, easeP) - Math.sin(p * Math.PI) * 18;
          const angle = p * Math.PI * 5; // 2.5 full spiral turns
          const radius = Math.sin(p * Math.PI) * 20;

          const sx = baseX + Math.cos(angle) * radius;
          const sy = baseY + Math.sin(angle) * radius * 0.68;

          chestSpark.setPosition(sx, sy);
          chestSpark.setAlpha(1);
          chestSpark.setScale(1.35);
          chestGlow.setPosition(sx, sy);
          chestGlow.setAlpha(0.75);
          chestGlow.setScale(0.7);

          spiralSparkTimer -= dt;
          if (spiralSparkTimer <= 0) {
            spiralSparkTimer = 0.032;
            const cols = [0xfef9c3, 0xfde047, 0xfb923c];
            emitSpark(
              sx + Phaser.Math.Between(-2, 2),
              sy + Phaser.Math.Between(-2, 2),
              Phaser.Math.Between(-12, 12),
              Phaser.Math.Between(-16, 6),
              cols[Math.floor(p * 30) % cols.length],
              0.68,
              1.0
            );
          }
        }
        // Phase 3 (2.30s+): Radiant golden bloom & birth of Chispa fluttering beside Emiliano!
        else {
          if (!chispaBorn) {
            chispaBorn = true;
            chestSpark.setAlpha(0);
            chestGlow.setAlpha(0);
            SoundManager.playCandleLight();

            for (let k = 0; k < 18; k++) {
              const ang = (Math.PI * 2 * k) / 18;
              const spd = 22 + (k % 3) * 12;
              emitSpark(
                280,
                96,
                Math.cos(ang) * spd,
                Math.sin(ang) * spd,
                k % 2 === 0 ? 0xfef08a : 0xfde047,
                0.85,
                1.15
              );
            }
          }

          const postT = Math.min(1, (elapsed - 2.3) / 0.45);
          const popScale = 1.12 + Math.sin(postT * Math.PI) * 0.18;
          const hoverT = elapsed - 2.3;
          const cx = 278 + Math.sin(hoverT * 2.1) * 7;
          const cy = 98 + Math.sin(hoverT * 4.2) * 3.5;

          chispa.setPosition(cx, cy);
          chispa.setAlpha(postT);
          chispa.setScale(postT < 1 ? Phaser.Math.Linear(0.3, popScale, postT) : 1.12);

          chispaHalo.setPosition(cx, cy);
          chispaHalo.setAlpha(0.62 * postT + Math.sin(hoverT * 3.5) * 0.08);
          chispaHalo.setScale(0.88 + Math.sin(hoverT * 3.5) * 0.08);

          ambientSparkTimer -= dt;
          if (ambientSparkTimer <= 0) {
            ambientSparkTimer = 0.18;
            emitSpark(
              cx + Phaser.Math.Between(-6, 6),
              cy + Phaser.Math.Between(-4, 6),
              Phaser.Math.Between(-8, 8),
              Phaser.Math.Between(6, 16),
              Math.random() < 0.7 ? 0xfde047 : 0xfb923c,
              0.75,
              0.85
            );
          }
        }

        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.age += dt;
          const t = s.age / s.life;
          if (t >= 1) {
            s.img.destroy();
            sparks.splice(i, 1);
            continue;
          }
          s.img.x += s.vx * dt;
          s.img.y += s.vy * dt;
          s.img.setScale(Phaser.Math.Linear(s.startScale, s.endScale, t));
          s.img.setAlpha((1 - t) * s.maxAlpha);
        }
      },
      destroy: () => {
        container.destroy(true);
      }
    };
  }

  // ===========================================================================
  // PANTALLA 3: LOS 5 SENDEROS DEL MICTLÁN (PETAL PATH + ARCH + 5 SKY GLIMMERS)
  // ===========================================================================

  private buildSlide3FivePathsHorizon(): SlideRig {
    const container = this.add.container(0, 0).setDepth(DEPTH.INTERACTABLES);

    // 1. Sky + Twinkling Stars + 5 Faint Distant Mictlán Color Glimmers in the Horizon Sky!
    const skyLayer = this.add.container(0, 0);
    skyLayer.add(this.add.image(250, 135, 'intro_slide3_sky'));

    const stars: Array<{ img: Phaser.GameObjects.Image; phase: number }> = [];
    for (let i = 0; i < 34; i++) {
      const sx = 12 + ((i * 71 + 13) % 458);
      const sy = 10 + ((i * 31 + 5) % 98);
      const st = this.add
        .image(sx, sy, i % 5 === 0 ? 'pixel_spark' : 'pixel_dot')
        .setTint(i % 3 === 0 ? 0xfef08a : 0xc4b5fd)
        .setScale(i % 5 === 0 ? 0.65 : 0.75);
      skyLayer.add(st);
      stars.push({ img: st, phase: i * 1.2 });
    }

    // The 5 Distant Mictlán Glimmers: Dorado, Naranja, Verde-Milpa, Azul-Río & Fiesta Multicolor
    const glimmerLayer = this.add.container(0, 0);
    const glimmerSpecs: Array<{ x: number; y: number; colors: number[] }> = [
      { x: 76, y: 56, colors: [0xfde047] }, // 1. Dorado (La casa en silencio)
      { x: 148, y: 40, colors: [0xf97316] }, // 2. Naranja (El callejón del viento)
      { x: 222, y: 30, colors: [0x4ade80] }, // 3. Verde-milpa (La milpa)
      { x: 356, y: 42, colors: [0x38bdf8] }, // 4. Azul-río (El río de lágrimas)
      { x: 424, y: 58, colors: [0xec4899, 0xa855f7, 0xfde047] } // 5. Fiesta multicolor
    ];

    const glimmers: Array<{
      halos: Phaser.GameObjects.Image[];
      core: Phaser.GameObjects.Image;
      phase: number;
    }> = [];

    const beamGfx = this.add.graphics();
    glimmerLayer.add(beamGfx);

    glimmerSpecs.forEach((spec, idx) => {
      // Soft vertical celestial shimmer pillar rising from the distant horizon
      beamGfx.fillStyle(spec.colors[0], 0.11);
      beamGfx.fillRect(spec.x - 6, spec.y - 16, 12, 56);
      beamGfx.fillStyle(spec.colors[spec.colors.length - 1], 0.18);
      beamGfx.fillRect(spec.x - 2, spec.y - 10, 4, 44);

      const halos = spec.colors.map((col, ci) => {
        const h = this.add
          .image(spec.x + (ci - (spec.colors.length - 1) * 0.5) * 6, spec.y + (ci % 2) * 3, 'intro_white_halo_64')
          .setTint(col)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setScale(spec.colors.length > 1 ? 0.78 : 0.94)
          .setAlpha(0.34);
        glimmerLayer.add(h);
        return h;
      });

      const core = this.add
        .image(spec.x, spec.y, 'pixel_spark')
        .setTint(spec.colors[0])
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(1.15);
      glimmerLayer.add(core);

      glimmers.push({ halos, core, phase: idx * 1.15 });
    });

    // 2. Sierra Silhouettes & Misty Horizon Veil
    const sierraLayer = this.add.container(0, 0);
    const farSierra = this.add.image(-20, -32, 'sierra_far_dusk').setOrigin(0, 0);
    const nearSierra = this.add.image(-50, -26, 'sierra_near_dusk').setOrigin(0, 0);
    const horizonMist = this.add
      .image(240, 146, 'intro_valley_mist_band')
      .setTint(0xc4b5fd)
      .setAlpha(0.75);
    sierraLayer.add([farSierra, nearSierra, horizonMist]);

    // 3. Cobblestone Petal Path + Colonial Portal Arch into the Mist
    const worldLayer = this.add.container(0, 0);

    // Distant second arch silhouette veiled in mist beyond the main arch
    const farArch = this.add
      .image(378, 180, 'arch_street_dusk')
      .setOrigin(0.5, 1)
      .setScale(0.72)
      .setTint(0x6d5a99)
      .setAlpha(0.52);

    const treeLeft = this.add
      .sprite(66, 184, 'tree_colonial_dusk', 0)
      .setOrigin(0.5, 1)
      .setScale(0.88);
    treeLeft.play('tree_colonial_dusk_sway');

    const treeRight = this.add
      .sprite(422, 184, 'tree_colonial_dusk', 1)
      .setOrigin(0.5, 1)
      .setScale(0.85);
    treeRight.play('tree_colonial_dusk_sway');

    const senderoImg = this.add.image(0, 174, 'intro_slide3_sendero').setOrigin(0, 0);

    // Luminous golden glow along the cempasúchil petal carpet!
    for (const gx of [110, 195, 290, 375]) {
      const pathGlow = this.add
        .image(gx, 186, 'warm_glow_circle')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(1.25, 0.42)
        .setAlpha(0.36);
      worldLayer.add(pathGlow);
    }

    const lampL = this.add.image(98, 184, 'lamp_wrought_warm').setOrigin(0.5, 1).setScale(0.94);
    const lampLGlow = this.add
      .image(103, 122, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.68)
      .setAlpha(0.45);

    // Structurally anchored catenary papel picado from streetlamp post (x=97, y=118) to Stone Arch pier (x=252, y=112)
    const cordGfx = this.add.graphics();
    cordGfx.fillStyle(0xfef3c7, 0.9);
    for (let px = 0; px <= 155; px++) {
      const t = px / 155;
      const cy = Phaser.Math.Linear(118, 112, t) + 12 * 4 * t * (1 - t);
      cordGfx.fillRect(97 + px, Math.round(cy), 1, 1);
    }
    const swayingFlags: Array<{ img: Phaser.GameObjects.Image; baseAng: number; phase: number }> = [];
    for (let fi = 0; fi < 8; fi++) {
      const t = (fi + 0.5) / 8;
      const fx = 97 + t * 155;
      const fy = Phaser.Math.Linear(118, 112, t) + 12 * 4 * t * (1 - t);
      const dydx = (-6 + 48 * (1 - 2 * t)) / 155;
      const baseAng = Math.atan(dydx) * 0.85;
      const fl = this.add
        .image(Math.round(fx), Math.round(fy), `papel_flag_dusk_${fi % 4}`)
        .setOrigin(0.5, 0)
        .setRotation(baseAng);
      swayingFlags.push({ img: fl, baseAng, phase: fi * 0.7 });
    }

    // Swirling threshold mist inside the Colonial Archway
    const mistBack = this.add
      .tileSprite(180, 152, 300, 34, 'low_mist_strip')
      .setOrigin(0, 0)
      .setTint(0xddd6fe)
      .setAlpha(0.38);

    // Main Colonial Stone Arch framing the path into Mictlán (`x = 296, y = 185`)
    const portalGlow = this.add
      .image(296, 138, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(1.45)
      .setAlpha(0.42);
    const mainArch = this.add
      .image(296, 185, 'arch_street_dusk')
      .setOrigin(0.5, 1)
      .setScale(1.08);

    // Emiliano stepping forward toward the Colonial Arch + Chispa leading ahead!
    const emiliano = this.add
      .sprite(126, 185, 'emiliano_stage_1', 0)
      .setOrigin(0.5, 1)
      .setScale(1.18);
    emiliano.play('emiliano_1_run');

    const chispaHalo = this.add
      .image(188, 146, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.78)
      .setAlpha(0.65);
    const chispa = this.add
      .sprite(188, 146, 'chispa_stage_1', 0)
      .setScale(1.12);
    chispa.play('chispa_1_flap');

    const mistFront = this.add
      .tileSprite(0, 168, 480, 32, 'low_mist_strip')
      .setOrigin(0, 0)
      .setTint(0xe9d5ff)
      .setAlpha(0.24);

    worldLayer.add([
      farArch,
      treeLeft,
      treeRight,
      senderoImg,
      lampL,
      lampLGlow,
      cordGfx,
      ...swayingFlags.map((f) => f.img),
      mistBack,
      portalGlow,
      mainArch,
      emiliano,
      chispaHalo,
      chispa,
      mistFront
    ]);

    // Gently flying Cempasúchil petals & Chispa's warm spark trail
    const fxLayer = this.add.container(0, 0);
    const petals: FloatingMote[] = [];
    for (let i = 0; i < 26; i++) {
      const px = Phaser.Math.Between(16, 464);
      const py = Phaser.Math.Between(36, 186);
      const pet = this.add
        .image(px, py, 'cempasuchil_petal')
        .setScale(i % 3 === 0 ? 0.95 : 0.78)
        .setAlpha(0.88);
      fxLayer.add(pet);
      petals.push({
        img: pet,
        x: px,
        y: py,
        vx: 18 + (i % 4) * 4.5, // Breeze carrying petals forward through the arch!
        vy: 5 + (i % 3) * 2.2,
        phase: i * 0.85,
        baseAlpha: 0.86,
        wrapMinX: -12,
        wrapMaxX: 490,
        wrapMinY: 28,
        wrapMaxY: 192
      });
    }

    const trailSparks: TransientParticle[] = [];
    container.add([skyLayer, sierraLayer, glimmerLayer, worldLayer, fxLayer]);

    let elapsed = 0;
    let stepFinished = false;
    let trailTimer = 0;

    return {
      container,
      update: (time: number, dt: number) => {
        elapsed += dt;

        const drift = Math.min(1, elapsed / 6.0);
        sierraLayer.x = -drift * 8;
        glimmerLayer.x = -drift * 4;

        for (const sf of swayingFlags) {
          sf.img.setRotation(sf.baseAng + Math.sin(time * 0.0038 + sf.phase) * 0.08);
        }

        for (const st of stars) {
          st.img.setAlpha(0.24 + 0.66 * (0.5 + 0.5 * Math.sin(time * 0.0024 + st.phase)));
        }

        // Gentle out-of-phase breathing on the 5 distant sky glimmers of Mictlán
        for (const gl of glimmers) {
          const pulse = 0.5 + 0.5 * Math.sin(time * 0.0028 + gl.phase);
          gl.core.setScale(0.85 + pulse * 0.45);
          gl.core.setAlpha(0.55 + pulse * 0.42);
          gl.halos.forEach((h, hi) => {
            const subPulse = 0.5 + 0.5 * Math.sin(time * 0.0032 + gl.phase + hi * 1.4);
            h.setAlpha(0.22 + subPulse * 0.24);
            h.setScale((gl.halos.length > 1 ? 0.72 : 0.88) + subPulse * 0.16);
          });
        }

        // Emiliano steps toward the colonial arch (126 -> 166)
        if (!stepFinished) {
          emiliano.x += 36 * dt;
          if (emiliano.x >= 166) {
            emiliano.x = 166;
            stepFinished = true;
            emiliano.play('emiliano_1_idle');
          }
        }

        // Chispa flutters ahead toward the open archway threshold (x=232, clear of stone pier!)
        const leadProgress = Phaser.Math.Clamp(elapsed / 2.2, 0, 1);
        const leadEase = 1 - Math.pow(1 - leadProgress, 2);
        const cx = Phaser.Math.Linear(184, 232, leadEase) + Math.sin(elapsed * 2.4) * 7;
        const cy = Phaser.Math.Linear(146, 128, leadEase) + Math.sin(elapsed * 4.8) * 4;
        chispa.setPosition(cx, cy);
        chispaHalo.setPosition(cx, cy);
        chispaHalo.setAlpha(0.58 + Math.sin(elapsed * 4.0) * 0.1);

        // Warm spark trail behind Chispa
        trailTimer -= dt;
        if (trailTimer <= 0) {
          trailTimer = 0.075;
          const sp = this.add
            .image(
              cx - 5 + Phaser.Math.Between(-3, 3),
              cy + Phaser.Math.Between(-3, 3),
              Math.random() < 0.6 ? 'pixel_spark' : 'pixel_dot'
            )
            .setTint(Math.random() < 0.65 ? 0xfde047 : 0xfb923c)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setScale(0.9);
          fxLayer.add(sp);
          trailSparks.push({
            img: sp,
            vx: -14 + Phaser.Math.Between(-5, 3),
            vy: Phaser.Math.Between(-6, 8),
            age: 0,
            life: 0.72,
            startScale: 0.92,
            endScale: 0.2,
            maxAlpha: 0.9
          });
        }

        mistBack.tilePositionX -= 10 * dt;
        mistFront.tilePositionX -= 15 * dt;

        for (const p of petals) {
          p.phase += dt * 2.6;
          p.x += p.vx * dt;
          p.y += (p.vy + Math.sin(p.phase) * 6) * dt;
          if (p.x > p.wrapMaxX) {
            p.x = p.wrapMinX;
            p.y = Phaser.Math.Between(36, 174);
          }
          if (p.y > p.wrapMaxY) {
            p.y = p.wrapMinY;
          }
          p.img.setPosition(p.x, p.y);
          p.img.setRotation(Math.sin(p.phase) * 0.35);
        }

        for (let i = trailSparks.length - 1; i >= 0; i--) {
          const s = trailSparks[i];
          s.age += dt;
          const t = s.age / s.life;
          if (t >= 1) {
            s.img.destroy();
            trailSparks.splice(i, 1);
            continue;
          }
          s.img.x += s.vx * dt;
          s.img.y += s.vy * dt;
          s.img.setScale(Phaser.Math.Linear(s.startScale, s.endScale, t));
          s.img.setAlpha((1 - t) * s.maxAlpha);
        }
      },
      destroy: () => {
        container.destroy(true);
      }
    };
  }
}
