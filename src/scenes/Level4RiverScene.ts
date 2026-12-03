import Phaser from 'phaser';
import { SoundManager } from '../audio/SoundManager';
import { Chispa } from '../entities/Chispa';
import { Emiliano } from '../entities/Emiliano';
import { CheckpointCandle, InspectableProp } from '../entities/InspectableProp';
import { MemoryPhoto } from '../entities/MemoryPhoto';
import { ShadowEnemy } from '../entities/ShadowEnemy';
import { GameState } from '../state/GameState';
import { DEPTH } from '../systems/Depths';
import { LevelBuilder } from '../systems/LevelBuilder';
import { UIOverlay } from '../ui/UIOverlay';

interface RiverLog {
  sprite: Phaser.GameObjects.Image;
  laneY: number;
  speed: number;
  supportHalfWidth: number; // Generous +5..6 px support margin beyond visual trunk!
  isMossy: boolean;
  sinkState: 'intact' | 'bubbling' | 'submerged';
  sinkTimer: number;
  bubbleTick: number;
}

/**
 * Nivel 4 — "El río de lágrimas" (BALANCEADO Y CÓMODO — CERO DESLIZAMIENTO LATERAL)
 * - Cuando Emiliano está sobre un tronco, su posición `x` permanece 100% ESTÁTICA
 *   (cero arrastre involuntario, cero resbalar fuera del mapa) hasta que el jugador se mueve o salta!
 * - Troncos anchos (64px = 4 tiles estables / 60px musgosos) con margen extra de soporte (+5..6 px)
 *   y velocidades muy suaves y pausadas para planear cada paso con calma.
 */
export class Level4RiverScene extends Phaser.Scene {
  private emiliano!: Emiliano;
  private chispa!: Chispa;
  private photo!: MemoryPhoto;

  private logs: RiverLog[] = [];
  private shadows: ShadowEnemy[] = [];
  private props: InspectableProp[] = [];
  private checkpoints: CheckpointCandle[] = [];
  private fireflies: Array<{ img: Phaser.GameObjects.Image; baseX: number; baseY: number; phase: number }> = [];
  private driftingPetals: Array<{ img: Phaser.GameObjects.Image; speed: number }> = [];
  private shimmerTimer = 0;

  private lastSafeSpawn = { x: 240, y: 454 };
  private respawning = false;
  private transitioning = false;

  private readonly waterBands: Array<[number, number]> = [
    [368, 432],
    [272, 336],
    [176, 240]
  ];

  constructor() {
    super('Level4RiverScene');
  }

  public create(): void {
    const keepCp = GameState.mode === 'sereno' && GameState.checkpoint?.level === 4;
    GameState.prepareForLevel(4, keepCp);
    GameState.setHeartsVisible(true);
    UIOverlay.setHudVisible(true);

    this.logs = [];
    this.shadows = [];
    this.props = [];
    this.checkpoints = [];
    this.fireflies = [];
    this.driftingPetals = [];
    this.respawning = false;
    this.transitioning = false;

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.tweens.killAll();
      this.time.removeAllEvents();
    });

    const worldW = 480;
    const worldH = 480;
    LevelBuilder.configureWorldBounds(this, worldW, worldH, false);
    LevelBuilder.setupF1Debug(this);

    this.cameras.main.setBackgroundColor('#0c2952');
    this.cameras.main.fadeIn(450, 0, 0, 0);

    SoundManager.setTension(0.35);
    SoundManager.playMusic('level4'); // 16-bar 3/4 Melancholic Waltz!

    this.buildShoresIsletsAndLanes(worldW);
    this.spawnTwelveComfortableLanes();

    const cp1 = new CheckpointCandle(this, 240, 350);
    const cp2 = new CheckpointCandle(
      this,
      240,
      254,
      'Ya casi cruzas, mijo… deja que el agua se lleve lo que duele.'
    );
    this.checkpoints.push(cp1, cp2);

    this.props.push(
      new InspectableProp(
        this,
        148,
        452,
        'prop_rebozo',
        'Flores de lavanda en la orilla',
        'La abuelita ponía ramitas de lavanda bajo mi almohada cuando tenía pesadillas.'
      ),
      new InspectableProp(
        this,
        312,
        254,
        'prop_panuelo',
        'Pañuelo bordado en el islote',
        'Tiene mis iniciales bordadas a mano… con él me secaba las lágrimas sin juzgarme nunca.'
      )
    );

    this.photo = new MemoryPhoto(this, 240, 122, 4);

    if (keepCp && GameState.checkpoint) {
      this.lastSafeSpawn = { x: GameState.checkpoint.x, y: GameState.checkpoint.y };
    } else {
      this.lastSafeSpawn = { x: 240, y: 454 };
    }

    this.emiliano = new Emiliano(this, this.lastSafeSpawn.x, this.lastSafeSpawn.y, 'river');
    this.emiliano.surfaceType = 'wood';
    this.chispa = new Chispa(
      this,
      this.lastSafeSpawn.x - 16,
      this.lastSafeSpawn.y - 12,
      this.emiliano,
      true
    );

    this.cameras.main.startFollow(this.emiliano, true, 0.15, 0.15);

    this.time.delayedCall(400, () => {
      GameState.showAbuelitaQuote(
        'Llorar también es parte del viaje. Da un paso a la vez, yo te sostengo.'
      );
    });
  }

  private buildShoresIsletsAndLanes(worldW: number): void {
    const landRows = [
      8, 24, 40, 56, 72, 88, 104, 120, 136, 152, 168,
      248, 264,
      344, 360,
      440, 456, 472
    ];

    for (const ry of landRows) {
      for (let x = 8; x < worldW; x += 16) {
        this.add
          .image(x, ry, 'tile_lavender_bank', (x + ry) % 32 === 0 ? 1 : 0)
          .setDepth(DEPTH.PARALLAX_FAR);
      }
    }

    // Multi-band sapphire-to-cerulean dithered river depth beds + animated wave tiles!
    for (const [topY] of this.waterBands) {
      this.add
        .image(0, topY, 'river_water_band')
        .setOrigin(0, 0)
        .setDepth(DEPTH.PARALLAX_MID - 0.5);
    }

    const laneCenters = [424, 408, 392, 376, 328, 312, 296, 280, 232, 216, 200, 184];
    for (const ly of laneCenters) {
      for (let x = 8; x < worldW; x += 16) {
        const w = this.add
          .sprite(x, ly, 'tile_tear_water', (x / 16) % 4 | 0)
          .setAlpha(0.68)
          .setDepth(DEPTH.PARALLAX_MID);
        w.play('tear_water_flow');
      }
    }

    // Carved wet stone bank edges + animated white shoreline surf foam!
    for (const [topY, botY] of this.waterBands) {
      this.add
        .tileSprite(0, topY - 5, worldW, 8, 'river_bank_edge')
        .setOrigin(0, 0)
        .setDepth(DEPTH.BG_PROPS);
      this.add
        .tileSprite(0, botY - 3, worldW, 8, 'river_bank_edge')
        .setOrigin(0, 0)
        .setDepth(DEPTH.BG_PROPS);

      for (let fx = 16; fx < worldW; fx += 32) {
        const topFoam = this.add
          .sprite(fx, topY + 3, 'river_shore_foam', (fx / 32) % 3 | 0)
          .setDepth(DEPTH.PARALLAX_NEAR);
        topFoam.play('shore_foam_lap');

        const botFoam = this.add
          .sprite(fx, botY - 4, 'river_shore_foam', ((fx / 32 + 1) % 3) | 0)
          .setFlipY(true)
          .setDepth(DEPTH.PARALLAX_NEAR);
        botFoam.play('shore_foam_lap');
      }
    }

    // Swaying purple Lavender bouquets & wildflowers on shores and islets!
    const lavenderSpots: Array<[number, number]> = [
      [34, 452], [98, 464], [192, 448], [306, 458], [386, 448], [446, 462],
      [44, 352], [132, 354], [344, 352], [442, 354],
      [42, 256], [148, 256], [362, 256], [438, 254],
      [54, 152], [116, 138], [164, 158], [318, 158], [372, 140], [432, 154]
    ];
    for (const [lx, ly] of lavenderSpots) {
      const cl = this.add
        .sprite(lx, ly, 'prop_lavender_clump', (lx + ly) % 3)
        .setDepth(DEPTH.BG_PROPS + 1);
      cl.play('lavender_sway');
    }

    // Corner Cattails / Reeds (Juncos) framing the riverbanks!
    for (const [rx, ry, flip] of [
      [16, 434, false], [464, 434, true],
      [18, 338, false], [462, 338, true],
      [16, 242, false], [464, 242, true],
      [22, 174, false], [458, 174, true]
    ] as Array<[number, number, boolean]>) {
      this.add
        .image(rx, ry, 'prop_river_reeds')
        .setOrigin(0.5, 1)
        .setFlipX(flip)
        .setDepth(DEPTH.BG_PROPS + 2);
    }

    // Floating Water Lilies (Nenúfares) & drifting petals on the tear current!
    for (const [nx, ny, spd] of [
      [64, 430, 3.5], [320, 372, -3.2],
      [140, 333, 4.0], [410, 275, -3.6],
      [92, 237, 4.4], [356, 179, -4.0]
    ]) {
      const lily = this.add
        .image(nx, ny, 'prop_lilypad')
        .setDepth(DEPTH.PARALLAX_NEAR + 0.2)
        .setAlpha(0.92);
      this.driftingPetals.push({ img: lily, speed: spd });
    }

    // Small lit Veladoras marking each safe checkpoint islet & northern sanctuary!
    for (const [vx, vy] of [
      [212, 352], [268, 352],
      [212, 256], [268, 256],
      [212, 134], [268, 134]
    ]) {
      this.add
        .image(vx, vy - 4, 'warm_glow_circle')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(0.38)
        .setAlpha(0.5)
        .setDepth(DEPTH.LIGHT_GLOW);
      const vc = this.add
        .sprite(vx, vy, 'candle_prop', 1)
        .setScale(0.68)
        .setDepth(DEPTH.BG_PROPS + 2);
      vc.play('candle_flame_loop');
    }

    // Glowing wrought-iron streetlamps at each safe islet & shore
    LevelBuilder.addGlowingStreetlamp(this, 72, 442, true);
    LevelBuilder.addGlowingStreetlamp(this, 408, 348, true);
    LevelBuilder.addGlowingStreetlamp(this, 72, 252, true);
    LevelBuilder.addGlowingStreetlamp(this, 184, 156, true);
    LevelBuilder.addGlowingStreetlamp(this, 296, 156, true);

    // Blue-gold magical fireflies hovering over the river & lavender banks!
    for (let i = 0; i < 22; i++) {
      const bx = 24 + ((i * 67) % 432);
      const by = 78 + ((i * 43) % 386);
      const ff = this.add
        .image(bx, by, 'pixel_dot')
        .setTint(i % 2 === 0 ? 0x38bdf8 : 0xfde047)
        .setDepth(DEPTH.PARTICLES + 1)
        .setAlpha(0.75);
      this.fireflies.push({ img: ff, baseX: bx, baseY: by, phase: i * 1.15 });
    }
  }

  private spawnTwelveComfortableLanes(): void {
    // Stepped +20%–25% current progression while keeping Emiliano's `x` 100% static on logs:
    // - Tramo 1: Gentle wide logs (4 tiles = 64px)
    // - Tramo 2: Moderate wide logs + mossy logs that sink after 2.4s (2400ms)
    // - Tramo 3: Brisker shorter logs (2.75 tiles = 44px) + 2.4s sinking mossy logs!
    const specs: Array<{
      y: number;
      speed: number;
      count: number;
      shortLogs?: boolean;
      mossyPattern?: number[];
    }> = [
      // Tramo 1: Calm stepped speeds (+25% over baseline)
      { y: 424, speed: 7.5, count: 5 },
      { y: 408, speed: -8.8, count: 5 },
      { y: 392, speed: 10, count: 5 },
      { y: 376, speed: -7.5, count: 5 },

      // Tramo 2: Moderate speeds + mossy logs (sink in 2.4s)
      { y: 328, speed: 10, count: 5, mossyPattern: [1] },
      { y: 312, speed: -11.2, count: 5, mossyPattern: [3] },
      { y: 296, speed: 10, count: 5, mossyPattern: [1] },
      { y: 280, speed: -10, count: 5, mossyPattern: [2] },

      // Tramo 3: Agile shorter logs (2.75 tiles = 44px) + 2.4s sinking mossy logs!
      { y: 232, speed: 12.5, count: 5, shortLogs: true, mossyPattern: [2] },
      { y: 216, speed: -15, count: 5, shortLogs: true, mossyPattern: [1, 3] },
      { y: 200, speed: 13.8, count: 5, shortLogs: true, mossyPattern: [3] },
      { y: 184, speed: -12.5, count: 5, shortLogs: true, mossyPattern: [0, 2] }
    ];

    const span = 560;
    for (const sp of specs) {
      const gap = span / sp.count;
      for (let i = 0; i < sp.count; i++) {
        const isMossy = sp.mossyPattern?.includes(i) ?? false;
        const isShort = Boolean(sp.shortLogs);
        const lx = ((i * gap + (sp.y % 7) * 24) % span) - 40;
        const texKey = isShort
          ? isMossy
            ? 'river_log_mossy_short'
            : 'river_log_short'
          : isMossy
            ? 'river_log_mossy'
            : 'river_log_sturdy';

        const img = this.add.image(lx, sp.y, texKey, 0).setDepth(DEPTH.PLATFORMS);
        if (sp.speed < 0) img.setFlipX(true);

        // Generous +5..6 px support margin beyond visual trunk half-width:
        // - 64px sturdy => 32 + 6 = 38 | 60px mossy => 30 + 5 = 35
        // - 44px short  => 22 + 5 = 27
        const supportHalfWidth = isShort ? 27 : isMossy ? 35 : 38;
        this.logs.push({
          sprite: img,
          laneY: sp.y,
          speed: sp.speed,
          supportHalfWidth,
          isMossy,
          sinkState: 'intact',
          sinkTimer: 0,
          bubbleTick: 0
        });
      }
    }

    // Exact 4 River Shadows distributed across Tramos 2 and 3, each with clear 0.55s telegraph!
    this.shadows.push(
      new ShadowEnemy(this, 16, 312, {
        type: 'river',
        minX: -24,
        maxX: 504,
        speed: 88,
        dir: 1,
        fastSurge: true
      }),
      new ShadowEnemy(this, 464, 280, {
        type: 'river',
        minX: -24,
        maxX: 504,
        speed: 94,
        dir: -1,
        fastSurge: true
      }),
      new ShadowEnemy(this, 16, 216, {
        type: 'river',
        minX: -24,
        maxX: 504,
        speed: 112,
        dir: 1,
        fastSurge: true
      }),
      new ShadowEnemy(this, 464, 184, {
        type: 'river',
        minX: -24,
        maxX: 504,
        speed: 118,
        dir: -1,
        fastSurge: true
      })
    );
  }

  private triggerWaterSplash(fromShadow: boolean): void {
    if (this.respawning || this.transitioning) return;
    this.respawning = true;
    this.emiliano.controlsLocked = true;

    if (fromShadow) SoundManager.playShadowHit();
    SoundManager.playSplash();
    GameState.triggerHitstop(this, 50);
    this.cameras.main.shake(140, 0.011);

    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12;
      const drop = this.add
        .image(this.emiliano.x, this.emiliano.y + 8, 'pixel_dot')
        .setDepth(DEPTH.PARTICLES)
        .setTint(i % 2 === 0 ? 0x7dd3fc : 0xffffff);
      this.tweens.add({
        targets: drop,
        x: drop.x + Math.cos(ang) * 18,
        y: drop.y + Math.sin(ang) * 12,
        alpha: 0,
        duration: 420,
        onComplete: () => drop.destroy()
      });
    }

    const rem = GameState.loseLife();

    this.tweens.add({
      targets: this.emiliano.visual,
      alpha: 0,
      scaleX: 0.6,
      scaleY: 0.6,
      duration: 230,
      onComplete: () => {
        this.emiliano.visual.setScale(1, 1);
        this.emiliano.visual.setAlpha(1);

        if (rem <= 0) {
          UIOverlay.showBanner('Las lágrimas limpian el camino… vuelve a cruzar paso a paso.');
          this.time.delayedCall(1450, () => {
            UIOverlay.hideBanner();
            this.scene.restart();
          });
        } else {
          this.emiliano.setPosition(this.lastSafeSpawn.x, this.lastSafeSpawn.y);
          this.emiliano.grantInvulnerability(1400);
          this.emiliano.controlsLocked = false;
          this.respawning = false;
        }
      }
    });
  }

  public update(_time: number, rawDelta: number): void {
    if (this.transitioning) return;
    const delta = Math.min(rawDelta, 33);
    if (GameState.paused) {
      this.emiliano.update(delta);
      return;
    }

    const dt = delta / 1000;

    for (const dp of this.driftingPetals) {
      dp.img.x += dp.speed * dt;
      if (dp.speed > 0 && dp.img.x > 496) dp.img.x = -16;
      else if (dp.speed < 0 && dp.img.x < -16) dp.img.x = 496;
    }

    for (const ff of this.fireflies) {
      ff.phase += dt * 2.4;
      ff.img.x = ff.baseX + Math.cos(ff.phase) * 5;
      ff.img.y = ff.baseY + Math.sin(ff.phase * 1.3) * 4;
      ff.img.setAlpha(0.32 + 0.56 * (0.5 + 0.5 * Math.sin(ff.phase * 1.8)));
    }

    // Ambient tear-sparkle reflections on the water surface
    this.shimmerTimer -= delta;
    if (this.shimmerTimer <= 0) {
      this.shimmerTimer = 240;
      const band = this.waterBands[Math.floor(Math.random() * this.waterBands.length)];
      const glint = this.add
        .image(Phaser.Math.Between(16, 464), Phaser.Math.Between(band[0] + 4, band[1] - 4), 'pixel_spark')
        .setDepth(DEPTH.PARALLAX_NEAR)
        .setTint(0xbae6fd)
        .setScale(0.75)
        .setAlpha(0.8);
      this.tweens.add({
        targets: glint,
        alpha: 0,
        duration: 600,
        onComplete: () => glint.destroy()
      });
    }

    for (const log of this.logs) {
      log.sprite.x += log.speed * dt;
      if (log.speed > 0 && log.sprite.x > 520) log.sprite.x = -40;
      else if (log.speed < 0 && log.sprite.x < -40) log.sprite.x = 520;

      if (log.isMossy) {
        if (log.sinkState === 'bubbling') {
          log.sinkTimer -= delta;
          log.bubbleTick -= delta;
          log.sprite.y = log.laneY + (Math.floor(log.sinkTimer / 45) % 2 === 0 ? -1.5 : 1.5);
          if (log.bubbleTick <= 0) {
            log.bubbleTick = 240;
            SoundManager.playLogBubble();
            for (const side of [-1, 1]) {
              const bub = this.add
                .image(
                  log.sprite.x + side * Phaser.Math.Between(6, 16),
                  log.laneY + Phaser.Math.Between(-3, 5),
                  'pixel_dot'
                )
                .setDepth(DEPTH.PARTICLES)
                .setTint(side < 0 ? 0xffffff : 0xbae6fd)
                .setAlpha(0.92);
              this.tweens.add({
                targets: bub,
                y: bub.y - 8,
                alpha: 0,
                duration: 340,
                onComplete: () => bub.destroy()
              });
            }
          }
          if (log.sinkTimer <= 0) {
            log.sinkState = 'submerged';
            log.sinkTimer = 2500;
            log.sprite.y = log.laneY;
            log.sprite.setFrame(2);
            log.sprite.setAlpha(0.42);
          }
        } else if (log.sinkState === 'submerged') {
          log.sinkTimer -= delta;
          if (log.sinkTimer <= 0) {
            log.sinkState = 'intact';
            log.sprite.setFrame(0);
            log.sprite.setAlpha(1);
          }
        }
      }
    }

    if (this.emiliano.isPulseJustPressed()) {
      this.chispa.tryTriggerLightPulse(this.shadows);
    }

    // Update Emiliano with ZERO lateral log drag — x stays completely static until player moves!
    this.emiliano.update(delta);
    this.chispa.update(delta);

    const body = this.emiliano.body as Phaser.Physics.Arcade.Body;
    const feetX = body.center.x;
    const feetY = body.center.y;

    if (feetY >= 338 && feetY <= 366) {
      this.lastSafeSpawn = { x: Math.round(feetX), y: 348 };
      this.checkpoints[0]?.ignite(this);
    } else if (feetY >= 242 && feetY <= 270) {
      this.lastSafeSpawn = { x: Math.round(feetX), y: 252 };
      this.checkpoints[1]?.ignite(this);
    }

    const inWaterBand = this.waterBands.some(([topY, botY]) => feetY > topY + 3 && feetY < botY - 3);
    let supportedByLog: RiverLog | null = null;

    if (inWaterBand && !this.respawning) {
      for (const log of this.logs) {
        if (log.sinkState === 'submerged') continue;
        if (
          Math.abs(feetY - log.laneY) <= 11 &&
          Math.abs(feetX - log.sprite.x) <= log.supportHalfWidth
        ) {
          supportedByLog = log;
          if (log.isMossy && log.sinkState === 'intact') {
            log.sinkState = 'bubbling';
            log.sinkTimer = 2400; // Sinks after 2.4 seconds!
            log.bubbleTick = 0;
            log.sprite.setFrame(1);
          }
          break;
        }
      }
    }

    let prompt: { x: number; y: number; label: string } | null = null;
    for (const p of this.props) {
      const pr = p.checkInteraction(this.emiliano);
      if (pr && !prompt) prompt = pr;
    }
    if (prompt) UIOverlay.showWorldPrompt(this, prompt.x, prompt.y, prompt.label);
    else UIOverlay.hideWorldPrompt();

    for (const cp of this.checkpoints) cp.update(delta, this.emiliano);

    if (inWaterBand && !supportedByLog && !this.emiliano.isHopping() && !this.respawning) {
      this.triggerWaterSplash(false);
    }

    for (const s of this.shadows) {
      s.update(delta, this.emiliano);
      if (
        !this.respawning &&
        !s.isHarmless() &&
        !this.emiliano.isInvulnerable() &&
        this.physics.overlap(this.emiliano, s)
      ) {
        this.triggerWaterSplash(true);
      }
    }

    if (!this.photo.collected && !this.respawning) {
      this.photo.update(delta);
      if (this.physics.overlap(this.emiliano, this.photo)) {
        this.transitioning = true;
        UIOverlay.hideWorldPrompt();
        this.photo.collect(this.emiliano, this.chispa, () => {
          this.cameras.main.fadeOut(420, 0, 0, 0);
          this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
            this.scene.start('MemoryRevealScene', {
              photoNumber: 4,
              nextScene: 'Level5FestivalScene'
            });
          });
        });
      }
    }
  }
}
