import Phaser from 'phaser';
import {
  ArchitectureFactory,
  ColonialArchetype,
  DynamicBackdropController
} from '../art/ArchitectureFactory';
import { SoundManager } from '../audio/SoundManager';
import { Chispa } from '../entities/Chispa';
import { Emiliano } from '../entities/Emiliano';
import { CheckpointCandle, InspectableProp } from '../entities/InspectableProp';
import { MemoryPhoto } from '../entities/MemoryPhoto';
import { ShadowEnemy } from '../entities/ShadowEnemy';
import { GameState } from '../state/GameState';
import { DEPTH } from '../systems/Depths';
import { EasterEggController } from '../systems/EasterEggSystem';
import { LevelBuilder } from '../systems/LevelBuilder';
import { UIOverlay } from '../ui/UIOverlay';

/**
 * Nivel 1 — "La casa sin color" (Extended to 2800x270 px)
 * Poetic monochrome colonial village with 5 depth layers, cutaway adobe home,
 * cobblestone alley, central plaza with dry cantera fountain & swaying trees,
 * colonial portales with slow practice Shadows, and sierra-view mirador rooftops.
 */
export class Level1HouseScene extends Phaser.Scene {
  private emiliano!: Emiliano;
  private chispa!: Chispa;
  private photo!: MemoryPhoto;
  private backdrop!: DynamicBackdropController;
  private easterEggs!: EasterEggController;

  private props: InspectableProp[] = [];
  private checkpoint!: CheckpointCandle;
  private shadows: ShadowEnemy[] = [];
  private houseDoor?: Phaser.Physics.Arcade.Image;

  private candleLitInteracted = false;
  private plazaQuoteShown = false;
  private thirdQuoteShown = false;
  private transitioning = false;

  private altarHalo!: Phaser.GameObjects.Image;
  private pulseTime = 0;

  private readonly worldW = 2800;
  private readonly worldH = 270;
  private readonly altarX = 316;
  private readonly altarY = 224;

  constructor() {
    super('Level1HouseScene');
  }

  public create(): void {
    GameState.prepareForLevel(1);
    UIOverlay.setHudVisible(true);

    this.props = [];
    this.shadows = [];
    this.candleLitInteracted = false;
    this.plazaQuoteShown = false;
    this.thirdQuoteShown = false;
    this.transitioning = false;

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.tweens.killAll();
      this.time.removeAllEvents();
    });

    LevelBuilder.configureWorldBounds(this, this.worldW, this.worldH, true);
    LevelBuilder.setupF1Debug(this);

    this.cameras.main.setBackgroundColor('#0e1018');
    this.cameras.main.fadeIn(450, 0, 0, 0);

    SoundManager.setTension(0.15);
    SoundManager.playMusic('level1');

    // 5-Layer Dynamic Monochrome Backdrop + Low Ground Fog + Living-Boy Easter Eggs
    this.backdrop = ArchitectureFactory.createDynamicBackdrop(this, 'mono', this.worldW);
    this.backdrop.registerLampMoths(this.altarX, this.altarY - 10, 2);
    this.easterEggs = new EasterEggController(this, { coldBreath: true });

    this.buildMonochromeColonialVillage();

    const platforms = this.physics.add.staticGroup();

    // Main cobblestone streets (exact origin 0,0 via LevelBuilder) with 2 plaza dash/jump gaps
    LevelBuilder.addSolidPlatform(this, platforms, 0, 238, 760, 32, 'ash_stone');
    LevelBuilder.addSolidPlatform(this, platforms, 816, 238, 704, 32, 'ash_stone');
    LevelBuilder.addSolidPlatform(this, platforms, 1576, 238, 1224, 32, 'ash_stone');

    // Visible House Door (safely disabled once Chispa wakes up at the candle)
    this.houseDoor = LevelBuilder.addSolidPlatform(
      this,
      platforms,
      408,
      166,
      16,
      72,
      'wood_beam'
    );

    // Zone 2 Cobblestone Alley ledges & upper balcony dash shortcut over Gap 1
    LevelBuilder.addSolidPlatform(this, platforms, 536, 212, 48, 26, 'ash_stone');
    LevelBuilder.addOneWayPlatform(this, platforms, 624, 184, 68, 10, 'ash_roof');
    LevelBuilder.addOneWayPlatform(this, platforms, 732, 162, 64, 10, 'ash_roof');
    LevelBuilder.addOneWayPlatform(this, platforms, 844, 162, 64, 10, 'ash_roof');

    // Zone 3 Central Plaza — Dry Cantera Fountain plinth & Gap 2 eaves
    LevelBuilder.addSolidPlatform(this, platforms, 1124, 212, 72, 26, 'ash_stone');
    LevelBuilder.addOneWayPlatform(this, platforms, 1488, 186, 68, 10, 'ash_roof');
    LevelBuilder.addOneWayPlatform(this, platforms, 1596, 186, 68, 10, 'ash_roof');

    // Zone 4 Colonial Portales — Elevated eaves above the 3 slow Practice Shadows
    LevelBuilder.addOneWayPlatform(this, platforms, 1696, 192, 84, 12, 'ash_roof');
    LevelBuilder.addOneWayPlatform(this, platforms, 1836, 172, 84, 12, 'ash_roof');
    LevelBuilder.addOneWayPlatform(this, platforms, 1984, 190, 84, 12, 'ash_roof');

    // Zone 5 Carved Stone Staircases & Sierra-View Rooftops leading to Photo 1
    LevelBuilder.addSolidPlatform(this, platforms, 2196, 216, 64, 22, 'ash_stone');
    LevelBuilder.addSolidPlatform(this, platforms, 2260, 194, 64, 44, 'ash_stone');
    LevelBuilder.addSolidPlatform(this, platforms, 2324, 172, 72, 66, 'ash_stone');
    LevelBuilder.addOneWayPlatform(this, platforms, 2426, 146, 84, 12, 'ash_roof');
    LevelBuilder.addOneWayPlatform(this, platforms, 2538, 120, 84, 12, 'ash_roof');
    LevelBuilder.addSolidPlatform(this, platforms, 2648, 104, 136, 134, 'ash_stone');

    // Zone 1 Home Altar Candle (sole warm point in the monochrome world)
    this.altarHalo = this.add
      .image(this.altarX, this.altarY - 8, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.LIGHT_GLOW)
      .setScale(0.75);

    const altarCandle = this.add
      .sprite(this.altarX, this.altarY, 'candle_prop', 1)
      .setDepth(DEPTH.INTERACTABLES);
    altarCandle.play('candle_flame_loop');

    this.props.push(
      new InspectableProp(
        this,
        158,
        228,
        'prop_taza',
        'Taza de chocolate frío',
        'Todavía huele a canela… la abuelita siempre me servía el primer jarrito espumoso antes de dormir.'
      ),
      new InspectableProp(
        this,
        1160,
        204,
        'prop_rebozo',
        'Rebozo doblado en la fuente',
        'Su tejido gris solía ser color bugambilia. Me cubría con él cuando soplaba el viento de noviembre.'
      ),
      new InspectableProp(
        this,
        2026,
        182,
        'prop_canasta',
        'Farol apagado en los portales',
        'Bajo estos arcos esperábamos a que escampara la lluvia viendo caer las hojas sobre el empedrado.'
      )
    );

    this.checkpoint = new CheckpointCandle(
      this,
      1452,
      226,
      'Cada rincón guarda algo de nosotros, aunque hoy todo parezca callado.'
    );
    this.backdrop.registerLampMoths(1452, 214, 2);

    // 3 slow Patrol Shadows under the Colonial Portales to practice Dash i-frames & Chispa's Stun Pulse
    this.shadows.push(
      new ShadowEnemy(this, 1740, 224, { type: 'patrol', minX: 1650, maxX: 1825, speed: 38 }),
      new ShadowEnemy(this, 1920, 224, { type: 'patrol', minX: 1845, maxX: 2005, speed: 42 }),
      new ShadowEnemy(this, 2090, 224, { type: 'patrol', minX: 2020, maxX: 2168, speed: 44 })
    );

    this.photo = new MemoryPhoto(this, 2716, 78, 1);

    this.emiliano = new Emiliano(this, 76, 214, 'sidescroller');
    this.chispa = new Chispa(this, this.altarX, this.altarY - 12, this.emiliano, false);

    this.physics.add.collider(this.emiliano, platforms);
    this.cameras.main.startFollow(this.emiliano, true, 0.14, 0.14);

    this.time.delayedCall(450, () => {
      GameState.showAbuelitaQuote(
        'No temas a la penumbra, mijo… sigue la pequeña luz que llevas dentro.'
      );
    });
  }

  private buildMonochromeColonialVillage(): void {
    // 0.72 Mid-scenic swaying trees
    for (const tx of [380, 920, 1520, 2120]) {
      ArchitectureFactory.placeTree(this, tx, 238, 'mono', 0.72);
    }

    // Zone 1: Emiliano's Detailed Colonial Adobe Home (cutaway interior + roof + zoclo)
    this.add.image(6, 238, 'house_emiliano_cutaway').setOrigin(0, 1).setDepth(DEPTH.BG_PROPS);

    // Zone 2: Cobblestone Alley with 5-archetype facades & unlit wrought-iron streetlamps
    const alleyHouses: Array<[number, ColonialArchetype, number]> = [
      [432, 'adobe_portico', 0],
      [612, 'stepped_perspective', 1],
      [826, 'stone_vine_wall', 0]
    ];
    for (const [hx, arch, v] of alleyHouses) {
      ArchitectureFactory.placeHouse(this, hx, 238, 'mono', arch, v);
    }

    // Zone 3: Central Plaza (Dry Cantera Fountain, Benches, Lush Swaying Trees & Casonas)
    ArchitectureFactory.placeTree(this, 968, 238, 'mono', 1);
    ArchitectureFactory.placeBench(this, 1042, 238, 'mono');
    ArchitectureFactory.placeHouse(this, 1004, 238, 'mono', 'casona_2story', 1);
    ArchitectureFactory.placeFountain(this, 1160, 212, 'mono');
    ArchitectureFactory.placeHouse(this, 1218, 238, 'mono', 'adobe_portico', 0);
    ArchitectureFactory.placeBench(this, 1282, 238, 'mono');
    ArchitectureFactory.placeTree(this, 1366, 238, 'mono', 1);
    ArchitectureFactory.placeStoneArch(this, 1418, 238, 'mono');

    // Zone 4: Colonial Portales Row (with clean alley gap 1772..1838 for weathered gray garland)
    ArchitectureFactory.placeHouse(this, 1612, 238, 'mono', 'portales_arches', 0);
    ArchitectureFactory.placeHouse(this, 1834, 238, 'mono', 'casona_2story', 1);
    ArchitectureFactory.placeHouse(this, 1996, 238, 'mono', 'portales_arches', 1);
    ArchitectureFactory.placeHouse(this, 2168, 238, 'mono', 'stone_vine_wall', 0);

    // Zone 5: Hillside Rooftops overlooking the misty Sierra + Mirador Arch
    ArchitectureFactory.placeHouse(this, 2404, 238, 'mono', 'stepped_perspective', 0);
    ArchitectureFactory.placeTree(this, 2590, 238, 'mono', 1);
    ArchitectureFactory.placeStoneArch(this, 2716, 104, 'mono');

    // Unlit wrought-iron streetlamps along the silent village
    for (const lx of [468, 728, 1084, 1326, 1648, 1932, 2178, 2668]) {
      LevelBuilder.addGlowingStreetlamp(this, lx, lx === 2668 ? 104 : 238, false);
    }

    // Desolate Level 1: ONLY 2 weathered gray Papel Picado spans, strictly anchored wall-to-wall!
    // 1) Alley gap from `adobe_portico` right wall (552, 150) to `stepped_perspective` left wall (616, 126)
    this.backdrop.addAnchoredPapelSpan(552, 150, 616, 126, 8);
    // 2) Portales gap from `portales_arches` right wall (1772, 124) to `casona_2story` left wall (1838, 114)
    this.backdrop.addAnchoredPapelSpan(1772, 124, 1838, 114, 8);

    // Subtle "Living Boy in a Town of Souls" Easter Eggs (100% decorative / [E], zero colliders!)
    this.easterEggs.addLevel1EntranceSign(this.props, 424, 238);
    this.easterEggs.addStoppedClock(1418, 126); // Frozen at 12:00 on the Plaza Arch!
    this.easterEggs.addSpectralXolo(1624, 238); // Spectral Xoloitzcuintle under the first Portal!
    this.easterEggs.addWindowSpirit(462, 191);
    this.easterEggs.addWindowSpirit(1041, 139);
    this.easterEggs.addWindowSpirit(1871, 139);
  }

  private awakenChispaCutscene(): void {
    this.candleLitInteracted = true;
    UIOverlay.hideWorldPrompt();
    this.emiliano.controlsLocked = true;

    SoundManager.playCandleLight();
    this.cameras.main.flash(280, 254, 240, 138, true);

    const spark = this.add
      .image(this.emiliano.x, this.emiliano.y - 4, 'pixel_spark')
      .setDepth(DEPTH.LIGHT_GLOW)
      .setTint(0xfde047)
      .setScale(2);

    this.tweens.add({
      targets: spark,
      x: this.altarX,
      y: this.altarY - 18,
      scaleX: 1,
      scaleY: 1,
      duration: 480,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        spark.destroy();
        GameState.awakenChispa();
        this.chispa.awakenAt(this.altarX, this.altarY - 14);

        if (this.houseDoor) {
          this.houseDoor.setVisible(false);
          this.houseDoor.setActive(false);
          const doorBody = this.houseDoor.body as Phaser.Physics.Arcade.StaticBody | null;
          if (doorBody) {
            doorBody.enable = false;
            doorBody.checkCollision.none = true;
          }
          this.houseDoor = undefined;
        }

        this.time.delayedCall(420, () => {
          this.emiliano.controlsLocked = false;
        });
      }
    });
  }

  public update(time: number, rawDelta: number): void {
    if (this.transitioning) return;
    const delta = Math.min(rawDelta, 33);

    this.backdrop.update(time, delta);
    this.easterEggs.update(time, delta, this.emiliano);

    this.pulseTime += delta * 0.005;
    this.altarHalo.setScale(
      (this.candleLitInteracted ? 1.15 : 0.72) + Math.sin(this.pulseTime) * 0.06
    );

    // Controlled pit recovery on the 2 plaza gaps
    if (this.emiliano.y > this.worldH + 24) {
      SoundManager.playShadowHit();
      const safeX = this.emiliano.x > 1150 ? 1496 : 736;
      this.emiliano.setPosition(safeX, 210);
      (this.emiliano.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
      this.emiliano.grantInvulnerability(1000);
    }

    if (!this.plazaQuoteShown && this.emiliano.x > 960) {
      this.plazaQuoteShown = true;
      GameState.showAbuelitaQuote(
        'La plaza parece dormida bajo la neblina… pero nuestras huellas siguen en la cantera.'
      );
    }

    if (!this.thirdQuoteShown && this.emiliano.x > 2180) {
      this.thirdQuoteShown = true;
      GameState.showAbuelitaQuote(
        'Sube por las escalinatas y tejados del mirador, mijo… ahí guardé nuestro primer recuerdo.'
      );
    }

    if (this.emiliano.isPulseJustPressed()) {
      this.chispa.tryTriggerLightPulse(this.shadows);
    }

    this.emiliano.update(delta);
    this.chispa.update(delta);
    this.checkpoint.update(delta, this.emiliano);

    // Contextual crisp DOM prompts
    let activePrompt: { x: number; y: number; label: string } | null = null;
    if (!this.candleLitInteracted) {
      const d = Phaser.Math.Distance.Between(
        this.emiliano.x,
        this.emiliano.y,
        this.altarX,
        this.altarY
      );
      if (d < 42) {
        activePrompt = { x: this.altarX, y: this.altarY - 26, label: '[Espacio / E] Encender vela' };
        if (this.emiliano.isInteractJustPressed()) {
          this.awakenChispaCutscene();
        }
      } else if (this.emiliano.x > 376) {
        activePrompt = {
          x: this.emiliano.x,
          y: this.emiliano.y - 24,
          label: '← Enciende primero la vela del altar'
        };
      }
    }

    for (const prop of this.props) {
      const p = prop.checkInteraction(this.emiliano);
      if (p && !activePrompt) activePrompt = p;
    }

    if (activePrompt) {
      UIOverlay.showWorldPrompt(this, activePrompt.x, activePrompt.y, activePrompt.label);
    } else {
      UIOverlay.hideWorldPrompt();
    }

    for (const s of this.shadows) {
      s.update(delta, this.emiliano);
      if (!s.isHarmless() && this.physics.overlap(this.emiliano, s)) {
        this.emiliano.takeHitAndKnockback(s.x, s.y);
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
              photoNumber: 1,
              nextScene: 'Level2AlleyScene'
            });
          });
        });
      }
    }
  }
}
