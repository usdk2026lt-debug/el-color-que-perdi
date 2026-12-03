import Phaser from 'phaser';
import { SoundManager } from '../audio/SoundManager';
import { Chispa, StunnableSpirit } from '../entities/Chispa';
import { Emiliano } from '../entities/Emiliano';
import { CheckpointCandle, InspectableProp } from '../entities/InspectableProp';
import { MemoryPhoto } from '../entities/MemoryPhoto';
import { GameState } from '../state/GameState';
import { DEPTH } from '../systems/Depths';
import { LevelBuilder } from '../systems/LevelBuilder';
import { UIOverlay } from '../ui/UIOverlay';

/**
 * 38x22 Milpa Maze (exact 38 chars per row, 22 rows => 608x352 px).
 * Validated at startup via mandatory BFS check!
 * Legend:
 * # = Solid Corn Wall (mazeGrid = 1)
 * . = Walkable Dirt Path (mazeGrid = 0)
 * U = Unlit Lantern (4 total — player lights with Espacio/E to create permanent safe light zones!)
 * S = Scarecrow
 * C = Central Checkpoint Candle
 * P = 3rd Memory Photograph (hidden central-north chamber)
 * E = East Shrine Exit
 */
const MILPA_38X22: string[] = [
  '######################################',
  '#...S..#.........#....P....#.........#',
  '#.####.#.#######.#.###.###.#.#######.#',
  '#.#....#.#.....#...#.....#.#.#.....#.#',
  '#.#.####.#.###.#####.###.#.#.#.###.#.#',
  '#.#....U.#...#.......#U..#...#...#...#',
  '#.######.###.#########.#.#######.###.#',
  '#......#...#.....#.....#.......#..U#.#',
  '######.###.#####.#.###########.###.#.#',
  '#......#...#S....#.#.........#.....#.#',
  '#.######.#.#######.#.#######.#####.#.#',
  '#........#.....C...#.#.....#.......#.E',
  '#.########.#########.#.###.#########.#',
  '#.#......#.........#...#...#.......#.#',
  '#.#.####.#########.#####.###.#####.#.#',
  '#...#..#.#U......#.....#...#.#...#...#',
  '#####..#.#.#####.#####.###.#.#.#.###.#',
  '#......#...#...#.#...#.....#...#...#.#',
  '#.##########.#.#.#.#.###########.###.#',
  '#.#S.........#.....#...........#.....#',
  '#...##########################.......#',
  '######################################'
];

interface SafeLantern {
  tx: number;
  ty: number;
  wx: number;
  wy: number;
  lit: boolean;
  sprite: Phaser.GameObjects.Image;
  halo: Phaser.GameObjects.Image;
}

/**
 * Grid-Based Milpa Ghost:
 * - Patrols verified walkable tile centers (`mazeGrid[ty][tx] === 0`) — ZERO wall clipping or corner getting stuck!
 * - Chases Emiliano when `< 5 tiles` with clear grid line-of-sight (0.45s eye flash telegraph!).
 * - Stuns for 2.2s when hit by Chispa's Light Pulse, then returns smoothly along BFS grid path to its patrol route!
 */
class MilpaGridGhost implements StunnableSpirit {
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  private darkEyes: Phaser.GameObjects.Graphics;
  private mazeGrid: number[][];
  private patrolTiles: Array<[number, number]>;
  private routeIdx = 0;

  private currTile: [number, number];
  private nextTile: [number, number];

  private state: 'patrol' | 'telegraph' | 'chase' | 'stunned' = 'patrol';
  private timer = 0;
  private stunnedUntil = 0;
  private scene: Phaser.Scene;

  constructor(
    scene: Phaser.Scene,
    mazeGrid: number[][],
    patrolTiles: Array<[number, number]>
  ) {
    this.scene = scene;
    this.mazeGrid = mazeGrid;
    this.patrolTiles = this.expandTileLoopToSteps(patrolTiles);
    this.currTile = this.patrolTiles[0];
    this.nextTile = this.patrolTiles[1 % this.patrolTiles.length];

    const wx = this.currTile[0] * 16 + 8;
    const wy = this.currTile[1] * 16 + 8;

    this.sprite = scene.physics.add
      .sprite(wx, wy, 'shadow_stalker', 0)
      .setDepth(DEPTH.ENEMIES);

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setSize(12, 12, false);
    body.setOffset(6, 10);

    this.sprite.anims.play('shadow_stalker_idle', true);
    this.darkEyes = scene.add.graphics().setDepth(DEPTH.LIGHT_GLOW);
  }

  public get x(): number {
    return this.sprite.x;
  }
  public get y(): number {
    return this.sprite.y;
  }
  public get active(): boolean {
    return this.sprite.active;
  }

  public isHarmless(): boolean {
    return this.scene.time.now < this.stunnedUntil;
  }

  public stunFromLightPulse(_fromX: number, _fromY: number, durationMs = 2200): void {
    this.stunnedUntil = this.scene.time.now + durationMs;
    this.state = 'stunned';
    this.sprite.anims.play('shadow_stalker_idle', true);
    this.sprite.setTint(0x93c5fd);
    this.sprite.setAlpha(0.46);
  }

  private expandTileLoopToSteps(corners: Array<[number, number]>): Array<[number, number]> {
    const steps: Array<[number, number]> = [];
    for (let i = 0; i < corners.length; i++) {
      const [x0, y0] = corners[i];
      const [x1, y1] = corners[(i + 1) % corners.length];
      const path = Level3MilpaScene.findGridPath(this.mazeGrid, [x0, y0], [x1, y1]);
      for (let k = 0; k < path.length - 1; k++) {
        steps.push(path[k]);
      }
    }
    return steps.length > 0 ? steps : [corners[0]];
  }

  private hasGridLineOfSight(tx0: number, ty0: number, tx1: number, ty1: number): boolean {
    const dist = Math.hypot(tx1 - tx0, ty1 - ty0);
    if (dist > 5.0) return false; // Strictly < 5 tiles detection radius
    const samples = Math.max(2, Math.ceil(dist * 3));
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const cx = Math.round(tx0 + (tx1 - tx0) * t);
      const cy = Math.round(ty0 + (ty1 - ty0) * t);
      if (this.mazeGrid[cy]?.[cx] !== 0) return false;
    }
    return true;
  }

  public update(delta: number, emiliano: Emiliano): void {
    if (GameState.paused) return;

    const now = this.scene.time.now;
    const pTileX = Math.floor(emiliano.x / 16);
    const pTileY = Math.floor(emiliano.y / 16);
    const gTileX = Math.floor(this.sprite.x / 16);
    const gTileY = Math.floor(this.sprite.y / 16);

    // Faint white/red pupils tracking slightly toward Emiliano in the dark!
    this.darkEyes.clear();
    const pixelDist = Phaser.Math.Distance.Between(this.sprite.x, this.sprite.y, emiliano.x, emiliano.y);
    if (pixelDist < 138 && !this.isHarmless()) {
      const a = Phaser.Math.Clamp(1 - pixelDist / 142, 0.28, 0.95);
      const lx = Math.round(((emiliano.x - this.sprite.x) / Math.max(1, pixelDist)) * 1.5);
      const ly = Math.round(((emiliano.y - this.sprite.y) / Math.max(1, pixelDist)) * 1.2);
      this.darkEyes.fillStyle(this.state === 'telegraph' ? 0xef4444 : 0xffffff, a);
      this.darkEyes.fillRect(Math.round(this.sprite.x - 4 + lx), Math.round(this.sprite.y - 4 + ly), 2, 2);
      this.darkEyes.fillRect(Math.round(this.sprite.x + 2 + lx), Math.round(this.sprite.y - 4 + ly), 2, 2);
    }

    if (now < this.stunnedUntil) {
      this.sprite.setAlpha(0.46);
      const body = this.sprite.body as Phaser.Physics.Arcade.Body;
      body.setVelocity(0, 0);
      return;
    } else if (this.state === 'stunned') {
      this.sprite.setAlpha(1);
      this.sprite.clearTint();
      this.state = 'patrol';
      // Re-route cleanly back to patrol start via BFS on walkable tiles!
      const backPath = Level3MilpaScene.findGridPath(
        this.mazeGrid,
        [gTileX, gTileY],
        this.patrolTiles[this.routeIdx % this.patrolTiles.length]
      );
      if (backPath.length > 1) {
        this.currTile = backPath[0];
        this.nextTile = backPath[1];
      }
    }

    const canSee = this.hasGridLineOfSight(gTileX, gTileY, pTileX, pTileY);

    if (this.state === 'patrol' && canSee) {
      this.state = 'telegraph';
      this.timer = 450; // 0.45s eye-flash warning before chasing!
      this.sprite.anims.play('shadow_stalker_telegraph', true);
      SoundManager.playShadowAlert();
      return;
    }

    if (this.state === 'telegraph') {
      this.timer -= delta;
      if (this.timer <= 0) {
        this.state = 'chase';
        this.sprite.anims.play('shadow_stalker_idle', true);
      }
      return;
    }

    if (this.state === 'chase' && !canSee) {
      // Lost line of sight -> return smoothly along grid to patrol route!
      this.state = 'patrol';
    }

    const speed = this.state === 'chase' ? 68 : 46;
    const targetWX = this.nextTile[0] * 16 + 8;
    const targetWY = this.nextTile[1] * 16 + 8;
    const dx = targetWX - this.sprite.x;
    const dy = targetWY - this.sprite.y;
    const dist = Math.hypot(dx, dy);
    const stepPx = speed * (delta / 1000);

    if (dist <= stepPx + 0.5) {
      this.sprite.setPosition(targetWX, targetWY);
      this.currTile = this.nextTile;

      if (this.state === 'chase') {
        const chasePath = Level3MilpaScene.findGridPath(
          this.mazeGrid,
          this.currTile,
          [pTileX, pTileY]
        );
        if (chasePath.length > 1) {
          this.nextTile = chasePath[1];
        }
      } else {
        const targetPatrol = this.patrolTiles[this.routeIdx % this.patrolTiles.length];
        if (this.currTile[0] === targetPatrol[0] && this.currTile[1] === targetPatrol[1]) {
          this.routeIdx = (this.routeIdx + 1) % this.patrolTiles.length;
          this.nextTile = this.patrolTiles[this.routeIdx];
        } else {
          const rejoin = Level3MilpaScene.findGridPath(this.mazeGrid, this.currTile, targetPatrol);
          this.nextTile = rejoin.length > 1 ? rejoin[1] : this.currTile;
        }
      }
    } else {
      this.sprite.x += (dx / dist) * stepPx;
      this.sprite.y += (dy / dist) * stepPx;
      if (Math.abs(dx) > 0.5) this.sprite.setFlipX(dx < 0);
    }

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.updateFromGameObject();
  }
}

export class Level3MilpaScene extends Phaser.Scene {
  private emiliano!: Emiliano;
  private chispa!: Chispa;
  private photo!: MemoryPhoto;

  private mazeGrid: number[][] = []; // 0 = walkable, 1 = corn wall
  private cornSprites: Phaser.GameObjects.Sprite[] = [];
  private safeLanterns: SafeLantern[] = [];
  private ghosts: MilpaGridGhost[] = [];
  private props: InspectableProp[] = [];
  private checkpoint!: CheckpointCandle;

  private darknessTex!: Phaser.Textures.CanvasTexture;
  private windGraphics!: Phaser.GameObjects.Graphics;

  private windCycleTimer = 14000;
  private windGustActiveTimer = 0;
  private glowTime = 0;

  private exitWorldX = 36 * 16 + 8;
  private exitWorldY = 11 * 16 + 8;
  private transitioning = false;

  constructor() {
    super('Level3MilpaScene');
  }

  /**
   * Exact BFS pathfinder on `mazeGrid` used both for mandatory level validation AND Ghost navigation!
   */
  public static findGridPath(
    grid: number[][],
    start: [number, number],
    goal: [number, number]
  ): Array<[number, number]> {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const key = (x: number, y: number) => `${x},${y}`;
    const queue: Array<[number, number]> = [start];
    const parent = new Map<string, [number, number] | null>();
    parent.set(key(start[0], start[1]), null);

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];

    while (queue.length > 0) {
      const [cx, cy] = queue.shift()!;
      if (cx === goal[0] && cy === goal[1]) {
        const path: Array<[number, number]> = [];
        let cur: [number, number] | null = [cx, cy];
        while (cur) {
          path.push(cur);
          cur = parent.get(key(cur[0], cur[1])) ?? null;
        }
        return path.reverse();
      }
      for (const [dx, dy] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && grid[ny][nx] === 0) {
          const k = key(nx, ny);
          if (!parent.has(k)) {
            parent.set(k, [cx, cy]);
            queue.push([nx, ny]);
          }
        }
      }
    }
    return [];
  }

  public create(): void {
    const keepCp = GameState.mode === 'sereno' && GameState.checkpoint?.level === 3;
    GameState.prepareForLevel(3, keepCp);
    GameState.setHeartsVisible(true);
    UIOverlay.setHudVisible(true);

    this.mazeGrid = [];
    this.cornSprites = [];
    this.safeLanterns = [];
    this.ghosts = [];
    this.props = [];
    this.windCycleTimer = 14000;
    this.windGustActiveTimer = 0;
    this.transitioning = false;

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.tweens.killAll();
      this.time.removeAllEvents();
    });

    const cols = 38;
    const rows = 22;
    const worldW = cols * 16;
    const worldH = rows * 16;

    LevelBuilder.configureWorldBounds(this, worldW, worldH, false);
    LevelBuilder.setupF1Debug(this);

    this.cameras.main.setBackgroundColor('#17111f');
    this.cameras.main.fadeIn(450, 0, 0, 0);

    SoundManager.setTension(0.4);
    SoundManager.playMusic('level3');

    const walls = this.physics.add.staticGroup();
    const spawnTile: [number, number] = [2, 11];
    let exitTile: [number, number] = [36, 11];
    let cpTile: [number, number] = [15, 11];
    let firstScarecrow: [number, number] | null = null;
    const occupiedTiles = new Set<string>();
    const tileKey = (tx: number, ty: number) => `${tx},${ty}`;
    occupiedTiles.add(tileKey(spawnTile[0], spawnTile[1]));

    for (let r = 0; r < rows; r++) {
      this.mazeGrid[r] = [];
      const rowStr = MILPA_38X22[r];
      for (let c = 0; c < cols; c++) {
        const ch = rowStr[c] ?? '#';
        const wx = c * 16;
        const wy = r * 16;

        this.add
          .image(wx + 8, wy + 8, 'tile_milpa_dirt', (r + c) % 3 === 0 ? 1 : 0)
          .setDepth(DEPTH.SKY + 1);

        if (ch === '#') {
          this.mazeGrid[r][c] = 1;
          // Exact 16x16 origin(0,0) StaticBody + animated corn visual!
          const wallZone = this.add.zone(wx, wy, 16, 16).setOrigin(0, 0);
          this.physics.add.existing(wallZone, true);
          const body = wallZone.body as Phaser.Physics.Arcade.StaticBody;
          body.setSize(16, 16, false);
          body.setOffset(0, 0);
          body.position.set(wx, wy);
          body.updateFromGameObject();
          walls.add(wallZone);

          const corn = this.add
            .sprite(wx + 8, wy + 8, 'tile_milpa_corn', 0)
            .setDepth(DEPTH.PLATFORMS);
          corn.anims.play('milpa_corn_sway', true);
          this.cornSprites.push(corn);
        } else {
          this.mazeGrid[r][c] = 0;
          if (ch === 'U') {
            occupiedTiles.add(tileKey(c, r));
            const halo = this.add
              .image(wx + 8, wy + 8, 'warm_glow_circle')
              .setBlendMode(Phaser.BlendModes.ADD)
              .setScale(0.95)
              .setDepth(DEPTH.LIGHT_GLOW)
              .setVisible(false);
            const sp = this.add
              .image(wx + 8, wy + 8, 'pumpkin_lantern', 0)
              .setDepth(DEPTH.INTERACTABLES);
            this.safeLanterns.push({ tx: c, ty: r, wx: wx + 8, wy: wy + 8, lit: false, sprite: sp, halo });
          } else if (ch === 'S') {
            occupiedTiles.add(tileKey(c, r));
            if (!firstScarecrow) firstScarecrow = [c, r];
            else this.add.image(wx + 8, wy + 4, 'prop_scarecrow').setDepth(DEPTH.INTERACTABLES);
          } else if (ch === 'C') {
            cpTile = [c, r];
            occupiedTiles.add(tileKey(c, r));
          } else if (ch === 'E') {
            exitTile = [c, r];
            occupiedTiles.add(tileKey(c, r));
          }
        }
      }
    }

    // Reserve inspectable jicara prop tile as well
    occupiedTiles.add(tileKey(cpTile[0] - 2, cpTile[1]));

    this.exitWorldX = exitTile[0] * 16 + 8;
    this.exitWorldY = exitTile[1] * 16 + 8;

    const exitCandle = this.add
      .sprite(this.exitWorldX, this.exitWorldY - 6, 'candle_prop', 1)
      .setDepth(DEPTH.INTERACTABLES);
    exitCandle.play('candle_flame_loop');

    if (firstScarecrow) {
      this.props.push(
        new InspectableProp(
          this,
          firstScarecrow[0] * 16 + 8,
          firstScarecrow[1] * 16 + 4,
          'prop_scarecrow',
          'Espantapájaros con sombrero viejo',
          'Tiene el sombrero de palma de la abuelita… decía que cuidaba la milpa cantándole al viento.'
        )
      );
    }
    this.props.push(
      new InspectableProp(
        this,
        (cpTile[0] - 2) * 16 + 8,
        cpTile[1] * 16 + 8,
        'prop_taza',
        'Jícara pintada en el cruce',
        'Con esta jícara bebíamos agua fresca bajo la sombra del maíz después de caminar.'
      )
    );

    this.checkpoint = new CheckpointCandle(
      this,
      cpTile[0] * 16 + 8,
      cpTile[1] * 16 + 8,
      'Cuando el viento apague el camino, confía en la chispa que camina contigo.'
    );

    // 5 Grid-Based Wandering Ghosts (every waypoint verified walkable `mazeGrid[ty][tx] === 0`!)
    const ghostRoutes: Array<Array<[number, number]>> = [
      [[1, 11], [8, 11]],
      [[9, 1], [16, 1], [14, 3], [10, 3]],
      [[15, 5], [20, 5], [20, 3], [24, 3]],
      [[10, 13], [18, 13]],
      [[28, 1], [36, 1], [36, 5], [34, 5]]
    ];

    for (const route of ghostRoutes) {
      for (const [gx, gy] of route) {
        if (this.mazeGrid[gy]?.[gx] !== 0) {
          throw new Error(`[Level3MilpaScene] Ghost waypoint (${gx},${gy}) is inside a wall!`);
        }
        occupiedTiles.add(tileKey(gx, gy));
      }
      this.ghosts.push(new MilpaGridGhost(this, this.mazeGrid, route));
    }

    // RANDOMIZED RIGHT-HALF PHOTO 3 SPAWN:
    // Collect all walkable tiles strictly in the right half (`tx >= Math.floor(cols / 2)` = 19),
    // Manhattan distance >= 3 from Exit, non-overlapping with lanterns/scarecrows/props/checkpoint/ghost spawns,
    // and 100% BFS-reachable from Emiliano's spawn (and able to reach Exit)!
    const rightHalfMinCol = Math.floor(cols / 2);
    const validPhotoCandidates: Array<[number, number]> = [];
    for (let ty = 1; ty < rows - 1; ty++) {
      for (let tx = rightHalfMinCol; tx < cols; tx++) {
        if (this.mazeGrid[ty]?.[tx] !== 0) continue;
        const manhattanExit = Math.abs(tx - exitTile[0]) + Math.abs(ty - exitTile[1]);
        if (manhattanExit < 3) continue;
        if (occupiedTiles.has(tileKey(tx, ty))) continue;

        const pathFromSpawn = Level3MilpaScene.findGridPath(this.mazeGrid, spawnTile, [tx, ty]);
        if (pathFromSpawn.length === 0) continue;
        const pathToExitCheck = Level3MilpaScene.findGridPath(this.mazeGrid, [tx, ty], exitTile);
        if (pathToExitCheck.length === 0) continue;

        validPhotoCandidates.push([tx, ty]);
      }
    }

    if (validPhotoCandidates.length === 0) {
      throw new Error('[Level3MilpaScene] Zero valid right-half candidates found for Photo 3!');
    }

    const photoTile =
      validPhotoCandidates[Math.floor(Math.random() * validPhotoCandidates.length)];
    document
      .getElementById('ui-overlay')
      ?.setAttribute('data-l3-photo-tile', `${photoTile[0]},${photoTile[1]}`);

    this.photo = new MemoryPhoto(this, photoTile[0] * 16 + 8, photoTile[1] * 16 + 8, 3);

    const startX = keepCp && GameState.checkpoint ? GameState.checkpoint.x : spawnTile[0] * 16 + 8;
    const startY = keepCp && GameState.checkpoint ? GameState.checkpoint.y : spawnTile[1] * 16 + 4;
    if (keepCp) this.checkpoint.ignite(this, true);

    this.emiliano = new Emiliano(this, startX, startY, 'topdown');
    this.emiliano.surfaceType = 'dirt';
    this.chispa = new Chispa(this, startX - 12, startY - 8, this.emiliano, true);

    this.physics.add.collider(this.emiliano, walls);
    this.cameras.main.startFollow(this.emiliano, true, 0.16, 0.16);

    if (this.textures.exists('milpa_darkness_480')) {
      this.textures.remove('milpa_darkness_480');
    }
    this.darknessTex = this.textures.createCanvas('milpa_darkness_480', 480, 270)!;
    this.add
      .image(0, 0, 'milpa_darkness_480')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH.DARKNESS);

    this.windGraphics = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.DARKNESS + 1);

    this.time.delayedCall(400, () => {
      GameState.showAbuelitaQuote(
        'Aunque el camino parezca confuso y haya atajos, tu corazón sabe a dónde ir.'
      );
    });
  }

  private isTileBlockedAt = (worldX: number, worldY: number): boolean => {
    const c = Math.floor(worldX / 16);
    const r = Math.floor(worldY / 16);
    if (r < 0 || r >= 22 || c < 0 || c >= 38) return true;
    return this.mazeGrid[r]?.[c] === 1;
  };

  private updateWindGusts(delta: number): void {
    if (GameState.paused) return;

    if (this.windGustActiveTimer > 0) {
      this.windGustActiveTimer = Math.max(0, this.windGustActiveTimer - delta);
      this.windGraphics.clear();
      this.windGraphics.lineStyle(1, 0xcbd5e1, 0.28);
      const offset = (this.glowTime * 260) % 480;
      for (let i = 0; i < 9; i++) {
        const wx = (480 - offset + i * 62) % 480;
        const wy = (i * 31 + 18) % 260;
        this.windGraphics.lineBetween(wx, wy, wx - 28, wy + 8);
      }
      if (this.windGustActiveTimer <= 0) {
        this.windGraphics.clear();
        for (const c of this.cornSprites) c.anims.play('milpa_corn_sway', true);
      }
    } else {
      this.windCycleTimer -= delta;
      if (this.windCycleTimer <= 0) {
        this.windCycleTimer = 14000; // Periodic cold gust every 14s!
        this.windGustActiveTimer = 4200;
        SoundManager.playWindGust();
        for (const c of this.cornSprites) c.anims.play('milpa_corn_gust', true);
      }
    }
  }

  private renderRadialLight(): void {
    const ctx = this.darknessTex.getContext();
    const cam = this.cameras.main;

    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, 480, 270);
    ctx.fillStyle = 'rgba(6, 7, 15, 0.91)';
    ctx.fillRect(0, 0, 480, 270);

    ctx.globalCompositeOperation = 'destination-out';

    const punchLight = (wx: number, wy: number, radius: number) => {
      const sx = Math.round(wx - cam.scrollX);
      const sy = Math.round(wy - cam.scrollY);
      if (sx < -radius * 1.5 || sx > 480 + radius * 1.5 || sy < -radius * 1.5 || sy > 270 + radius * 1.5) {
        return;
      }
      const steps: Array<[number, number]> = [
        [radius * 1.32, 0.24],
        [radius * 1.12, 0.48],
        [radius * 0.9, 0.76],
        [radius * 0.68, 1.0]
      ];
      for (const [r, a] of steps) {
        ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(2, Math.round(r)), 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const windShrink = this.windGustActiveTimer > 0 ? 0.58 : 1.0;
    const pulseBonus = this.chispa.getLightRadiusBonus();
    const wobble = Math.sin(this.glowTime * 2) * 2;

    punchLight(this.emiliano.x, this.emiliano.y, 58 * windShrink + pulseBonus + wobble);
    punchLight(this.chispa.x, this.chispa.y, 34 * windShrink + pulseBonus * 0.7);

    // Lit Safe-Haven Lanterns & Checkpoint stay bright even during wind gusts!
    for (const l of this.safeLanterns) {
      if (l.lit) {
        punchLight(l.wx, l.wy, 54 + wobble * 0.5);
      }
    }
    if (this.checkpoint.lit) {
      punchLight(this.checkpoint.x, this.checkpoint.y, 50);
    }
    punchLight(this.exitWorldX, this.exitWorldY, this.photo.collected ? 58 : 30);

    this.darknessTex.refresh();
  }

  public update(_time: number, rawDelta: number): void {
    if (this.transitioning) return;
    const delta = Math.min(rawDelta, 33);

    this.glowTime += delta * 0.004;
    this.updateWindGusts(delta);

    if (this.emiliano.isPulseJustPressed()) {
      const targetPos = !this.photo.collected
        ? { x: this.photo.x, y: this.photo.y }
        : { x: this.exitWorldX, y: this.exitWorldY };
      this.chispa.tryTriggerLightPulse(this.ghosts, targetPos);
    }

    this.emiliano.update(delta, this.isTileBlockedAt);
    this.chispa.update(delta);
    this.checkpoint.update(delta, this.emiliano);

    // Check the 4 Ignitable Safe-Haven Lanterns & Memory Props
    let prompt: { x: number; y: number; label: string } | null = null;
    for (const l of this.safeLanterns) {
      if (!l.lit && Phaser.Math.Distance.Between(this.emiliano.x, this.emiliano.y, l.wx, l.wy) < 26) {
        prompt = { x: l.wx, y: l.wy - 14, label: '[Espacio / E] Encender farol' };
        if (this.emiliano.isInteractJustPressed()) {
          l.lit = true;
          l.sprite.setFrame(1);
          l.halo.setVisible(true);
          SoundManager.playCandleLight();
        }
      }
    }

    for (const p of this.props) {
      const pr = p.checkInteraction(this.emiliano);
      if (pr && !prompt) prompt = pr;
    }

    const distExit = Phaser.Math.Distance.Between(
      this.emiliano.x,
      this.emiliano.y,
      this.exitWorldX,
      this.exitWorldY
    );
    if (distExit < 22) {
      if (this.photo.collected) {
        this.transitioning = true;
        this.emiliano.controlsLocked = true;
        UIOverlay.hideWorldPrompt();
        SoundManager.playUiConfirm();
        this.cameras.main.fadeOut(420, 0, 0, 0);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
          this.scene.start('MemoryRevealScene', {
            photoNumber: 3,
            nextScene: 'Level4RiverScene'
          });
        });
        return;
      } else {
        prompt = {
          x: this.exitWorldX,
          y: this.exitWorldY - 18,
          label: 'Encuentra primero la 3ra Fotografía en la milpa'
        };
      }
    }

    if (prompt) UIOverlay.showWorldPrompt(this, prompt.x, prompt.y, prompt.label);
    else UIOverlay.hideWorldPrompt();

    for (const g of this.ghosts) {
      g.update(delta, this.emiliano);
      if (!g.isHarmless() && this.physics.overlap(this.emiliano, g.sprite)) {
        if (this.emiliano.takeHitAndKnockback(g.x, g.y)) {
          const rem = GameState.loseLife();
          if (rem <= 0) {
            this.transitioning = true;
            this.emiliano.controlsLocked = true;
            UIOverlay.showBanner('La penumbra de la milpa te envolvió… confía en tu luz interior.');
            this.time.delayedCall(1450, () => {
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
          GameState.showAbuelitaQuote(
            'Ya tienes el recuerdo en tus manos, mijo… sigue la luz hacia la salida del este.'
          );
        });
      }
    }

    this.renderRadialLight();
  }
}
