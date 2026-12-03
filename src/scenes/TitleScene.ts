import Phaser from 'phaser';
import { ArchitectureFactory, DynamicBackdropController } from '../art/ArchitectureFactory';
import { SoundManager } from '../audio/SoundManager';
import { GameState } from '../state/GameState';
import { DEPTH } from '../systems/Depths';
import { LevelBuilder } from '../systems/LevelBuilder';
import { MICTLAN_LEVELS, UIOverlay } from '../ui/UIOverlay';

interface FallingPetal {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  wobble: number;
}

/**
 * TitleScene — Real-time Cinematic Nocturnal Diorama ("El Color Que Perdí"):
 * - Starry moonlit sky + drifting clouds + Sierra cordilleras + rising Globos de Cantoya
 * - Illuminated Parroquia church, warm colonial houses, anchored catenary Papel Picado & moths
 * - Foreground mirador overlook with Emiliano beside a lit candle while Chispa flutters in a
 *   figure-8 orbit shedding shifting golden/amber/violet/cyan sparks & diagonal marigold petals!
 */
export class TitleScene extends Phaser.Scene {
  private backdrop!: DynamicBackdropController;
  private petals: FallingPetal[] = [];
  private selectedIndex = 0;
  private levelIndex = 0;
  private transitioning = false;

  private candleHalo!: Phaser.GameObjects.Image;
  private chispaSprite!: Phaser.GameObjects.Sprite;
  private chispaGlow!: Phaser.GameObjects.Image;

  private camTime = 0;
  private sparkTimer = 0;

  constructor() {
    super('TitleScene');
  }

  public create(): void {
    this.scene.stop('HUDScene');
    this.petals = [];
    this.selectedIndex = 0;
    this.levelIndex = 0;
    this.transitioning = false;
    this.camTime = 0;
    this.sparkTimer = 0;

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.tweens.killAll();
      this.time.removeAllEvents();
    });

    const worldW = 640;
    const cam = this.cameras.main;
    cam.setBounds(0, 0, worldW, 270);
    cam.setBackgroundColor('#090716');
    cam.fadeIn(500, 0, 0, 0);

    SoundManager.setTension(0);
    SoundManager.playMusic('title');

    this.input.once('pointerdown', () => {
      SoundManager.unlock();
      SoundManager.playMusic('title');
    });
    this.input.keyboard?.once('keydown', () => {
      SoundManager.unlock();
      SoundManager.playMusic('title');
    });

    // 1. Live 5-Layer Panorama (moon, stars, drifting clouds, Sierra, distant windows & Globos de Cantoya!)
    this.backdrop = ArchitectureFactory.createDynamicBackdrop(this, 'fiesta', worldW);
    this.buildColonialPanorama(worldW);
    this.buildForegroundEmilianoAndChispa();

    // Diagonal drifting Cempasúchil petals across the panorama
    for (let i = 0; i < 32; i++) {
      const sprite = this.add
        .image(Phaser.Math.Between(0, worldW), Phaser.Math.Between(0, 270), 'cempasuchil_petal')
        .setDepth(DEPTH.PARTICLES + 1)
        .setScrollFactor(1.06, 1)
        .setAlpha(0.9);
      this.petals.push({
        sprite,
        vx: -20 - Math.random() * 14,
        vy: 15 + Math.random() * 13,
        wobble: Math.random() * Math.PI * 2
      });
    }

    // 2. Crisp Modern Offline HTML/CSS Title Interface (`Comenzar Viaje`, `Seleccionar Nivel`, `Controles`, `Créditos`)
    const uiCtrl = UIOverlay.renderTitleScreen({
      onStart: () => this.startNewJourney(),
      onSelectLevel: (num, key) => this.launchSelectedLevel(num, key)
    });

    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (this.transitioning) return;

      if (ev.code === 'KeyM') {
        GameState.toggleMute();
        return;
      }

      const mode = uiCtrl.getMode();
      if (mode === 'controls' || mode === 'credits') {
        if (['Escape', 'Space', 'Enter', 'KeyZ', 'KeyE'].includes(ev.code)) {
          SoundManager.playUiMove();
          uiCtrl.closeSubmodals();
        }
        return;
      }

      if (mode === 'levels') {
        if (ev.code === 'Escape') {
          SoundManager.playUiMove();
          uiCtrl.closeSubmodals();
        } else if (ev.code === 'ArrowUp' || ev.code === 'KeyW') {
          this.levelIndex = (this.levelIndex + MICTLAN_LEVELS.length - 1) % MICTLAN_LEVELS.length;
          SoundManager.playUiMove();
          uiCtrl.setLevelCursor(this.levelIndex);
        } else if (ev.code === 'ArrowDown' || ev.code === 'KeyS') {
          this.levelIndex = (this.levelIndex + 1) % MICTLAN_LEVELS.length;
          SoundManager.playUiMove();
          uiCtrl.setLevelCursor(this.levelIndex);
        } else if (['Space', 'Enter', 'KeyZ', 'KeyE'].includes(ev.code)) {
          const chosen = MICTLAN_LEVELS[this.levelIndex];
          this.launchSelectedLevel(chosen.num, chosen.key);
        } else if (ev.key >= '1' && ev.key <= '5') {
          const chosen = MICTLAN_LEVELS[parseInt(ev.key, 10) - 1];
          this.launchSelectedLevel(chosen.num, chosen.key);
        }
        return;
      }

      if (ev.code === 'ArrowUp' || ev.code === 'KeyW') {
        this.selectedIndex = (this.selectedIndex + 3) % 4;
        SoundManager.playUiMove();
        uiCtrl.setSelected(this.selectedIndex);
      } else if (ev.code === 'ArrowDown' || ev.code === 'KeyS') {
        this.selectedIndex = (this.selectedIndex + 1) % 4;
        SoundManager.playUiMove();
        uiCtrl.setSelected(this.selectedIndex);
      } else if (['Space', 'Enter', 'KeyZ', 'KeyE'].includes(ev.code)) {
        if (this.selectedIndex === 0) this.startNewJourney();
        else if (this.selectedIndex === 1) uiCtrl.openLevels();
        else if (this.selectedIndex === 2) uiCtrl.openControls();
        else uiCtrl.openCredits();
      }
    });
  }

  private buildColonialPanorama(worldW: number): void {
    // Midground Illuminated Parroquia Church (`scrollFactor 0.72`) + swaying trees
    this.add
      .image(284, 240, 'parroquia_illuminated')
      .setOrigin(0.5, 1)
      .setScrollFactor(0.72, 1)
      .setDepth(DEPTH.PARALLAX_NEAR + 0.35);
    this.add
      .image(284, 152, 'warm_glow_circle')
      .setScrollFactor(0.72, 1)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(1.45)
      .setAlpha(0.46)
      .setDepth(DEPTH.PARALLAX_NEAR + 0.4);

    ArchitectureFactory.placeTree(this, 134, 240, 'fiesta', 0.72);
    ArchitectureFactory.placeTree(this, 436, 240, 'fiesta', 0.72);

    // Cobblestone street + ornate petal tapete
    const streetTex = LevelBuilder.ensureBlockTexture(this, worldW, 32, 'alley_stone');
    this.add.image(0, 238, streetTex).setOrigin(0, 0).setDepth(DEPTH.PLATFORMS);
    this.add
      .tileSprite(24, 230, worldW - 48, 10, 'petal_carpet_ornate')
      .setOrigin(0, 0)
      .setDepth(DEPTH.PLATFORMS + 0.5);

    // Detailed Colonial Houses with warmly lit windows (`dusk` & `fiesta`)
    ArchitectureFactory.placeHouse(this, 22, 238, 'dusk', 'casona_2story', 1); // walls: 26..166
    ArchitectureFactory.placeHouse(this, 236, 238, 'dusk', 'portales_arches', 0); // walls: 240..396
    ArchitectureFactory.placeHouse(this, 464, 238, 'fiesta', 'stepped_perspective', 1); // walls: 468..616

    // Point-to-point Structurally Anchored Catenary Papel Picado!
    this.backdrop.addAnchoredPapelSpan(166, 114, 240, 122, 9);
    this.backdrop.addAnchoredPapelSpan(396, 122, 468, 114, 9);

    // Wrought-iron streetlamps with warm ADD halos & orbiting 1-2px moths!
    for (const lx of [204, 432]) {
      const { lampX, lampTopY } = LevelBuilder.addGlowingStreetlamp(this, lx, 238, true);
      this.backdrop.registerLampMoths(lampX, lampTopY, 3);
    }
  }

  private buildForegroundEmilianoAndChispa(): void {
    // Foreground Stone Mirador Terrace on the lower-left (`scrollFactor 1.08`)
    const terraceTex = LevelBuilder.ensureBlockTexture(this, 136, 48, 'alley_stone');
    this.add
      .image(72, 226, terraceTex)
      .setOrigin(0, 0)
      .setScrollFactor(1.08, 1)
      .setDepth(DEPTH.PLAYER - 2);

    // Wrought-iron mirador railing
    const rail = this.add.graphics().setScrollFactor(1.08, 1).setDepth(DEPTH.PLAYER - 1.5);
    rail.fillStyle(0x110b21, 1);
    rail.fillRect(76, 214, 128, 2);
    for (let rx = 80; rx <= 200; rx += 6) {
      rail.fillRect(rx, 215, 1, 11);
    }
    rail.fillStyle(0xfbbf24, 0.55);
    rail.fillRect(76, 214, 128, 1);

    // Emiliano standing on the mirador gazing toward the illuminated pueblo!
    const emiliano = this.add
      .sprite(136, 227, 'emiliano_stage_4', 0)
      .setOrigin(0.5, 1)
      .setScale(1.12)
      .setScrollFactor(1.08, 1)
      .setDepth(DEPTH.PLAYER);
    emiliano.play('emiliano_4_idle');

    // Flickering Lit Candle beside Emiliano
    this.candleHalo = this.add
      .image(168, 214, 'warm_glow_circle')
      .setScrollFactor(1.08, 1)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.95)
      .setAlpha(0.72)
      .setDepth(DEPTH.LIGHT_GLOW);

    const candle = this.add
      .sprite(168, 217, 'candle_prop', 1)
      .setScrollFactor(1.08, 1)
      .setDepth(DEPTH.PLAYER + 0.5);
    candle.play('candle_flame_loop');

    // Chispa fluttering around Emiliano & shedding color-shifting golden sparks!
    this.chispaGlow = this.add
      .image(154, 198, 'warm_glow_circle')
      .setScrollFactor(1.08, 1)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.65)
      .setAlpha(0.65)
      .setDepth(DEPTH.CHISPA);

    this.chispaSprite = this.add
      .sprite(154, 198, 'chispa_stage_5', 0)
      .setScrollFactor(1.08, 1)
      .setScale(1.08)
      .setDepth(DEPTH.CHISPA + 0.5);
    this.chispaSprite.play('chispa_5_flap');
  }

  private startNewJourney(): void {
    if (this.transitioning) return;
    this.transitioning = true;
    SoundManager.playCandleLight();
    SoundManager.playUiConfirm();
    UIOverlay.clearScreenLayer();
    GameState.startNewGame();
    // Warm golden-amber fade into IntroScene!
    this.cameras.main.fadeOut(480, 245, 158, 11);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start('IntroScene');
    });
  }

  private launchSelectedLevel(levelNum: number, sceneKey: string): void {
    if (this.transitioning) return;
    this.transitioning = true;
    SoundManager.playUiConfirm();
    UIOverlay.clearScreenLayer();
    GameState.prepareForLevel(levelNum);
    this.cameras.main.fadeOut(340, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(sceneKey);
      this.scene.launch('HUDScene');
    });
  }

  public update(time: number, rawDelta: number): void {
    const delta = Math.min(rawDelta, 33);
    const dt = delta / 1000;
    this.camTime += dt;

    this.backdrop.update(time, delta);

    // Gentle living camera breathing pan across the nocturnal colonial diorama
    const cam = this.cameras.main;
    cam.scrollX = 78 + Math.sin(this.camTime * 0.32) * 34;

    // Candle halo pulse
    this.candleHalo.setScale(0.92 + Math.sin(this.camTime * 4.2) * 0.08);
    this.candleHalo.setAlpha(0.68 + Math.cos(this.camTime * 3.5) * 0.08);

    // Chispa figure-8 orbit around Emiliano & the candle!
    const prevCx = this.chispaSprite.x;
    const cx = 152 + Math.sin(this.camTime * 1.45) * 24;
    const cy = 194 + Math.sin(this.camTime * 2.9) * 8;
    this.chispaSprite.setPosition(cx, cy);
    this.chispaSprite.setFlipX(cx < prevCx);
    this.chispaGlow.setPosition(cx, cy);

    // Smoothly shifting spark colors (gold -> amber -> magenta -> cyan)
    const sparkPalette = [0xfef08a, 0xfde047, 0xf97316, 0xf472b6, 0x38bdf8];
    const activeCol = sparkPalette[Math.floor(this.camTime * 1.6) % sparkPalette.length];
    this.chispaGlow.setTint(activeCol);

    this.sparkTimer -= delta;
    if (this.sparkTimer <= 0) {
      this.sparkTimer = 110;
      const sp = this.add
        .image(
          cx + Phaser.Math.Between(-4, 4),
          cy + Phaser.Math.Between(-3, 4),
          Math.random() < 0.4 ? 'pixel_spark' : 'pixel_dot'
        )
        .setScrollFactor(1.08, 1)
        .setDepth(DEPTH.CHISPA)
        .setTint(activeCol)
        .setScale(0.85)
        .setAlpha(0.9);
      this.tweens.add({
        targets: sp,
        y: sp.y + Phaser.Math.Between(6, 13),
        alpha: 0,
        duration: 520,
        onComplete: () => sp.destroy()
      });
    }

    for (const p of this.petals) {
      p.wobble += dt * 3;
      p.sprite.x += (p.vx + Math.sin(p.wobble) * 6) * dt;
      p.sprite.y += p.vy * dt;
      if (p.sprite.y > 278 || p.sprite.x < -12) {
        p.sprite.x = Phaser.Math.Between(120, 640);
        p.sprite.y = -8;
      }
    }
  }
}
