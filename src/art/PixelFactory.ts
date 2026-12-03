import Phaser from 'phaser';
import { ColorMap, PaletteSystem } from './PaletteSystem';
import {
  buildAllChispaFrames,
  buildAllEmilianoFrames,
  buildChispaShootingStarFrames,
  buildMemoryPhotoFrames,
  buildShadowArchetypeFrames,
  ShadowSpriteArchetype
} from './SpriteData';

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

export class PixelFactory {
  public static bayerThreshold(x: number, y: number): number {
    return (BAYER_4X4[y & 3][x & 3] + 0.5) / 16;
  }

  public static drawDitheredGradient(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    stops: string[]
  ): void {
    const segs = stops.length - 1;
    for (let py = 0; py < h; py++) {
      const pos = (py / Math.max(1, h - 1)) * segs;
      const idx = Math.min(segs - 1, Math.floor(pos));
      const frac = pos - idx;
      const colA = stops[idx];
      const colB = stops[idx + 1];
      for (let px = 0; px < w; px++) {
        ctx.fillStyle = frac > this.bayerThreshold(px, py) ? colB : colA;
        ctx.fillRect(x + px, y + py, 1, 1);
      }
    }
  }

  public static createSpritesheetFromMatrices(
    scene: Phaser.Scene,
    key: string,
    frames: string[][],
    palette: ColorMap,
    frameW: number,
    frameH: number
  ): void {
    if (scene.textures.exists(key)) {
      scene.textures.remove(key);
    }

    const totalW = frameW * frames.length;
    const canvas = document.createElement('canvas');
    canvas.width = totalW;
    canvas.height = frameH;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, totalW, frameH);

    frames.forEach((rows, idx) => {
      const ox = idx * frameW;
      for (let y = 0; y < frameH; y++) {
        const row = (rows[y] ?? '').padEnd(frameW, '.').slice(0, frameW);
        for (let x = 0; x < frameW; x++) {
          const ch = row[x];
          if (ch === '.' || ch === ' ') continue;
          const col = palette[ch];
          if (!col) continue;
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, y, 1, 1);
        }
      }
    });

    scene.textures.addSpriteSheet(key, canvas as unknown as HTMLImageElement, {
      frameWidth: frameW,
      frameHeight: frameH
    });
  }

  public static generateAllAssets(scene: Phaser.Scene): void {
    const emilianoFrames = buildAllEmilianoFrames();
    for (let stage = 0; stage <= 5; stage++) {
      const key = `emiliano_stage_${stage}`;
      this.createSpritesheetFromMatrices(
        scene,
        key,
        emilianoFrames,
        PaletteSystem.getEmilianoPalette(stage),
        24,
        32
      );
      this.registerEmilianoAnims(scene, stage, key);
    }

    const chispaFrames = buildAllChispaFrames();
    for (let stage = 0; stage <= 5; stage++) {
      const key = `chispa_stage_${stage}`;
      this.createSpritesheetFromMatrices(
        scene,
        key,
        chispaFrames,
        PaletteSystem.getChispaPalette(stage),
        24,
        24
      );
      const animKey = `chispa_${stage}_flap`;
      if (!scene.anims.exists(animKey)) {
        scene.anims.create({
          key: animKey,
          frames: scene.anims.generateFrameNumbers(key, { start: 0, end: 7 }),
          frameRate: 12,
          repeat: -1
        });
      }
    }

    this.createSpritesheetFromMatrices(
      scene,
      'chispa_star',
      buildChispaShootingStarFrames(),
      {
        W: '#FFFFFF',
        Y: '#FEF08A',
        O: '#F97316',
        R: '#EF4444',
        P: '#A855F7',
        B: '#38BDF8',
        C: '#4ADE80'
      },
      36,
      20
    );
    if (!scene.anims.exists('chispa_star_fly')) {
      scene.anims.create({
        key: 'chispa_star_fly',
        frames: scene.anims.generateFrameNumbers('chispa_star', { start: 0, end: 2 }),
        frameRate: 14,
        repeat: -1
      });
    }

    const shadowTypes: ShadowSpriteArchetype[] = ['patrol', 'stalker', 'watcher'];
    const shadowPal: ColorMap = {
      s: '#4c3d75',
      m: '#271e42',
      D: '#100c1c',
      W: '#FFFFFF',
      R: '#EF4444'
    };
    for (const st of shadowTypes) {
      const key = `shadow_${st}`;
      this.createSpritesheetFromMatrices(
        scene,
        key,
        buildShadowArchetypeFrames(st),
        shadowPal,
        24,
        28
      );
      if (!scene.anims.exists(`${key}_idle`)) {
        scene.anims.create({
          key: `${key}_idle`,
          frames: scene.anims.generateFrameNumbers(key, { start: 0, end: 5 }),
          frameRate: 9,
          repeat: -1
        });
      }
      if (!scene.anims.exists(`${key}_telegraph`)) {
        scene.anims.create({
          key: `${key}_telegraph`,
          frames: scene.anims.generateFrameNumbers(key, { start: 6, end: 7 }),
          frameRate: 15,
          repeat: -1
        });
      }
    }

    this.createSpritesheetFromMatrices(
      scene,
      'memory_photo',
      buildMemoryPhotoFrames(),
      {
        G: '#FDE047',
        O: '#5c4033',
        F: '#f7eed7',
        B: '#36251d',
        H: '#dfd1c2',
        S: '#cfa37e',
        R: '#8f5d46'
      },
      18,
      20
    );
    if (!scene.anims.exists('memory_photo_float')) {
      scene.anims.create({
        key: 'memory_photo_float',
        frames: scene.anims.generateFrameNumbers('memory_photo', { start: 0, end: 3 }),
        frameRate: 5,
        repeat: -1
      });
    }

    this.generateTilesAndLogs(scene);
    this.generateCandlesAndProps(scene);
    this.generateParticlesAndGlows(scene);
    this.generateOfrenda(scene);

    this.validateRequiredTextures(scene);
  }

  public static validateRequiredTextures(scene: Phaser.Scene): void {
    const required = [
      'emiliano_stage_0',
      'emiliano_stage_5',
      'chispa_stage_0',
      'chispa_stage_5',
      'chispa_star',
      'shadow_patrol',
      'shadow_stalker',
      'shadow_watcher',
      'memory_photo',
      'fragile_plank',
      'tile_milpa_dirt',
      'tile_milpa_corn',
      'tile_lavender_bank',
      'tile_tear_water',
      'river_log_sturdy',
      'river_log_mossy',
      'river_log_short',
      'river_log_mossy_short',
      'candle_prop',
      'pumpkin_lantern',
      'prop_scarecrow',
      'prop_taza',
      'prop_rebozo',
      'prop_canasta',
      'prop_panuelo',
      'prop_pan_muerto',
      'papel_purple',
      'papel_orange',
      'papel_pink',
      'papel_cyan',
      'papel_yellow',
      'pixel_spark',
      'pixel_dot',
      'dust_puff',
      'cempasuchil_petal',
      'warm_glow_circle',
      'ofrenda_altar',
      'portrait_color_1',
      'portrait_color_5',
      'portrait_sepia_1',
      'portrait_sepia_5'
    ];

    for (const key of required) {
      if (!scene.textures.exists(key)) {
        throw new Error(`[PixelFactory] Missing required texture: ${key}`);
      }
      const tex = scene.textures.get(key);
      const src = tex.getSourceImage() as { width?: number };
      if (!src || !src.width || src.width <= 0) {
        throw new Error(`[PixelFactory] Invalid 0-width texture: ${key}`);
      }
    }
  }

  private static registerEmilianoAnims(scene: Phaser.Scene, stage: number, texKey: string): void {
    const defs: Array<{ suffix: string; start: number; end: number; rate: number; repeat: number }> = [
      { suffix: 'idle', start: 0, end: 3, rate: 5, repeat: -1 },
      { suffix: 'run', start: 4, end: 11, rate: 14, repeat: -1 }, // 8 fluid run frames!
      { suffix: 'jump_up', start: 12, end: 13, rate: 8, repeat: -1 },
      { suffix: 'fall', start: 14, end: 15, rate: 8, repeat: -1 },
      { suffix: 'dash', start: 16, end: 17, rate: 12, repeat: -1 },
      { suffix: 'hurt', start: 18, end: 19, rate: 10, repeat: -1 },
      { suffix: 'td_down', start: 20, end: 23, rate: 9, repeat: -1 },
      { suffix: 'td_up', start: 24, end: 27, rate: 9, repeat: -1 },
      { suffix: 'td_right', start: 28, end: 31, rate: 10, repeat: -1 },
      { suffix: 'td_left', start: 32, end: 35, rate: 10, repeat: -1 }
    ];
    for (const d of defs) {
      const k = `emiliano_${stage}_${d.suffix}`;
      if (!scene.anims.exists(k)) {
        scene.anims.create({
          key: k,
          frames: scene.anims.generateFrameNumbers(texKey, { start: d.start, end: d.end }),
          frameRate: d.rate,
          repeat: d.repeat
        });
      }
    }
  }

  private static generateTilesAndLogs(scene: Phaser.Scene): void {
    // Fragile wooden platform (48x10, 5-tone wood + warm rim highlight)
    if (!scene.textures.exists('fragile_plank')) {
      const ramp = PaletteSystem.MATERIALS.wetWood;
      const canvas = document.createElement('canvas');
      canvas.width = 96;
      canvas.height = 10;
      const ctx = canvas.getContext('2d')!;
      for (let f = 0; f < 2; f++) {
        const ox = f * 48;
        ctx.fillStyle = ramp.deepShadow;
        ctx.fillRect(ox, 0, 48, 10);
        ctx.fillStyle = ramp.highlight;
        ctx.fillRect(ox + 1, 1, 46, 2);
        ctx.fillStyle = ramp.light;
        ctx.fillRect(ox + 1, 3, 46, 2);
        ctx.fillStyle = ramp.mid;
        ctx.fillRect(ox + 1, 5, 46, 2);
        ctx.fillStyle = ramp.shadow;
        ctx.fillRect(ox + 1, 7, 46, 2);
        ctx.fillStyle = '#1e1b2e';
        ctx.fillRect(ox + 6, 1, 2, 8);
        ctx.fillRect(ox + 40, 1, 2, 8);
        if (f === 1) {
          ctx.fillStyle = '#09070f';
          ctx.fillRect(ox + 21, 0, 2, 6);
          ctx.fillRect(ox + 23, 4, 2, 6);
        }
      }
      scene.textures.addSpriteSheet('fragile_plank', canvas as unknown as HTMLImageElement, {
        frameWidth: 48,
        frameHeight: 10
      });
    }

    // Milpa Dirt (16x16)
    if (!scene.textures.exists('tile_milpa_dirt')) {
      const ramp = PaletteSystem.MATERIALS.milpaDirt;
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 16;
      const ctx = canvas.getContext('2d')!;
      for (let v = 0; v < 2; v++) {
        const ox = v * 16;
        ctx.fillStyle = ramp.shadow;
        ctx.fillRect(ox, 0, 16, 16);
        ctx.fillStyle = ramp.mid;
        ctx.fillRect(ox + 2, 2, 5, 4);
        ctx.fillRect(ox + 9, 8, 5, 5);
        if (v === 1) {
          ctx.fillStyle = ramp.highlight;
          ctx.fillRect(ox + 4, 11, 2, 1);
          ctx.fillRect(ox + 12, 3, 2, 1);
        }
      }
      scene.textures.addSpriteSheet('tile_milpa_dirt', canvas as unknown as HTMLImageElement, {
        frameWidth: 16,
        frameHeight: 16
      });
    }

    // Milpa Corn Wall with lush arching leaves & visible golden corn cobs (mazorcas)!
    if (!scene.textures.exists('tile_milpa_corn')) {
      const ramp = PaletteSystem.MATERIALS.milpaCorn;
      const canvas = document.createElement('canvas');
      canvas.width = 48;
      canvas.height = 16;
      const ctx = canvas.getContext('2d')!;
      for (let f = 0; f < 3; f++) {
        const ox = f * 16;
        const bend = f;
        ctx.fillStyle = ramp.deepShadow;
        ctx.fillRect(ox, 0, 16, 16);
        for (const sx of [2, 7, 12]) {
          // Stalk & broad arching leaves
          ctx.fillStyle = ramp.shadow;
          ctx.fillRect(ox + sx, 4, 2, 12);
          ctx.fillStyle = ramp.mid;
          ctx.fillRect(ox + sx - 1 + bend, 3, 4, 9);
          ctx.fillStyle = ramp.light;
          ctx.fillRect(ox + sx - 1 + bend, 2, 3, 4);
          // Tassel
          ctx.fillStyle = ramp.highlight;
          ctx.fillRect(ox + sx + bend, 0, 2, 2);
          // Visible golden mazorca (corn cob) peeking from husk!
          ctx.fillStyle = '#eab308';
          ctx.fillRect(ox + sx + 1, 7, 2, 4);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(ox + sx + 1, 7, 1, 3);
        }
      }
      scene.textures.addSpriteSheet('tile_milpa_corn', canvas as unknown as HTMLImageElement, {
        frameWidth: 16,
        frameHeight: 16
      });
      if (!scene.anims.exists('milpa_corn_sway')) {
        scene.anims.create({
          key: 'milpa_corn_sway',
          frames: scene.anims.generateFrameNumbers('tile_milpa_corn', { start: 0, end: 1 }),
          frameRate: 2.5,
          repeat: -1
        });
      }
      if (!scene.anims.exists('milpa_corn_gust')) {
        scene.anims.create({
          key: 'milpa_corn_gust',
          frames: scene.anims.generateFrameNumbers('tile_milpa_corn', { start: 1, end: 2 }),
          frameRate: 9,
          repeat: -1
        });
      }
    }

    // River Grass Bank (16x16, 5-tone rim grass + lavender)
    if (!scene.textures.exists('tile_lavender_bank')) {
      const ramp = PaletteSystem.MATERIALS.lavenderGrass;
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 16;
      const ctx = canvas.getContext('2d')!;
      for (let v = 0; v < 2; v++) {
        const ox = v * 16;
        ctx.fillStyle = ramp.shadow;
        ctx.fillRect(ox, 0, 16, 16);
        ctx.fillStyle = ramp.mid;
        ctx.fillRect(ox + 1, 2, 6, 5);
        ctx.fillRect(ox + 8, 9, 6, 5);
        ctx.fillStyle = ramp.light;
        ctx.fillRect(ox + 2, 3, 3, 2);
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(ox + 4, 1, 2, 4);
        ctx.fillRect(ox + 12, 7, 2, 4);
        ctx.fillStyle = '#f3e8ff';
        ctx.fillRect(ox + 4, 1, 1, 1);
        if (v === 1) {
          ctx.fillStyle = '#fde047';
          ctx.fillRect(ox + 9, 3, 2, 2);
        }
      }
      scene.textures.addSpriteSheet('tile_lavender_bank', canvas as unknown as HTMLImageElement, {
        frameWidth: 16,
        frameHeight: 16
      });
    }

    // Tear Water with sapphire/cerulean depth, fluid wave crests & tear glints (16x16, 4 frames)
    if (!scene.textures.exists('tile_tear_water')) {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 16;
      const ctx = canvas.getContext('2d')!;
      for (let f = 0; f < 4; f++) {
        const ox = f * 16;
        ctx.fillStyle = '#0a2547';
        ctx.fillRect(ox, 0, 16, 16);
        // Cerulean dithered sub-bands
        ctx.fillStyle = '#0e3a6e';
        ctx.fillRect(ox, 2, 16, 5);
        ctx.fillRect(ox, 10, 16, 4);
        for (let y = 1; y < 16; y += 4) {
          const shift = (f * 4 + y * 3) % 16;
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(ox + shift, y, 9, 2);
          if (shift + 9 > 16) ctx.fillRect(ox, y, shift + 9 - 16, 2);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(ox + ((shift + 2) % 16), y, 5, 1);
        }
        const sx = (f * 4 + 3) % 16;
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(ox + sx, 4, 4, 1);
        ctx.fillRect(ox + ((sx + 8) % 16), 12, 4, 1);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox + ((sx + 1) % 16), 4, 2, 1);
        ctx.fillRect(ox + ((sx + 9) % 16), 12, 1, 1);
      }
      scene.textures.addSpriteSheet('tile_tear_water', canvas as unknown as HTMLImageElement, {
        frameWidth: 16,
        frameHeight: 16
      });
      if (!scene.anims.exists('tear_water_flow')) {
        scene.anims.create({
          key: 'tear_water_flow',
          frames: scene.anims.generateFrameNumbers('tile_tear_water', { start: 0, end: 3 }),
          frameRate: 6,
          repeat: -1
        });
      }
    }

    // Helper for Hi-Bit Sturdy Logs (bark grain, wood knots, wet top sheen, sawn end rings & wake foam)
    const buildDetailedSturdyLog = (key: string, w: number) => {
      if (scene.textures.exists(key)) return;
      const tex = scene.textures.createCanvas(key, w, 15)!;
      const ctx = tex.getContext();
      // Animated-look white & sky-blue water wake hugging the log
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(0, 4, w, 9);
      ctx.fillStyle = '#f0f9ff';
      ctx.fillRect(1, 2, w - 2, 12);

      // Sel-out bark contour
      ctx.fillStyle = '#1c0f0a';
      ctx.fillRect(2, 1, w - 4, 12);
      // Bark shadow & midtone body
      ctx.fillStyle = '#452215';
      ctx.fillRect(3, 2, w - 6, 10);
      ctx.fillStyle = '#6b3620';
      ctx.fillRect(3, 2, w - 9, 7);
      // Wet specular moonlight highlight along upper ridge
      ctx.fillStyle = '#b06d46';
      ctx.fillRect(4, 2, w - 12, 2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(6, 2, Math.floor(w * 0.45), 1);

      // Bark grain ridges & dark wood knot!
      ctx.fillStyle = '#2b140c';
      ctx.fillRect(8, 6, Math.floor(w * 0.28), 1);
      ctx.fillRect(Math.floor(w * 0.48), 8, Math.floor(w * 0.28), 1);
      const kx = Math.floor(w * 0.42);
      ctx.fillRect(kx, 5, 4, 3);
      ctx.fillStyle = '#8c4b2d';
      ctx.fillRect(kx + 1, 6, 2, 1);

      // Sawn timber right end showing concentric wood rings!
      ctx.fillStyle = '#9a6340';
      ctx.fillRect(w - 7, 2, 4, 10);
      ctx.fillStyle = '#eab68c';
      ctx.fillRect(w - 6, 3, 3, 8);
      ctx.fillStyle = '#783f22';
      ctx.fillRect(w - 5, 5, 2, 4);
      ctx.fillStyle = '#f8dfc2';
      ctx.fillRect(w - 5, 6, 1, 2);

      // Bright white foam droplets along waterline
      ctx.fillStyle = '#ffffff';
      for (let fx = 4; fx < w - 5; fx += 10) {
        ctx.fillRect(fx, 13, 4, 1);
        ctx.fillRect(fx + 3, 0, 3, 1);
      }
      tex.refresh();
    };

    buildDetailedSturdyLog('river_log_sturdy', 64);
    buildDetailedSturdyLog('river_log_short', 44);

    // Helper for Hi-Bit Unstable Mossy Logs (distinctive teal-emerald moss + end rings + vivid bubbles)
    const buildDetailedMossyLog = (key: string, w: number) => {
      if (scene.textures.exists(key)) return;
      const canvas = document.createElement('canvas');
      canvas.width = w * 3;
      canvas.height = 15;
      const ctx = canvas.getContext('2d')!;

      // Frame 0: Intact log draped in distinctive teal-emerald moss!
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(1, 2, w - 2, 12);
      ctx.fillStyle = '#0d2624';
      ctx.fillRect(2, 1, w - 4, 12);
      ctx.fillStyle = '#2d3b2f';
      ctx.fillRect(3, 2, w - 6, 10);
      // Sawn damp end rings
      ctx.fillStyle = '#94a38b';
      ctx.fillRect(w - 6, 3, 3, 8);
      ctx.fillStyle = '#3f4f3c';
      ctx.fillRect(w - 5, 5, 2, 4);
      // Lush teal-emerald moss cushions
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(4, 2, Math.floor(w * 0.36), 5);
      ctx.fillRect(Math.floor(w * 0.46), 2, Math.floor(w * 0.34), 5);
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(5, 2, Math.floor(w * 0.28), 3);
      ctx.fillRect(Math.floor(w * 0.48), 2, Math.floor(w * 0.26), 3);
      ctx.fillStyle = '#ccfbf1';
      ctx.fillRect(7, 2, 6, 1);

      // Frame 1: Sinking warning with unmistakable bright white/cyan foam bubbles!
      const ox1 = w;
      ctx.fillStyle = '#073654';
      ctx.fillRect(ox1, 1, w, 13);
      ctx.fillStyle = '#115e59';
      ctx.fillRect(ox1 + 3, 3, w - 6, 8);
      ctx.fillStyle = '#5eead4';
      ctx.fillRect(ox1 + 6, 3, Math.floor(w * 0.3), 3);
      ctx.fillRect(ox1 + Math.floor(w * 0.5), 3, Math.floor(w * 0.28), 3);
      for (let bx = ox1 + 3; bx < ox1 + w - 4; bx += 8) {
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(bx - 1, 0, 5, 3);
        ctx.fillRect(bx, 11, 5, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx, 1, 3, 2);
        ctx.fillRect(bx + 1, 12, 3, 2);
      }

      // Frame 2: Submerged concentric water rings
      const ox2 = w * 2;
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ox2 + 5, 3, Math.floor(w * 0.32), 1);
      ctx.fillRect(ox2 + Math.floor(w * 0.48), 11, Math.floor(w * 0.35), 1);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(ox2 + 8, 7, Math.floor(w * 0.45), 1);

      scene.textures.addSpriteSheet(key, canvas as unknown as HTMLImageElement, {
        frameWidth: w,
        frameHeight: 15
      });
    };

    buildDetailedMossyLog('river_log_mossy', 60);
    buildDetailedMossyLog('river_log_mossy_short', 44);

    // Pre-rendered River Water Depth Band (480x64 sapphire-to-cerulean dithered bed)
    if (!scene.textures.exists('river_water_band')) {
      const tex = scene.textures.createCanvas('river_water_band', 480, 64)!;
      const ctx = tex.getContext();
      this.drawDitheredGradient(ctx, 0, 0, 480, 32, ['#061936', '#0b3161', '#0369a1']);
      this.drawDitheredGradient(ctx, 0, 32, 480, 32, ['#0369a1', '#0b3161', '#061936']);
      tex.refresh();
    }

    // Carved Wet Stone & Mossy Earth Shoreline Edge (64x8 seamless)
    if (!scene.textures.exists('river_bank_edge')) {
      const tex = scene.textures.createCanvas('river_bank_edge', 64, 8)!;
      const ctx = tex.getContext();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 64, 8);
      for (let x = 0; x < 64; x += 10) {
        ctx.fillStyle = x % 20 === 0 ? '#334155' : '#475569';
        ctx.fillRect(x + 1, 1, 8, 5);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x + 2, 1, 5, 1);
        ctx.fillStyle = '#15803d';
        ctx.fillRect(x + 1, 0, 4, 2);
      }
      tex.refresh();
    }

    // Animated White Shoreline Surf Foam (32x6 x 3 frames)
    if (!scene.textures.exists('river_shore_foam')) {
      const canvas = document.createElement('canvas');
      canvas.width = 96;
      canvas.height = 6;
      const ctx = canvas.getContext('2d')!;
      for (let f = 0; f < 3; f++) {
        const ox = f * 32;
        const dy = f === 1 ? 1 : 0;
        ctx.fillStyle = 'rgba(125, 211, 252, 0.65)';
        ctx.fillRect(ox, 1 + dy, 32, 3);
        ctx.fillStyle = '#ffffff';
        for (let sx = 0; sx < 30; sx += 8) {
          ctx.fillRect(ox + ((sx + f * 3) % 28), 1 + dy, 5, 2);
        }
      }
      scene.textures.addSpriteSheet('river_shore_foam', canvas as unknown as HTMLImageElement, {
        frameWidth: 32,
        frameHeight: 6
      });
      if (!scene.anims.exists('shore_foam_lap')) {
        scene.anims.create({
          key: 'shore_foam_lap',
          frames: scene.anims.generateFrameNumbers('river_shore_foam', { start: 0, end: 2 }),
          frameRate: 3.5,
          repeat: -1
        });
      }
    }

    // Swaying Lavender & Wildflower Clump (18x18 x 3 frames)
    if (!scene.textures.exists('prop_lavender_clump')) {
      const canvas = document.createElement('canvas');
      canvas.width = 54;
      canvas.height = 18;
      const ctx = canvas.getContext('2d')!;
      for (let f = 0; f < 3; f++) {
        const ox = f * 18;
        const lean = f === 1 ? 1 : f === 2 ? -1 : 0;
        for (const sx of [3, 8, 13]) {
          ctx.fillStyle = '#14532d';
          ctx.fillRect(ox + sx, 9, 2, 8);
          ctx.fillStyle = '#7e22ce';
          ctx.fillRect(ox + sx - 1 + lean, 3, 4, 7);
          ctx.fillStyle = '#c084fc';
          ctx.fillRect(ox + sx + lean, 2, 2, 5);
          ctx.fillStyle = '#f3e8ff';
          ctx.fillRect(ox + sx + lean, 2, 1, 2);
        }
        ctx.fillStyle = '#fde047';
        ctx.fillRect(ox + 6 + lean, 11, 2, 2);
      }
      scene.textures.addSpriteSheet('prop_lavender_clump', canvas as unknown as HTMLImageElement, {
        frameWidth: 18,
        frameHeight: 18
      });
      if (!scene.anims.exists('lavender_sway')) {
        scene.anims.create({
          key: 'lavender_sway',
          frames: scene.anims.generateFrameNumbers('prop_lavender_clump', { start: 0, end: 2 }),
          frameRate: 2.6,
          repeat: -1
        });
      }
    }

    // Riverside Cattails / Reeds (Juncos, 20x26) & Floating Water Lily (Nenúfar, 14x10)
    if (!scene.textures.exists('prop_river_reeds')) {
      const tex = scene.textures.createCanvas('prop_river_reeds', 20, 26)!;
      const ctx = tex.getContext();
      for (const [rx, h] of [
        [3, 18],
        [8, 24],
        [13, 20],
        [16, 15]
      ]) {
        ctx.fillStyle = '#14532d';
        ctx.fillRect(rx, 26 - h, 2, h);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(rx, 26 - h + 4, 1, h - 6);
        if (h >= 20) {
          ctx.fillStyle = '#5c2b16';
          ctx.fillRect(rx - 1, 26 - h + 1, 4, 6); // cattail head
        }
      }
      tex.refresh();
    }

    if (!scene.textures.exists('prop_lilypad')) {
      const tex = scene.textures.createCanvas('prop_lilypad', 14, 10)!;
      const ctx = tex.getContext();
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(1, 2, 12, 7);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(2, 2, 10, 5);
      ctx.clearRect(10, 4, 3, 2); // V-notch
      ctx.fillStyle = '#f9a8d4';
      ctx.fillRect(5, 1, 4, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(6, 1, 2, 2);
      tex.refresh();
    }
  }

  private static generateCandlesAndProps(scene: Phaser.Scene): void {
    if (!scene.textures.exists('candle_prop')) {
      const canvas = document.createElement('canvas');
      canvas.width = 80;
      canvas.height = 24;
      const ctx = canvas.getContext('2d')!;
      for (let f = 0; f < 5; f++) {
        const ox = f * 16;
        ctx.fillStyle = '#29150c';
        ctx.fillRect(ox + 3, 20, 10, 3);
        ctx.fillStyle = '#c2410c';
        ctx.fillRect(ox + 4, 20, 8, 2);
        ctx.fillStyle = f === 0 ? '#9ca3af' : '#fef3c7';
        ctx.fillRect(ox + 5, 11, 6, 9);
        if (f === 0) {
          ctx.fillStyle = '#27272a';
          ctx.fillRect(ox + 7, 9, 2, 2);
        } else {
          const sway = f === 2 ? -1 : f === 4 ? 1 : 0;
          const tall = f === 3 ? 1 : 0;
          ctx.fillStyle = '#f97316';
          ctx.fillRect(ox + 6 + sway, 4 - tall, 4, 6 + tall);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(ox + 6 + sway, 6 - tall, 4, 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ox + 7 + sway, 7, 2, 2);
        }
      }
      scene.textures.addSpriteSheet('candle_prop', canvas as unknown as HTMLImageElement, {
        frameWidth: 16,
        frameHeight: 24
      });
      if (!scene.anims.exists('candle_flame_loop')) {
        scene.anims.create({
          key: 'candle_flame_loop',
          frames: scene.anims.generateFrameNumbers('candle_prop', { start: 1, end: 4 }),
          frameRate: 8,
          repeat: -1
        });
      }
    }

    if (!scene.textures.exists('pumpkin_lantern')) {
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 16;
      const ctx = canvas.getContext('2d')!;
      for (let lit = 0; lit < 2; lit++) {
        const ox = lit * 16;
        ctx.fillStyle = '#15803d';
        ctx.fillRect(ox + 7, 1, 2, 3);
        ctx.fillStyle = lit ? '#7c2d12' : '#3f3f46';
        ctx.fillRect(ox + 2, 4, 12, 10);
        ctx.fillStyle = lit ? '#ea580c' : '#52525b';
        ctx.fillRect(ox + 3, 4, 10, 9);
        ctx.fillStyle = lit ? '#fb923c' : '#71717a';
        ctx.fillRect(ox + 5, 4, 6, 3);
        if (lit === 1) {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(ox + 5, 7, 2, 2);
          ctx.fillRect(ox + 9, 7, 2, 2);
          ctx.fillRect(ox + 6, 10, 4, 2);
        }
      }
      scene.textures.addSpriteSheet('pumpkin_lantern', canvas as unknown as HTMLImageElement, {
        frameWidth: 16,
        frameHeight: 16
      });
    }

    const makeSingle = (key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
      if (scene.textures.exists(key)) return;
      const tex = scene.textures.createCanvas(key, w, h)!;
      draw(tex.getContext());
      tex.refresh();
    };

    makeSingle('prop_scarecrow', 20, 28, (ctx) => {
      ctx.fillStyle = '#451a03';
      ctx.fillRect(9, 8, 2, 19);
      ctx.fillRect(2, 12, 16, 2);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(3, 4, 14, 2);
      ctx.fillRect(6, 1, 8, 3);
      ctx.fillStyle = '#d6b88d';
      ctx.fillRect(7, 6, 6, 5);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(5, 11, 10, 9);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(6, 18, 8, 2);
    });

    makeSingle('prop_taza', 16, 16, (ctx) => {
      ctx.fillStyle = '#71717a';
      ctx.fillRect(4, 6, 7, 8);
      ctx.fillStyle = '#d4d4d8';
      ctx.fillRect(5, 7, 5, 2);
      ctx.fillRect(11, 8, 2, 4);
    });

    makeSingle('prop_rebozo', 16, 16, (ctx) => {
      ctx.fillStyle = '#6b7280';
      ctx.fillRect(2, 8, 12, 5);
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(3, 9, 10, 2);
    });

    makeSingle('prop_canasta', 16, 16, (ctx) => {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(3, 7, 10, 7);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(4, 8, 8, 4);
      ctx.fillRect(5, 4, 6, 3);
    });

    makeSingle('prop_panuelo', 16, 16, (ctx) => {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(3, 6, 10, 7);
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(5, 8, 2, 2);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(9, 9, 2, 2);
    });

    makeSingle('prop_pan_muerto', 16, 16, (ctx) => {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(2, 8, 12, 6);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(3, 7, 10, 5);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(5, 6, 6, 2);
      ctx.fillRect(7, 5, 2, 2);
    });

    const banners = [
      { key: 'papel_gray', col: '#6b7280' },
      { key: 'papel_purple', col: '#a855f7' },
      { key: 'papel_orange', col: '#f97316' },
      { key: 'papel_pink', col: '#ec4899' },
      { key: 'papel_cyan', col: '#06b6d4' },
      { key: 'papel_yellow', col: '#facc15' }
    ];
    for (const bp of banners) {
      if (scene.textures.exists(bp.key)) continue;
      const canvas = document.createElement('canvas');
      canvas.width = 48;
      canvas.height = 16;
      const ctx = canvas.getContext('2d')!;
      for (let f = 0; f < 3; f++) {
        const ox = f * 16;
        const lift = f === 1 ? -1 : f === 2 ? -2 : 0;
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(ox, 0, 16, 1);
        ctx.fillStyle = bp.col;
        ctx.fillRect(ox + 1, 1, 14, 11 + lift);
        ctx.clearRect(ox + 4, 4, 2, 2);
        ctx.clearRect(ox + 10, 4, 2, 2);
        ctx.clearRect(ox + 6, 7, 4, 2);
      }
      scene.textures.addSpriteSheet(bp.key, canvas as unknown as HTMLImageElement, {
        frameWidth: 16,
        frameHeight: 16
      });
      if (!scene.anims.exists(`${bp.key}_wave`)) {
        scene.anims.create({
          key: `${bp.key}_wave`,
          frames: scene.anims.generateFrameNumbers(bp.key, { start: 0, end: 2 }),
          frameRate: 4,
          repeat: -1
        });
      }
    }
  }

  private static generateParticlesAndGlows(scene: Phaser.Scene): void {
    const make = (key: string, w: number, h: number, fn: (ctx: CanvasRenderingContext2D) => void) => {
      if (scene.textures.exists(key)) return;
      const t = scene.textures.createCanvas(key, w, h)!;
      fn(t.getContext());
      t.refresh();
    };

    make('pixel_spark', 5, 5, (ctx) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(2, 0, 1, 5);
      ctx.fillRect(0, 2, 5, 1);
    });
    make('pixel_dot', 2, 2, (ctx) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, 2, 2);
    });
    make('dust_puff', 4, 4, (ctx) => {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(1, 0, 2, 4);
      ctx.fillRect(0, 1, 4, 2);
    });
    make('cempasuchil_petal', 8, 7, (ctx) => {
      ctx.fillStyle = '#c2410c';
      ctx.fillRect(1, 1, 6, 5);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(2, 1, 4, 4);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(3, 2, 2, 2);
    });

    make('warm_glow_circle', 64, 64, (ctx) => {
      const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.78)');
      grad.addColorStop(0.45, 'rgba(249, 115, 22, 0.34)');
      grad.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
    });
  }

  private static generateOfrenda(scene: Phaser.Scene): void {
    if (scene.textures.exists('ofrenda_altar')) return;
    const tex = scene.textures.createCanvas('ofrenda_altar', 108, 94)!;
    const ctx = tex.getContext();

    const marigold = (cx: number, cy: number, r: number) => {
      ctx.fillStyle = '#9a3412';
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(cx - r + 1, cy - r + 1, r * 2 - 2, r * 2 - 2);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(cx - 1, cy - 1, 3, 2);
    };

    for (let y = 20; y < 92; y += 6) {
      marigold(10, y, 5);
      marigold(98, y, 5);
    }
    for (let x = 14; x <= 94; x += 6) {
      const ay = Math.round(8 + Math.pow((x - 54) / 40, 2) * 12);
      marigold(x, ay, 5);
    }

    // 3 Stepped Tiers with intricate cut-paper runners
    ctx.fillStyle = '#3b0764';
    ctx.fillRect(16, 72, 76, 22);
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(16, 72, 76, 4);

    ctx.fillStyle = '#4c1d95';
    ctx.fillRect(26, 54, 56, 18);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(26, 54, 56, 3);

    ctx.fillStyle = '#581c87';
    ctx.fillRect(36, 38, 36, 16);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(36, 38, 36, 3);

    // Detailed Calaveritas de Azúcar (sugar skulls with forehead marigold crown & colorful eyes)
    for (const sx of [30, 72]) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(sx, 46, 7, 6);
      ctx.fillRect(sx + 1, 52, 5, 2);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(sx + 1, 48, 2, 2);
      ctx.fillRect(sx + 4, 48, 2, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(sx + 3, 46, 1, 1);
    }

    // Detailed Pan de Muerto with bone-crust ridges
    ctx.fillStyle = '#b45309';
    ctx.fillRect(47, 48, 14, 6);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(49, 47, 10, 4);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(53, 45, 2, 2);

    // Glass Veladoras & Scattered Cempasúchil Petals
    for (const cx of [22, 39, 65, 82]) {
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(cx - 1, 63, 5, 9);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(cx, 64, 3, 8);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(cx, 59, 3, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx + 1, 61, 1, 2);
    }

    // Top golden portrait frame
    ctx.fillStyle = '#d97706';
    ctx.fillRect(46, 20, 16, 18);
    ctx.fillStyle = '#1e1318';
    ctx.fillRect(48, 22, 12, 14);

    tex.refresh();
  }
}
