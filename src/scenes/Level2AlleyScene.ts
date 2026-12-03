import Phaser from 'phaser';
import {
  ArchitectureFactory,
  ColonialArchetype,
  DynamicBackdropController
} from '../art/ArchitectureFactory';
import { SoundManager } from '../audio/SoundManager';
import { Chispa } from '../entities/Chispa';
import { Emiliano } from '../entities/Emiliano';
import {
  BoostPetal,
  CheckpointCandle,
  FragilePlatform,
  InspectableProp
} from '../entities/InspectableProp';
import { MemoryPhoto } from '../entities/MemoryPhoto';
import { ShadowEnemy } from '../entities/ShadowEnemy';
import { GameState } from '../state/GameState';
import { DEPTH } from '../systems/Depths';
import { EasterEggController } from '../systems/EasterEggSystem';
import {
  LevelBuilder,
  LooseTileHazard,
  MovingPlatformController
} from '../systems/LevelBuilder';
import { UIOverlay } from '../ui/UIOverlay';

interface FloatingEmber {
  img: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  phase: number;
}

/**
 * Nivel 2 — "Callejones de furia" (Extended to 3800x270 px)
 * Nocturnal colonial alleys in indigo, plum, terracotta & ochre with 5 depth layers,
 * narrow stone archways, 2-story casonas with wrought-iron balconies, illuminated
 * checkpoint arch with flowerpots, elevated plaza featuring all 3 Shadow archetypes,
 * and final rooftop climb to the 2nd Photograph.
 */
export class Level2AlleyScene extends Phaser.Scene {
  private emiliano!: Emiliano;
  private chispa!: Chispa;
  private photo!: MemoryPhoto;
  private backdrop!: DynamicBackdropController;
  private easterEggs!: EasterEggController;

  private shadows: ShadowEnemy[] = [];
  private fragilePlatforms: FragilePlatform[] = [];
  private movingPlatforms: MovingPlatformController[] = [];
  private looseTiles: LooseTileHazard[] = [];
  private boostPetals: BoostPetal[] = [];
  private props: InspectableProp[] = [];
  private checkpoint!: CheckpointCandle;
  private fireflies: Array<{ img: Phaser.GameObjects.Image; phase: number; baseY: number }> = [];
  private embers: FloatingEmber[] = [];

  private lastSafePos = { x: 64, y: 210 };
  private pitRecovering = false;
  private plazaQuoteShown = false;
  private climaxQuoteShown = false;
  private transitioning = false;

  private readonly worldW = 3800;
  private readonly worldH = 270;

  constructor() {
    super('Level2AlleyScene');
  }

  public create(): void {
    const keepCp = GameState.mode === 'sereno' && GameState.checkpoint?.level === 2;
    GameState.prepareForLevel(2, keepCp);
    GameState.setHeartsVisible(true);
    UIOverlay.setHudVisible(true);

    this.shadows = [];
    this.fragilePlatforms = [];
    this.movingPlatforms = [];
    this.looseTiles = [];
    this.boostPetals = [];
    this.props = [];
    this.fireflies = [];
    this.embers = [];
    this.pitRecovering = false;
    this.plazaQuoteShown = false;
    this.climaxQuoteShown = false;
    this.transitioning = false;

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.tweens.killAll();
      this.time.removeAllEvents();
    });

    LevelBuilder.configureWorldBounds(this, this.worldW, this.worldH, true);
    LevelBuilder.setupF1Debug(this);

    this.cameras.main.setBackgroundColor('#090617');
    this.cameras.main.fadeIn(450, 0, 0, 0);

    SoundManager.setTension(0.55);
    SoundManager.playMusic('level2');

    // 5-Layer Dynamic Dusk Backdrop + Low Mist + Living-Boy Easter Eggs
    this.backdrop = ArchitectureFactory.createDynamicBackdrop(this, 'dusk', this.worldW);
    this.easterEggs = new EasterEggController(this);
    this.buildNocturnalColonialAlleys();

    const platforms = this.physics.add.staticGroup();

    // Main cobblestone street segments & final Mirador Azotea (exact origin 0,0)
    LevelBuilder.addSolidPlatform(this, platforms, 0, 238, 920, 32, 'alley_stone');
    LevelBuilder.addSolidPlatform(this, platforms, 1120, 238, 800, 32, 'alley_stone');
    LevelBuilder.addSolidPlatform(this, platforms, 2220, 238, 480, 32, 'alley_stone');
    LevelBuilder.addSolidPlatform(this, platforms, 2776, 238, 304, 32, 'alley_stone');
    LevelBuilder.addSolidPlatform(this, platforms, 3150, 238, 360, 32, 'alley_stone');
    LevelBuilder.addSolidPlatform(this, platforms, 3580, 108, 200, 162, 'alley_stone');

    // Illuminated wrought-iron streetlamps with ADD halos & orbiting 1-2px moths!
    for (const lx of [190, 560, 885, 1185, 1660, 2260, 2665, 3040, 3200, 3620]) {
      const gy = lx === 3620 ? 108 : 238;
      const { lampX, lampTopY } = LevelBuilder.addGlowingStreetlamp(this, lx, gy, true);
      this.backdrop.registerLampMoths(lampX, lampTopY, 2 + (lx % 2));
    }

    // Zone 1: Narrow Stone-Arch Alley balconies & fragile plank
    LevelBuilder.addOneWayPlatform(this, platforms, 260, 196, 64, 10, 'alley_balcony');
    LevelBuilder.addOneWayPlatform(this, platforms, 360, 160, 64, 10, 'alley_balcony');
    this.fragilePlatforms.push(new FragilePlatform(this, 465, 134));
    LevelBuilder.addOneWayPlatform(this, platforms, 550, 134, 64, 10, 'alley_balcony');
    LevelBuilder.addOneWayPlatform(this, platforms, 740, 194, 72, 10, 'alley_balcony');

    // Gap 1 Moving Platform (Arcade Physics velocity + friction carry)
    this.movingPlatforms.push(
      LevelBuilder.addMovingPlatform(this, 56, 10, 'wood_beam', {
        fromX: 936,
        fromY: 204,
        toX: 1048,
        toY: 204,
        durationMs: 1850
      })
    );

    // Zone 2: 2-Story Casonas with wrought-iron balconies + Illuminated Checkpoint Arch
    LevelBuilder.addOneWayPlatform(this, platforms, 1240, 194, 64, 10, 'alley_balcony');
    this.fragilePlatforms.push(new FragilePlatform(this, 1340, 160));
    LevelBuilder.addOneWayPlatform(this, platforms, 1430, 132, 64, 10, 'clay_roof');
    LevelBuilder.addOneWayPlatform(this, platforms, 1545, 184, 64, 10, 'alley_balcony');

    this.checkpoint = new CheckpointCandle(
      this,
      1768,
      226,
      'No luches contra la sombra, Emiliano… esquívala y sigue tu paso.'
    );

    // Gap 2 Multi-platform crossing (vertical + fragile + horizontal)
    this.movingPlatforms.push(
      LevelBuilder.addMovingPlatform(this, 56, 10, 'wood_beam', {
        fromX: 1944,
        fromY: 222,
        toX: 1944,
        toY: 152,
        durationMs: 1700
      })
    );
    this.fragilePlatforms.push(new FragilePlatform(this, 2032, 156));
    this.movingPlatforms.push(
      LevelBuilder.addMovingPlatform(this, 56, 10, 'wood_beam', {
        fromX: 2104,
        fromY: 176,
        toX: 2158,
        toY: 176,
        durationMs: 1500
      })
    );

    // Zone 3: Elevated Colonial Plaza (high route with BoostPetal + Plaza plinth)
    LevelBuilder.addSolidPlatform(this, platforms, 2496, 214, 72, 24, 'alley_stone');
    LevelBuilder.addOneWayPlatform(this, platforms, 2320, 190, 68, 10, 'alley_balcony');
    this.fragilePlatforms.push(new FragilePlatform(this, 2420, 156));
    LevelBuilder.addOneWayPlatform(this, platforms, 2510, 126, 68, 10, 'clay_roof');
    LevelBuilder.addOneWayPlatform(this, platforms, 2636, 166, 68, 10, 'alley_balcony');
    LevelBuilder.addOneWayPlatform(this, platforms, 2796, 188, 76, 10, 'alley_balcony');

    // Zone 4: Final Rooftop Ascent (Azoteas) up to the 2nd Photograph!
    LevelBuilder.addOneWayPlatform(this, platforms, 3172, 200, 88, 10, 'clay_roof');
    this.fragilePlatforms.push(new FragilePlatform(this, 3284, 172));
    LevelBuilder.addOneWayPlatform(this, platforms, 3356, 148, 128, 10, 'clay_roof');
    this.fragilePlatforms.push(new FragilePlatform(this, 3508, 126));

    this.boostPetals.push(
      new BoostPetal(this, 582, 114),
      new BoostPetal(this, 1462, 112),
      new BoostPetal(this, 2544, 106)
    );

    this.looseTiles.push(
      new LooseTileHazard(this, 650, 96, 238, 0),
      new LooseTileHazard(this, 1500, 92, 238, 400),
      new LooseTileHazard(this, 2445, 94, 238, 200),
      new LooseTileHazard(this, 3240, 86, 238, 500)
    );

    this.props.push(
      new InspectableProp(
        this,
        292,
        188,
        'prop_canasta',
        'Canasta de palma',
        'Íbamos al mercado cada sábado. Cuando hacía berrinche, me compraba una mandarina dulce.'
      ),
      new InspectableProp(
        this,
        1836,
        230,
        'prop_rebozo',
        'Listón junto al arco',
        'La abuelita decía que el coraje es solo tristeza tratando de hacerse fuerte.'
      ),
      new InspectableProp(
        this,
        2532,
        206,
        'prop_taza',
        'Jarrito astillado en la fuente',
        'Una tarde rompí su jarrito favorito sin querer; en vez de regañarme, me abrazó y pegamos las piezas.'
      )
    );

    // Shadows across the alleys & all 3 archetypes (Patrol, Stalker, Watcher) in the Elevated Plaza!
    this.shadows.push(
      new ShadowEnemy(this, 420, 224, { type: 'patrol', minX: 290, maxX: 540, speed: 62 }),
      new ShadowEnemy(this, 760, 224, {
        type: 'stalker',
        minX: 620,
        maxX: 890,
        patrolSpeed: 52,
        dashSpeed: 205
      }),
      new ShadowEnemy(this, 1000, 124, {
        type: 'watcher',
        minX: 910,
        maxX: 1100,
        baseY: 114,
        diveDepth: 84,
        speed: 58
      }),
      new ShadowEnemy(this, 1390, 224, {
        type: 'stalker',
        minX: 1200,
        maxX: 1620,
        patrolSpeed: 55,
        dashSpeed: 210
      }),
      new ShadowEnemy(this, 2050, 96, {
        type: 'watcher',
        minX: 1930,
        maxX: 2190,
        baseY: 92,
        diveDepth: 78,
        speed: 62
      }),
      // Elevated Plaza Trio: Patrol + Stalker + Watcher!
      new ShadowEnemy(this, 2360, 224, { type: 'patrol', minX: 2245, maxX: 2475, speed: 64 }),
      new ShadowEnemy(this, 2610, 104, {
        type: 'watcher',
        minX: 2490,
        maxX: 2740,
        baseY: 98,
        diveDepth: 76,
        speed: 60
      }),
      new ShadowEnemy(this, 2920, 224, {
        type: 'stalker',
        minX: 2795,
        maxX: 3055,
        patrolSpeed: 58,
        dashSpeed: 215
      }),
      // Final Rooftop Ascent Guardians
      new ShadowEnemy(this, 3330, 224, {
        type: 'stalker',
        minX: 3170,
        maxX: 3485,
        patrolSpeed: 58,
        dashSpeed: 210
      }),
      new ShadowEnemy(this, 3420, 134, {
        type: 'stalker',
        minX: 3364,
        maxX: 3476,
        patrolSpeed: 46,
        dashSpeed: 185
      }),
      new ShadowEnemy(this, 3480, 76, {
        type: 'watcher',
        minX: 3310,
        maxX: 3560,
        baseY: 72,
        diveDepth: 68,
        speed: 60
      })
    );

    this.photo = new MemoryPhoto(this, 3688, 82, 2);

    const startX = keepCp && GameState.checkpoint ? GameState.checkpoint.x : 64;
    const startY = keepCp && GameState.checkpoint ? GameState.checkpoint.y : 210;
    if (keepCp) this.checkpoint.ignite(this, true);
    this.lastSafePos = { x: startX, y: startY };

    this.emiliano = new Emiliano(this, startX, startY, 'sidescroller');
    this.chispa = new Chispa(this, startX - 18, startY - 14, this.emiliano, true);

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

    for (const mp of this.movingPlatforms) {
      this.physics.add.collider(this.emiliano, mp.sprite, () => {
        const body = this.emiliano.body as Phaser.Physics.Arcade.Body;
        if (body.blocked.down || body.touching.down) {
          this.emiliano.surfaceType = 'wood';
        }
      });
    }

    // Warm fireflies + subtle drifting ash/ember sparks in the tense night air!
    for (let i = 0; i < 26; i++) {
      const by = Phaser.Math.Between(86, 228);
      const img = this.add
        .image(Phaser.Math.Between(40, this.worldW - 40), by, 'pixel_dot')
        .setTint(i % 2 === 0 ? 0xfde047 : 0xfb923c)
        .setDepth(i % 3 === 0 ? DEPTH.PARTICLES + 2 : DEPTH.PARALLAX_NEAR + 0.5)
        .setScrollFactor(i % 3 === 0 ? 1.08 : 0.85)
        .setAlpha(0.75);
      this.fireflies.push({ img, phase: Math.random() * Math.PI * 2, baseY: by });
    }

    for (let i = 0; i < 24; i++) {
      const eImg = this.add
        .image(Phaser.Math.Between(0, this.worldW), Phaser.Math.Between(20, 236), 'pixel_dot')
        .setTint(i % 3 === 0 ? 0xf97316 : 0x94a3b8)
        .setDepth(DEPTH.PARTICLES)
        .setAlpha(0.55);
      this.embers.push({
        img: eImg,
        vx: -14 - (i % 4) * 5,
        vy: -8 - (i % 3) * 4,
        phase: i * 0.9
      });
    }

    this.cameras.main.startFollow(this.emiliano, true, 0.14, 0.14);

    this.time.delayedCall(400, () => {
      GameState.showAbuelitaQuote(
        'El enojo pesa, pero no dejes que te detenga. Respira y sigue adelante.'
      );
    });
  }

  private buildNocturnalColonialAlleys(): void {
    // 0.72 Mid-scenic trees
    for (const tx of [480, 1340, 2320, 3160]) {
      ArchitectureFactory.placeTree(this, tx, 238, 'dusk', 0.72);
    }

    // Zone 1: Narrow Stone-Arch Alley (0..920) — spaced with crisp alley gaps for real wall-to-wall anchoring!
    ArchitectureFactory.placeStoneArch(this, 128, 238, 'dusk'); // piers: 86..170
    const z1Houses: Array<[number, ColonialArchetype, number]> = [
      [228, 'stepped_perspective', 0], // walls: 232..380
      [452, 'casona_2story', 1], // walls: 456..596
      [756, 'portales_arches', 1] // walls: 760..916
    ];
    for (const [hx, arch, v] of z1Houses) {
      ArchitectureFactory.placeHouse(this, hx, 238, 'dusk', arch, v);
    }
    ArchitectureFactory.placeStoneArch(this, 676, 238, 'dusk'); // piers: 634..718

    // Zone 2: 2-Story Casonas & Illuminated Checkpoint Stone Arch (1120..1920)
    ArchitectureFactory.placeHouse(this, 1128, 238, 'dusk', 'casona_2story', 2); // walls: 1132..1272
    ArchitectureFactory.placeHouse(this, 1348, 238, 'dusk', 'stepped_perspective', 1); // walls: 1352..1500
    ArchitectureFactory.placeHouse(this, 1568, 238, 'dusk', 'casona_2story', 0); // walls: 1572..1712
    ArchitectureFactory.placeStoneArch(this, 1808, 238, 'dusk'); // piers: 1766..1850
    ArchitectureFactory.placeBench(this, 1876, 238, 'dusk');

    // Zone 3: Elevated Colonial Plaza (2220..3080)
    ArchitectureFactory.placeHouse(this, 2228, 238, 'dusk', 'portales_arches', 2); // walls: 2232..2388
    ArchitectureFactory.placeTree(this, 2442, 238, 'dusk', 1);
    ArchitectureFactory.placeFountain(this, 2532, 214, 'dusk');
    ArchitectureFactory.placeHouse(this, 2580, 238, 'dusk', 'stone_vine_wall', 1); // walls: 2584..2688
    ArchitectureFactory.placeHouse(this, 2788, 238, 'dusk', 'casona_2story', 0); // walls: 2792..2932
    ArchitectureFactory.placeBench(this, 2982, 238, 'dusk');

    // Zone 4: Final Rooftop Ascent & Mirador Arch (3150..3800)
    ArchitectureFactory.placeHouse(this, 3156, 238, 'dusk', 'stepped_perspective', 2); // walls: 3160..3308
    ArchitectureFactory.placeHouse(this, 3372, 238, 'dusk', 'casona_2story', 1); // walls: 3376..3516
    ArchitectureFactory.placeStoneArch(this, 3688, 108, 'dusk');

    // 100% Point-to-Point Structurally Anchored Catenary Papel Picado (wall-to-wall, arch-to-wall, wall-to-lamp)!
    const spans: Array<[number, number, number, number, number]> = [
      [94, 122, 162, 122, 7], // Inside Stone Arch #1 piers
      [168, 122, 232, 118, 9], // Stone Arch #1 right pier -> Stepped House left wall
      [380, 134, 456, 108, 6], // Stepped House eave -> Casona #1 upper wall (clears balcony cleanly)
      [596, 116, 638, 122, 7], // Casona #1 right wall -> Stone Arch #2 left pier
      [714, 122, 760, 122, 7], // Stone Arch #2 right pier -> Portales left wall
      [1272, 114, 1352, 114, 11], // Zone 2 Casona -> Stepped House
      [1500, 148, 1572, 116, 10], // Stepped House -> Casona #2
      [1712, 118, 1770, 122, 8], // Casona #2 -> Checkpoint Stone Arch left pier
      [2388, 124, 2584, 164, 16], // Plaza Portales right wall -> Courtyard Stone Wall pilaster
      [2688, 164, 2792, 120, 12], // Courtyard Stone Wall right pilaster -> Plaza Casona left wall
      [2932, 126, 3038, 174, 12], // Plaza Casona right wall -> Wrought-iron Streetlamp post (3040)
      [3308, 148, 3376, 114, 10] // Zone 4 Stepped House -> Final Casona
    ];
    for (const [x1, y1, x2, y2, sag] of spans) {
      this.backdrop.addAnchoredPapelSpan(x1, y1, x2, y2, sag);
    }

    // Subtle "Living Boy in a Town of Souls" Easter Eggs (zero colliders!)
    this.easterEggs.addLevel2LivingMirror(this.props, 1198, 238); // Reflects ONLY Emiliano + warm heartbeat!
    this.easterEggs.addRooftopBlackCat(1238, 90); // Black cat with blinking golden tracking eyes!
    this.easterEggs.addRooftopBlackCat(2898, 90);
    this.easterEggs.addWindowSpirit(489, 139);
    this.easterEggs.addWindowSpirit(1391, 139);
    this.easterEggs.addWindowSpirit(2825, 139);
  }

  private applyHeartLoss(sourceX: number, sourceY: number): void {
    if (!this.emiliano.takeHitAndKnockback(sourceX, sourceY)) return;
    const rem = GameState.loseLife();
    if (rem <= 0) {
      this.triggerLevelDefeat();
    }
  }

  private handleControlledPitFall(): void {
    if (this.pitRecovering || this.transitioning) return;
    this.pitRecovering = true;
    SoundManager.playShadowHit();
    const rem = GameState.loseLife();

    if (rem <= 0) {
      this.triggerLevelDefeat();
      return;
    }

    this.cameras.main.flash(180, 15, 10, 30, true);
    const body = this.emiliano.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);

    const respawn =
      this.checkpoint.lit && this.lastSafePos.x < this.checkpoint.x
        ? { x: this.checkpoint.x, y: this.checkpoint.y - 12 }
        : this.lastSafePos;

    this.emiliano.setPosition(respawn.x, respawn.y);
    this.emiliano.grantInvulnerability(1400);
    this.time.delayedCall(120, () => {
      this.pitRecovering = false;
    });
  }

  private triggerLevelDefeat(): void {
    this.transitioning = true;
    this.emiliano.controlsLocked = true;
    UIOverlay.showBanner(
      GameState.mode === 'sereno' && GameState.checkpoint?.level === 2
        ? 'Respira hondo… regresando a la última vela encendida.'
        : 'Respira hondo… vuelve a intentarlo con calma.'
    );

    this.time.delayedCall(1450, () => {
      UIOverlay.hideBanner();
      this.cameras.main.fadeOut(320, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.restart();
      });
    });
  }

  public update(time: number, rawDelta: number): void {
    if (this.transitioning) return;
    const delta = Math.min(rawDelta, 33);
    const dt = delta / 1000;

    this.backdrop.update(time, delta);
    this.easterEggs.update(time, delta, this.emiliano);

    for (const ff of this.fireflies) {
      ff.img.y = ff.baseY + Math.sin(time * 0.0025 + ff.phase) * 6;
      ff.img.setAlpha(0.45 + Math.sin(time * 0.005 + ff.phase) * 0.35);
    }

    for (const em of this.embers) {
      em.phase += dt * 2.2;
      em.img.x += (em.vx + Math.sin(em.phase) * 6) * dt;
      em.img.y += em.vy * dt;
      if (em.img.y < 8 || em.img.x < 0) {
        em.img.x = Phaser.Math.Between(60, this.worldW);
        em.img.y = 236;
      }
    }

    if (this.emiliano.y > this.worldH + 24) {
      this.handleControlledPitFall();
      return;
    }

    if (!this.plazaQuoteShown && this.emiliano.x > 2240) {
      this.plazaQuoteShown = true;
      SoundManager.setTension(0.75);
      GameState.showAbuelitaQuote(
        'En la plaza acechan sombras distintas… observa su ritmo y usa tu luz con calma.'
      );
    }

    if (!this.climaxQuoteShown && this.emiliano.x > 3140) {
      this.climaxQuoteShown = true;
      SoundManager.setTension(0.9);
      GameState.showAbuelitaQuote(
        'Sube por las azoteas sin mirar atrás… la rabia se cansa antes que el corazón.'
      );
    }

    for (const mp of this.movingPlatforms) mp.update();
    for (const fp of this.fragilePlatforms) fp.update(delta);
    for (const bp of this.boostPetals) bp.update(delta, this.emiliano);

    if (this.emiliano.isPulseJustPressed()) {
      this.chispa.tryTriggerLightPulse(this.shadows);
    }

    this.emiliano.update(delta);
    this.chispa.update(delta);
    this.checkpoint.update(delta, this.emiliano);

    for (const lt of this.looseTiles) {
      lt.update(delta, this.emiliano.x);
      if (lt.isDangerous() && this.physics.overlap(this.emiliano, lt.sprite)) {
        this.applyHeartLoss(lt.sprite.x + 7, lt.sprite.y);
      }
    }

    let prompt: { x: number; y: number; label: string } | null = null;
    for (const prop of this.props) {
      const p = prop.checkInteraction(this.emiliano);
      if (p && !prompt) prompt = p;
    }
    if (prompt) UIOverlay.showWorldPrompt(this, prompt.x, prompt.y, prompt.label);
    else UIOverlay.hideWorldPrompt();

    for (const s of this.shadows) {
      s.update(delta, this.emiliano);
      if (!s.isHarmless() && this.physics.overlap(this.emiliano, s)) {
        this.applyHeartLoss(s.x, s.y);
      }
    }

    if (!this.photo.collected) {
      this.photo.update(delta);
      if (this.physics.overlap(this.emiliano, this.photo)) {
        this.transitioning = true;
        UIOverlay.hideWorldPrompt();
        this.photo.collect(this.emiliano, this.chispa, () => {
          this.cameras.main.fadeOut(420, 0, 0, 0);
          this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
            this.scene.start('MemoryRevealScene', {
              photoNumber: 2,
              nextScene: 'Level3MilpaScene'
            });
          });
        });
      }
    }
  }
}
