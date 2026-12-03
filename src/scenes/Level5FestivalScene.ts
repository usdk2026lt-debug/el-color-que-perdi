import Phaser from 'phaser';
import {
  ArchitectureFactory,
  DynamicBackdropController
} from '../art/ArchitectureFactory';
import { SoundManager } from '../audio/SoundManager';
import { Chispa } from '../entities/Chispa';
import { Emiliano } from '../entities/Emiliano';
import {
  CheckpointCandle,
  FragilePlatform,
  InspectableProp
} from '../entities/InspectableProp';
import { MemoryPhoto } from '../entities/MemoryPhoto';
import { ShadowEnemy } from '../entities/ShadowEnemy';
import { GameState } from '../state/GameState';
import { DEPTH } from '../systems/Depths';
import { LevelBuilder, WindUpdraft } from '../systems/LevelBuilder';
import { UIOverlay } from '../ui/UIOverlay';

interface StreetCandle {
  sprite: Phaser.GameObjects.Sprite;
  halo: Phaser.GameObjects.Image;
  x: number;
  y: number;
  awakened: boolean;
}

interface FloatingParticle {
  img: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  phase: number;
}

interface ConstellationPolaroid {
  card: Phaser.GameObjects.Image;
  halo: Phaser.GameObjects.Image;
  baseY: number;
  phase: number;
}

/**
 * Nivel 5 — "Festival de luz" (3200x270 px — Zócalo / Plaza Mayor y Paseo de Día de Muertos)
 * Distinctive Zócalo identity within the same colonial city:
 * - Illuminated Parroquia Church (twin belltowers, dome & glowing golden rose window)
 * - Central Zócalo Kiosco (wrought-iron dome, columns & warm string bulbs)
 * - Festive Cantera Portales wrapped in marigold garlands + Calaverita street stalls
 * - Ornate sawdust & cempasúchil tapetes + Ceremonial Illuminated Bridge Arches
 * - 100% physically anchored multicolor Papel Picado + Globos de Cantoya + distant fireworks
 * - Enhanced Finale Cinematic: Golden Altar Shockwave -> Chispa 4-Color Spiral & Shooting Star ->
 *   Floating Constellation of 5 High-Res Polaroids -> Official Credits!
 */
export class Level5FestivalScene extends Phaser.Scene {
  private emiliano!: Emiliano;
  private chispa!: Chispa;
  private photo!: MemoryPhoto;
  private backdrop!: DynamicBackdropController;

  private streetCandles: StreetCandle[] = [];
  private petals: FloatingParticle[] = [];
  private constellationCards: ConstellationPolaroid[] = [];
  private fragilePlatforms: FragilePlatform[] = [];
  private windUpdrafts: WindUpdraft[] = [];
  private shadows: ShadowEnemy[] = [];
  private props: InspectableProp[] = [];
  private checkpoint!: CheckpointCandle;
  private altarGlow!: Phaser.GameObjects.Image;

  private lastSafePos = { x: 64, y: 210 };
  private pitRecovering = false;
  private gauntletActive = false;
  private shadowsDissolved = false;
  private photoReadyForAltar = false;
  private finaleStarted = false;
  private transitioning = false;

  private readonly worldW = 3200;
  private readonly worldH = 270;
  private readonly altarX = 3048;
  private readonly altarY = 192;
  private pulse = 0;

  constructor() {
    super('Level5FestivalScene');
  }

  public create(): void {
    const keepCp = GameState.mode === 'sereno' && GameState.checkpoint?.level === 5;
    GameState.prepareForLevel(5, keepCp);
    GameState.setHeartsVisible(false);
    UIOverlay.setHudVisible(true);

    this.streetCandles = [];
    this.petals = [];
    this.constellationCards = [];
    this.fragilePlatforms = [];
    this.windUpdrafts = [];
    this.shadows = [];
    this.props = [];
    this.pitRecovering = false;
    this.gauntletActive = false;
    this.shadowsDissolved = false;
    this.photoReadyForAltar = false;
    this.finaleStarted = false;
    this.transitioning = false;

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.tweens.killAll();
      this.time.removeAllEvents();
    });

    this.physics.world.setBounds(0, -120, this.worldW, 390, true, true, true, false);
    this.cameras.main.setBounds(0, -120, this.worldW, 390);
    LevelBuilder.setupF1Debug(this);

    this.cameras.main.setBackgroundColor('#110826');
    this.cameras.main.fadeIn(500, 0, 0, 0);

    SoundManager.setTension(0.25);
    SoundManager.playMusic('level5');

    // 5-Layer Fiesta Backdrop with rising Globos de Cantoya & distant horizon fireworks!
    this.backdrop = ArchitectureFactory.createDynamicBackdrop(this, 'fiesta', this.worldW);
    this.buildZocaloAndPaseoDeLuz();

    const platforms = this.physics.add.staticGroup();

    // Zone 1: Paseo del Zócalo & Avenida de las Velas (0..1180)
    LevelBuilder.addSolidPlatform(this, platforms, 0, 238, 1180, 32, 'fiesta_stone');
    LevelBuilder.addSolidPlatform(this, platforms, 536, 214, 72, 24, 'fiesta_stone');

    // Illuminated Festive Wrought-Iron Streetlamps + Orbiting Moths
    for (const lx of [204, 464, 740, 996, 2354, 2706, 2860, 2945, 3145]) {
      const { lampX, lampTopY } = LevelBuilder.addGlowingStreetlamp(this, lx, 238, true);
      this.backdrop.registerLampMoths(lampX, lampTopY, 3);
    }

    // Zone 2: Festive Portals & Illuminated Rooftop Finale (1160..2340) — collisions 100% preserved!
    LevelBuilder.addOneWayPlatform(this, platforms, 1160, 198, 96, 12, 'fiesta_roof');
    this.fragilePlatforms.push(new FragilePlatform(this, 1286, 178));
    this.windUpdrafts.push(new WindUpdraft(this, 1356, 104, 48, 156));
    LevelBuilder.addOneWayPlatform(this, platforms, 1424, 142, 116, 12, 'fiesta_roof');

    this.fragilePlatforms.push(new FragilePlatform(this, 1568, 154));
    this.windUpdrafts.push(new WindUpdraft(this, 1640, 96, 48, 164));
    LevelBuilder.addOneWayPlatform(this, platforms, 1712, 134, 128, 12, 'fiesta_roof');

    this.fragilePlatforms.push(new FragilePlatform(this, 1868, 162));
    LevelBuilder.addOneWayPlatform(this, platforms, 1944, 186, 120, 12, 'fiesta_roof');
    this.fragilePlatforms.push(new FragilePlatform(this, 2092, 196));
    LevelBuilder.addOneWayPlatform(this, platforms, 2168, 196, 140, 12, 'fiesta_roof');

    // Zone 3: Ceremonial Bridge (2340..2720) & Zone 4: Sanctuary Ofrenda Plaza (2720..3200)
    LevelBuilder.addSolidPlatform(this, platforms, 2340, 238, 380, 32, 'marigold_bridge');
    LevelBuilder.addSolidPlatform(this, platforms, 2720, 238, 480, 32, 'fiesta_stone');

    // 11 Street Candles along the Zócalo Avenue
    for (let cx = 120; cx <= 1020; cx += 90) {
      const halo = this.add
        .image(cx, 222, 'warm_glow_circle')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.LIGHT_GLOW)
        .setScale(0.45)
        .setAlpha(0.45);
      const sprite = this.add
        .sprite(cx, 226, 'candle_prop', 1)
        .setDepth(DEPTH.INTERACTABLES)
        .setScale(0.92);
      sprite.play('candle_flame_loop');
      this.streetCandles.push({ sprite, halo, x: cx, y: 226, awakened: false });
    }

    this.props.push(
      new InspectableProp(
        this,
        360,
        230,
        'prop_pan_muerto',
        'Puesto de pan de muerto y calaveritas',
        'El azúcar naranja en mis dedos y la risa de la abuelita en el Zócalo iluminado… nada de eso se perdió.'
      ),
      new InspectableProp(
        this,
        572,
        206,
        'prop_taza',
        'Kiosco del Zócalo vestido de fiesta',
        'Bajo este kiosco escuchábamos la música del pueblo mientras ella me contaba historias de estrellas.'
      ),
      new InspectableProp(
        this,
        850,
        230,
        'prop_canasta',
        'Tapete de aserrín y cempasúchil',
        'Su aroma guía a quienes amamos de regreso a casa. Hoy todo el paseo brilla entero.'
      )
    );

    this.checkpoint = new CheckpointCandle(
      this,
      1104,
      226,
      'Una última vez… corre sin miedo.'
    );

    this.shadows.push(
      new ShadowEnemy(this, 1208, 184, { type: 'patrol', minX: 1166, maxX: 1248, speed: 58 }),
      new ShadowEnemy(this, 1480, 128, {
        type: 'stalker',
        minX: 1432,
        maxX: 1532,
        patrolSpeed: 50,
        dashSpeed: 195
      }),
      new ShadowEnemy(this, 1625, 82, {
        type: 'watcher',
        minX: 1535,
        maxX: 1715,
        baseY: 78,
        diveDepth: 74,
        speed: 62
      }),
      new ShadowEnemy(this, 1775, 120, {
        type: 'stalker',
        minX: 1720,
        maxX: 1832,
        patrolSpeed: 52,
        dashSpeed: 200
      }),
      new ShadowEnemy(this, 1995, 108, {
        type: 'watcher',
        minX: 1900,
        maxX: 2085,
        baseY: 104,
        diveDepth: 68,
        speed: 58
      }),
      new ShadowEnemy(this, 2236, 182, {
        type: 'stalker',
        minX: 2176,
        maxX: 2298,
        patrolSpeed: 54,
        dashSpeed: 200
      })
    );

    // Monumental Grand Marigold Arch & 4-Tier Stepped Ofrenda!
    this.altarGlow = this.add
      .image(this.altarX, this.altarY - 12, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(2.8)
      .setAlpha(0.74)
      .setDepth(DEPTH.BG_PROPS + 2);

    this.add
      .image(this.altarX, 238, 'grand_ofrenda_arch')
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.INTERACTABLES);

    this.photo = new MemoryPhoto(this, 2876, 212, 5);

    const startX = keepCp && GameState.checkpoint ? GameState.checkpoint.x : 64;
    const startY = keepCp && GameState.checkpoint ? GameState.checkpoint.y : 210;
    if (keepCp) this.checkpoint.ignite(this, true);
    this.lastSafePos = { x: startX, y: startY };

    this.emiliano = new Emiliano(this, startX, startY, 'sidescroller');
    this.emiliano.refreshPaletteStage();
    this.chispa = new Chispa(this, startX - 18, startY - 14, this.emiliano, true);
    this.chispa.forceFullFestivalStage();

    this.physics.add.collider(this.emiliano, platforms, () => {
      this.emiliano.surfaceType = 'stone';
      const body = this.emiliano.body as Phaser.Physics.Arcade.Body;
      if (body.blocked.down) {
        this.lastSafePos = { x: Math.round(this.emiliano.x), y: Math.round(this.emiliano.y - 4) };
      }
    });

    for (const fp of this.fragilePlatforms) {
      this.physics.add.collider(this.emiliano, fp.sprite, () => {
        const body = this.emiliano.body as Phaser.Physics.Arcade.Body;
        if (body.blocked.down || body.touching.down) {
          this.emiliano.surfaceType = 'wood';
          fp.triggerStep();
        }
      });
    }

    this.cameras.main.startFollow(this.emiliano, true, 0.13, 0.13);

    for (let i = 0; i < 54; i++) {
      const isForeground = i % 4 === 0;
      const img = this.add
        .image(
          Phaser.Math.Between(0, this.worldW),
          Phaser.Math.Between(-60, 240),
          i % 3 === 0 ? 'pixel_dot' : 'cempasuchil_petal'
        )
        .setDepth(isForeground ? DEPTH.PARTICLES + 2 : DEPTH.PARALLAX_NEAR + 0.6)
        .setScrollFactor(isForeground ? 1.12 : 0.92)
        .setAlpha(isForeground ? 0.95 : 0.84);
      if (i % 3 === 0) img.setTint(0xfef08a);
      this.petals.push({
        img,
        vx: -12 - Math.random() * 14,
        vy: 8 + Math.random() * 10,
        phase: Math.random() * Math.PI * 2
      });
    }

    this.time.delayedCall(450, () => {
      GameState.showAbuelitaQuote('Nunca me fui del todo, Emiliano. Vive a todo color.');
    });
  }

  private buildZocaloAndPaseoDeLuz(): void {
    // Illuminated Parroquia Churches framed in open Zócalo sky (`scrollFactor 0.76`) so golden rose windows shine unobstructed!
    for (const px of [432, 1980]) {
      this.add
        .image(px, 238, 'parroquia_illuminated')
        .setOrigin(0.5, 1)
        .setScrollFactor(0.76, 1)
        .setDepth(DEPTH.PARALLAX_NEAR + 0.4);
      this.add
        .image(px, 150, 'warm_glow_circle')
        .setOrigin(0.5, 0.5)
        .setScrollFactor(0.76, 1)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(1.45)
        .setAlpha(0.48)
        .setDepth(DEPTH.PARALLAX_NEAR + 0.45);
    }

    // 0.72 Mid-scenic flowering Zócalo trees
    for (const tx of [180, 760, 1420, 2320, 2720]) {
      ArchitectureFactory.placeTree(this, tx, 238, 'fiesta', 0.72);
    }

    // Ornate Sawdust & Cempasúchil Street Tapetes along the Zócalo Paseo & Sanctuary!
    this.add
      .tileSprite(32, 230, 1100, 10, 'petal_carpet_ornate')
      .setOrigin(0, 0)
      .setDepth(DEPTH.PLATFORMS + 1);
    this.add
      .tileSprite(2732, 230, 440, 10, 'petal_carpet_ornate')
      .setOrigin(0, 0)
      .setDepth(DEPTH.PLATFORMS + 1);

    // Zone 1: Grand Zócalo Plaza Mayor — Portales with thick marigolds, Street Stalls & Central Kiosco!
    ArchitectureFactory.placeHouse(this, 24, 238, 'fiesta', 'portales_arches', 0); // walls: 28..184
    ArchitectureFactory.placeHouse(this, 248, 238, 'fiesta', 'portales_arches', 2); // walls: 252..408

    // Street Altar / Calaverita Stall #1
    this.add.image(358, 238, 'puesto_calaveritas').setOrigin(0.5, 1).setDepth(DEPTH.BG_PROPS + 1);

    // Central Zócalo Kiosco (centered at x = 572, eaves 498..646 at y = 148)!
    this.add.image(572, 238, 'zocalo_kiosco').setOrigin(0.5, 1).setDepth(DEPTH.BG_PROPS + 1);
    this.add
      .image(572, 162, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(1.65)
      .setAlpha(0.52)
      .setDepth(DEPTH.LIGHT_GLOW);
    ArchitectureFactory.placeBench(this, 456, 238, 'fiesta');
    ArchitectureFactory.placeBench(this, 688, 238, 'fiesta');

    // East Zócalo Portales + Calaverita Stall #2 + Festive Portal Arch
    ArchitectureFactory.placeHouse(this, 764, 238, 'fiesta', 'portales_arches', 1); // walls: 768..924
    this.add.image(852, 238, 'puesto_calaveritas').setOrigin(0.5, 1).setDepth(DEPTH.BG_PROPS + 1);
    ArchitectureFactory.placeTree(this, 968, 238, 'fiesta', 1);
    ArchitectureFactory.placeStoneArch(this, 1076, 238, 'fiesta'); // piers: 1034..1118

    // Zone 2: Festive Illuminated Townscape below the Rooftop Finale (`y = 268`, walls clearly spaced)
    ArchitectureFactory.placeHouse(this, 1184, 268, 'fiesta', 'portales_arches', 0); // 1188..1344
    ArchitectureFactory.placeHouse(this, 1428, 268, 'fiesta', 'casona_2story', 2); // 1432..1572
    ArchitectureFactory.placeHouse(this, 1680, 268, 'fiesta', 'portales_arches', 1); // 1684..1840
    ArchitectureFactory.placeHouse(this, 1940, 268, 'fiesta', 'casona_2story', 0); // 1944..2084
    ArchitectureFactory.placeHouse(this, 2164, 268, 'fiesta', 'portales_arches', 2); // 2168..2324

    // Zone 3: Ceremonial Illuminated Arch Bridge (2340..2720, pillars at 2354, 2472, 2588, 2706)!
    this.add
      .image(2340, 238, 'ceremonial_bridge_arches')
      .setOrigin(0, 1)
      .setDepth(DEPTH.BG_PROPS + 1);
    for (const bpx of [2354, 2472, 2588, 2706]) {
      this.add
        .image(bpx, 158, 'warm_glow_circle')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(0.68)
        .setAlpha(0.5)
        .setDepth(DEPTH.LIGHT_GLOW);
    }

    // Zone 4: Sanctuary Plaza before the Grand Ofrenda!
    this.add.image(2792, 238, 'puesto_calaveritas').setOrigin(0.5, 1).setDepth(DEPTH.BG_PROPS + 1);
    ArchitectureFactory.placeStoneArch(this, 2876, 238, 'fiesta'); // piers: 2834..2918
    ArchitectureFactory.placeTree(this, 2948, 238, 'fiesta', 1);
    ArchitectureFactory.placeTree(this, 3164, 238, 'fiesta', 1);

    // 100% Point-to-Point Structurally Anchored Multicolor Papel Picado across Zócalo & Bridge!
    const fiestaSpans: Array<[number, number, number, number, number]> = [
      [184, 124, 252, 124, 9], // Portales #1 right wall -> Portales #2 left wall
      [408, 126, 496, 146, 11], // Portales #2 right wall -> Zócalo Kiosco left eave!
      [648, 146, 768, 126, 13], // Zócalo Kiosco right eave -> Portales #3 left wall!
      [924, 126, 1038, 122, 12], // Portales #3 right wall -> Zócalo Stone Portal left pier
      [1344, 152, 1432, 136, 10], // Rooftop Paseo span 1
      [1572, 138, 1684, 152, 12], // Rooftop Paseo span 2
      [1840, 152, 1944, 138, 11], // Rooftop Paseo span 3
      [2084, 138, 2168, 152, 10], // Rooftop Paseo span 4
      [2354, 162, 2472, 162, 12], // Ceremonial Bridge Arch Pillar 1 -> Pillar 2
      [2472, 162, 2588, 162, 12], // Ceremonial Bridge Arch Pillar 2 -> Pillar 3
      [2588, 162, 2706, 162, 12], // Ceremonial Bridge Arch Pillar 3 -> Pillar 4
      [2706, 162, 2838, 124, 14], // Bridge Pillar 4 -> Sanctuary Stone Arch left pier
      [2914, 124, 2978, 134, 8] // Sanctuary Stone Arch right pier -> Grand Ofrenda Marigold Arch!
    ];
    for (const [x1, y1, x2, y2, sag] of fiestaSpans) {
      this.backdrop.addAnchoredPapelSpan(x1, y1, x2, y2, sag);
    }
  }

  /**
   * Unforgettable Multi-Beat Finale Cinematic:
   * 1) Golden Altar Shockwave flaring candles + ascending fireflies & marigold petals
   * 2) Chispa's 4-color spiral -> white-gold flash -> multicolored shooting star
   * 3) Floating Constellation of the 5 High-Resolution Polaroids -> Official Credits!
   */
  private startClosingCinematic(): void {
    this.finaleStarted = true;
    UIOverlay.hideWorldPrompt();
    this.emiliano.controlsLocked = true;
    GameState.setHeartsVisible(false);
    SoundManager.setTension(0);

    this.cameras.main.stopFollow();
    this.cameras.main.pan(2990, 42, 1900, 'Sine.easeInOut');

    const placed = this.add
      .sprite(this.emiliano.x, this.emiliano.y - 12, 'memory_photo', 0)
      .setDepth(DEPTH.PARTICLES);
    SoundManager.playPhotoCollect();

    this.tweens.add({
      targets: placed,
      x: this.altarX,
      y: 142,
      scaleX: 0.78,
      scaleY: 0.78,
      duration: 980,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        // Beat 1: Golden Expanding Light Shockwave from the Altar!
        SoundManager.playCandleLight();
        this.tweens.add({
          targets: this.altarGlow,
          scaleX: 4.1,
          scaleY: 4.1,
          alpha: 0.95,
          duration: 560,
          yoyo: true,
          hold: 300
        });

        const waveRing = this.add.graphics().setDepth(DEPTH.LIGHT_GLOW + 1);
        const ringState = { r: 10, a: 1 };
        this.tweens.add({
          targets: ringState,
          r: 290,
          a: 0,
          duration: 1150,
          ease: 'Cubic.easeOut',
          onUpdate: () => {
            waveRing.clear();
            waveRing.lineStyle(4, 0xfde047, ringState.a);
            waveRing.strokeCircle(this.altarX, 156, ringState.r);
            waveRing.lineStyle(2, 0xffffff, ringState.a * 0.85);
            waveRing.strokeCircle(this.altarX, 156, ringState.r * 0.78);
          },
          onComplete: () => waveRing.destroy()
        });

        // Ascending golden fireflies & swirling cempasúchil petals filling the Sanctuary!
        for (let i = 0; i < 36; i++) {
          this.time.delayedCall(i * 28, () => {
            const px = this.altarX + Phaser.Math.Between(-210, 140);
            const py = 236 - Phaser.Math.Between(0, 32);
            const p = this.add
              .image(px, py, i % 2 === 0 ? 'cempasuchil_petal' : 'pixel_spark')
              .setDepth(DEPTH.LIGHT_GLOW)
              .setScale(i % 2 === 0 ? 1.0 : 0.9);
            if (i % 2 === 1) p.setTint(0xfef08a);
            this.tweens.add({
              targets: p,
              x: px + Phaser.Math.Between(-36, 36),
              y: py - Phaser.Math.Between(110, 220),
              alpha: 0,
              duration: 1800 + (i % 4) * 320,
              ease: 'Sine.easeOut',
              onComplete: () => p.destroy()
            });
          });
        }

        // Beat 2: Chispa's 4-Color Spiral & Shooting Star Transformation!
        this.chispa.playShootingStarFinale(this.altarX, 152, () => {
          this.showFinalCollageAndCredits();
        });
      }
    });
  }

  private showFinalCollageAndCredits(): void {
    // Beat 3: Constellation of Memories — 5 High-Res Polaroids floating gently in a warm haloed arc!
    const arcPositions: Array<[number, number, number]> = [
      [66, 68, -0.09],
      [152, 54, -0.045],
      [240, 48, 0],
      [328, 54, 0.045],
      [414, 68, 0.09]
    ];

    arcPositions.forEach(([px, py, rot], idx) => {
      const id = idx + 1;
      const halo = this.add
        .image(px, py, 'warm_glow_circle')
        .setScrollFactor(0)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.FG_SILHOUETTE + 1)
        .setScale(1.15)
        .setAlpha(0);

      const card = this.add
        .image(px, py + 14, `portrait_color_${id}`)
        .setScrollFactor(0)
        .setDepth(DEPTH.FG_SILHOUETTE + 2)
        .setScale(0.54)
        .setRotation(rot)
        .setAlpha(0);

      this.tweens.add({
        targets: card,
        y: py,
        alpha: 1,
        duration: 680,
        delay: idx * 140,
        ease: 'Cubic.easeOut'
      });
      this.tweens.add({
        targets: halo,
        alpha: 0.55,
        duration: 680,
        delay: idx * 140
      });

      this.constellationCards.push({ card, halo, baseY: py, phase: idx * 1.1 });
    });

    const restartAll = () => {
      SoundManager.playUiConfirm();
      UIOverlay.clearScreenLayer();
      GameState.startNewGame();
      this.cameras.main.fadeOut(420, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.stop('HUDScene');
        this.scene.start('TitleScene');
      });
    };

    this.time.delayedCall(620, () => {
      UIOverlay.renderFinaleCredits(restartAll);
      this.input.keyboard?.once('keydown-SPACE', restartAll);
      this.input.keyboard?.once('keydown-ENTER', restartAll);
    });
  }

  public update(time: number, rawDelta: number): void {
    const delta = Math.min(rawDelta, 33);
    const dt = delta / 1000;
    this.pulse += dt * 4.5;

    this.backdrop.update(time, delta);

    for (const cc of this.constellationCards) {
      cc.phase += dt * 2.1;
      const ny = cc.baseY + Math.sin(cc.phase) * 2.5;
      cc.card.y = ny;
      cc.halo.y = ny;
    }

    for (const p of this.petals) {
      p.phase += dt * 2.4;
      p.img.x += (p.vx + Math.sin(p.phase) * 5) * dt;
      p.img.y += p.vy * dt;
      if (p.img.y > 266 || p.img.x < -8) {
        p.img.x = Phaser.Math.Between(40, this.worldW);
        p.img.y = -60;
      }
    }

    for (const c of this.streetCandles) {
      if (!c.awakened && Math.abs(this.emiliano.x - c.x) < 22) {
        c.awakened = true;
        SoundManager.playCandleLight();
        this.tweens.add({
          targets: c.sprite,
          scaleX: 1.18,
          scaleY: 1.4,
          y: 222,
          duration: 280,
          ease: 'Back.easeOut'
        });
        for (let i = 0; i < 8; i++) {
          const sp = this.add
            .image(c.x + Phaser.Math.Between(-5, 5), c.y - 8, 'pixel_spark')
            .setDepth(DEPTH.PARTICLES)
            .setTint(i % 2 === 0 ? 0xfde047 : 0xfef08a);
          this.tweens.add({
            targets: sp,
            x: sp.x + Phaser.Math.Between(-12, 12),
            y: sp.y - Phaser.Math.Between(14, 28),
            alpha: 0,
            duration: 540,
            onComplete: () => sp.destroy()
          });
        }
      }
      c.halo.setScale((c.awakened ? 0.95 : 0.45) + Math.sin(this.pulse + c.x * 0.1) * 0.06);
      c.halo.setAlpha(c.awakened ? 0.72 : 0.38);
    }

    if (this.finaleStarted || this.transitioning) return;

    if (this.emiliano.y > this.worldH + 24 && !this.pitRecovering) {
      this.pitRecovering = true;
      SoundManager.playShadowHit();
      const rem = GameState.loseLife();
      if (rem <= 0) {
        this.transitioning = true;
        UIOverlay.showBanner('Respira, Emiliano… el puente de cempasúchil ya está cerca.');
        this.time.delayedCall(1400, () => {
          UIOverlay.hideBanner();
          this.scene.restart();
        });
        return;
      }
      const body = this.emiliano.body as Phaser.Physics.Arcade.Body;
      body.setVelocity(0, 0);
      this.emiliano.setPosition(this.lastSafePos.x, this.lastSafePos.y);
      this.emiliano.grantInvulnerability(1400);
      this.time.delayedCall(120, () => {
        this.pitRecovering = false;
      });
      return;
    }

    if (!this.gauntletActive && this.emiliano.x > 1080) {
      this.gauntletActive = true;
      GameState.setHeartsVisible(true);
      SoundManager.setTension(0.75);
    }

    if (!this.shadowsDissolved && this.emiliano.x > 2360) {
      this.shadowsDissolved = true;
      GameState.setHeartsVisible(false);
      SoundManager.setTension(0.15);
      SoundManager.playCandleLight();
      for (const s of this.shadows) s.dissolveIntoPetals();
    }

    for (const wu of this.windUpdrafts) {
      wu.update(delta);
      if (wu.bounds.contains(this.emiliano.x, this.emiliano.y)) {
        this.emiliano.applyUpdraft(delta);
      }
    }

    if (this.emiliano.isPulseJustPressed()) {
      this.chispa.tryTriggerLightPulse(this.shadows);
    }

    this.emiliano.update(delta);
    this.chispa.update(delta);
    this.checkpoint.update(delta, this.emiliano);

    for (const fp of this.fragilePlatforms) fp.update(delta);

    let prompt: { x: number; y: number; label: string } | null = null;
    for (const p of this.props) {
      const pr = p.checkInteraction(this.emiliano);
      if (pr && !prompt) prompt = pr;
    }

    if (this.photoReadyForAltar && Math.abs(this.emiliano.x - this.altarX) < 72) {
      prompt = {
        x: this.altarX,
        y: 108,
        label: '[Espacio / E] Colocar 5ta Fotografía en la Ofrenda'
      };
      if (this.emiliano.isInteractJustPressed()) {
        this.startClosingCinematic();
        return;
      }
    }

    if (prompt) UIOverlay.showWorldPrompt(this, prompt.x, prompt.y, prompt.label);
    else UIOverlay.hideWorldPrompt();

    for (const s of this.shadows) {
      if (s.dissolved) continue;
      s.update(delta, this.emiliano);
      if (!s.isHarmless() && this.physics.overlap(this.emiliano, s)) {
        if (this.emiliano.takeHitAndKnockback(s.x, s.y)) {
          const rem = GameState.loseLife();
          if (rem <= 0) {
            this.transitioning = true;
            UIOverlay.showBanner('Respira, Emiliano… el puente de cempasúchil ya está cerca.');
            this.time.delayedCall(1400, () => {
              UIOverlay.hideBanner();
              this.scene.restart();
            });
            return;
          }
        }
      }
    }

    if (!this.photo.collected) {
      this.photo.update(delta);
      if (this.physics.overlap(this.emiliano, this.photo)) {
        this.photo.collect(this.emiliano, this.chispa, () => {
          this.photoReadyForAltar = true;
          this.chispa.forceFullFestivalStage();
        });
      }
    }
  }
}
