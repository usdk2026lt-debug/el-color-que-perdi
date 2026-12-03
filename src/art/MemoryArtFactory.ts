import Phaser from 'phaser';
import { lerpHexColor } from './PaletteSystem';
import { PixelFactory } from './PixelFactory';

type ToneFn = (hex: string) => string;

/**
 * MemoryArtFactory:
 * Generates the 5 high-detail `128x96` (strict 4:3) Hi-Bit Pixel Art memory scenes:
 * - `memory_art_4x3_1..5` (pure 128x96 4:3 canvases exported losslessly to the Finale DOM gallery!)
 * - `portrait_color_1..5` & `portrait_sepia_1..5` (144x122 Polaroids framing the 128x96 scenes)
 * Refined with warm candle/sunset rim-lighting vs. deep indigo shadows and clear facial expressions.
 */
export class MemoryArtFactory {
  public static readonly FRAME_W = 144;
  public static readonly FRAME_H = 122;
  public static readonly INNER_X = 8;
  public static readonly INNER_Y = 8;
  public static readonly INNER_W = 128;
  public static readonly INNER_H = 96;

  public static generateAllPortraits(scene: Phaser.Scene): void {
    for (let id = 1; id <= 5; id++) {
      this.buildPure4x3Scene(scene, `memory_art_4x3_${id}`, id);
      this.buildPolaroid(scene, `portrait_color_${id}`, id, false);
      this.buildPolaroid(scene, `portrait_sepia_${id}`, id, true);
    }
  }

  /**
   * Exports the exact 128x96 (4:3) native pixel canvas as a crisp PNG data URL (zero stretching).
   */
  public static getClean4x3DataUrl(game: Phaser.Game | null, photoId: number): string {
    if (!game) return '';
    const key = `memory_art_4x3_${photoId}`;
    if (!game.textures.exists(key)) return '';
    const src = game.textures.get(key).getSourceImage() as HTMLCanvasElement | null;
    if (!src || typeof src.toDataURL !== 'function') return '';
    return src.toDataURL('image/png');
  }

  private static buildPure4x3Scene(scene: Phaser.Scene, key: string, photoId: number): void {
    if (scene.textures.exists(key)) {
      scene.textures.remove(key);
    }
    const tex = scene.textures.createCanvas(key, this.INNER_W, this.INNER_H)!;
    const ctx = tex.getContext();
    const identityTone: ToneFn = (hex) => hex;
    this.drawSceneById(ctx, photoId, identityTone);
    tex.refresh();
  }

  private static buildPolaroid(
    scene: Phaser.Scene,
    key: string,
    photoId: number,
    sepia: boolean
  ): void {
    if (scene.textures.exists(key)) {
      scene.textures.remove(key);
    }
    const tex = scene.textures.createCanvas(key, this.FRAME_W, this.FRAME_H)!;
    const ctx = tex.getContext();

    const tone: ToneFn = (hex: string): string => {
      if (!sepia) return hex;
      const clean = hex.replace('#', '');
      const n = parseInt(clean, 16);
      const r = (n >> 16) & 0xff;
      const g = (n >> 8) & 0xff;
      const b = n & 0xff;
      const lum = Math.min(1, Math.max(0, (0.299 * r + 0.587 * g + 0.114 * b) / 255));
      return lerpHexColor('#231712', '#f4e8d1', lum);
    };

    ctx.fillStyle = '#38291e';
    ctx.fillRect(0, 0, this.FRAME_W, this.FRAME_H);
    ctx.fillStyle = '#fbf5e8';
    ctx.fillRect(1, 1, this.FRAME_W - 2, this.FRAME_H - 2);
    ctx.fillStyle = '#efe4cd';
    ctx.fillRect(1, this.FRAME_H - 17, this.FRAME_W - 2, 16);
    ctx.fillStyle = '#e2d3b5';
    ctx.fillRect(1, this.FRAME_H - 3, this.FRAME_W - 2, 2);

    ctx.fillStyle = sepia ? '#b8a282' : '#d97706';
    ctx.fillRect(70, 111, 4, 2);
    ctx.fillRect(66, 112, 2, 1);
    ctx.fillRect(76, 112, 2, 1);

    ctx.fillStyle = '#5c4738';
    ctx.fillRect(this.INNER_X - 1, this.INNER_Y - 1, this.INNER_W + 2, this.INNER_H + 2);

    ctx.save();
    ctx.beginPath();
    ctx.rect(this.INNER_X, this.INNER_Y, this.INNER_W, this.INNER_H);
    ctx.clip();
    ctx.translate(this.INNER_X, this.INNER_Y);
    this.drawSceneById(ctx, photoId, tone);
    ctx.restore();

    tex.refresh();
  }

  private static drawSceneById(
    ctx: CanvasRenderingContext2D,
    photoId: number,
    tone: ToneFn
  ): void {
    if (photoId === 1) this.drawMemory1Kitchen(ctx, tone);
    else if (photoId === 2) this.drawMemory2Plaza(ctx, tone);
    else if (photoId === 3) this.drawMemory3Milpa(ctx, tone);
    else if (photoId === 4) this.drawMemory4River(ctx, tone);
    else this.drawMemory5Ofrenda(ctx, tone);
  }

  // =========================================================================
  // REFINED EXPRESSIVE CHARACTERS (High clarity faces + warm rim vs indigo shadow)
  // =========================================================================

  private static drawAbuelitaBust(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    tone: ToneFn,
    eyesClosed = false,
    rimSide: 'left' | 'right' = 'right'
  ): void {
    // Indigo-plum sel-out hair shadow + braided silver bun + woven ribbon bow
    ctx.fillStyle = tone('#271f3b');
    ctx.fillRect(x + 5, y - 6, 14, 7);
    ctx.fillRect(x + 1, y, 22, 13);
    ctx.fillStyle = tone('#94a3b8');
    ctx.fillRect(x + 6, y - 5, 12, 5);
    ctx.fillRect(x + 2, y + 1, 20, 10);
    ctx.fillStyle = tone('#e2e8f0');
    ctx.fillRect(x + 7, y - 4, 9, 3);
    ctx.fillRect(x + 4, y + 1, 15, 4);
    ctx.fillStyle = tone('#ffffff');
    ctx.fillRect(x + 8, y - 4, 5, 1);
    // Braided silver texture & magenta ribbon bow
    ctx.fillStyle = tone('#64748b');
    ctx.fillRect(x + 9, y - 2, 2, 1);
    ctx.fillRect(x + 13, y - 2, 2, 1);
    ctx.fillStyle = tone('#9d174d');
    ctx.fillRect(x + 6, y, 4, 2);
    ctx.fillRect(x + 14, y, 4, 2);
    ctx.fillStyle = tone('#f472b6');
    ctx.fillRect(x + 10, y, 4, 2);

    // 5-Tone Face with indigo-brown shadow side & warm golden candle/sunset rim-light!
    ctx.fillStyle = tone('#3b1d2e');
    ctx.fillRect(x + 4, y + 6, 16, 15);
    ctx.fillStyle = tone('#c68665');
    ctx.fillRect(x + 5, y + 7, 14, 13);
    ctx.fillStyle = tone('#eab696');
    ctx.fillRect(x + 6, y + 7, 12, 11);
    ctx.fillStyle = tone('#fce3cf');
    ctx.fillRect(x + 7, y + 8, 9, 4);
    // Warm golden rim highlight on lit cheek edge
    ctx.fillStyle = tone('#fde68a');
    ctx.fillRect(rimSide === 'right' ? x + 18 : x + 5, y + 8, 1, 9);

    // Expressive silver eyebrows + clear kind eyes + nose bridge + warm cheeks + smile!
    ctx.fillStyle = tone('#f1f5f9');
    ctx.fillRect(x + 7, y + 9, 3, 1);
    ctx.fillRect(x + 14, y + 9, 3, 1);

    ctx.fillStyle = tone('#1e1124');
    if (eyesClosed) {
      ctx.fillRect(x + 7, y + 12, 3, 1);
      ctx.fillRect(x + 14, y + 12, 3, 1);
      ctx.fillRect(x + 6, y + 11, 1, 1);
      ctx.fillRect(x + 17, y + 11, 1, 1);
    } else {
      ctx.fillRect(x + 7, y + 11, 3, 3);
      ctx.fillRect(x + 14, y + 11, 3, 3);
      ctx.fillStyle = tone('#ffffff');
      ctx.fillRect(x + 8, y + 11, 1, 1);
      ctx.fillRect(x + 15, y + 11, 1, 1);
    }

    // Subtle nose highlight & rosy cheeks
    ctx.fillStyle = tone('#fff7ed');
    ctx.fillRect(x + 11, y + 12, 2, 2);
    ctx.fillStyle = tone('#fb7185');
    ctx.fillRect(x + 6, y + 14, 3, 2);
    ctx.fillRect(x + 15, y + 14, 3, 2);

    // Warm curved maternal smile
    ctx.fillStyle = tone('#4a1d28');
    ctx.fillRect(x + 9, y + 17, 6, 1);
    ctx.fillRect(x + 8, y + 16, 1, 1);
    ctx.fillRect(x + 15, y + 16, 1, 1);

    // Traditional Embroidered Rebozo & Lace Blouse (indigo shadow vs magenta/marigold light)
    ctx.fillStyle = tone('#2e1042');
    ctx.fillRect(x, y + 21, 24, 28);
    ctx.fillStyle = tone('#831843');
    ctx.fillRect(x + 1, y + 21, 22, 26);
    ctx.fillStyle = tone('#be185d');
    ctx.fillRect(x + 3, y + 22, 18, 17);
    ctx.fillStyle = tone('#fdf2f8');
    ctx.fillRect(x + 5, y + 22, 14, 4);
    ctx.fillStyle = tone('#f472b6');
    ctx.fillRect(x + 7, y + 24, 10, 1);
    // Detailed marigold & emerald embroidery on shawl
    ctx.fillStyle = tone('#fde047');
    ctx.fillRect(x + 5, y + 29, 4, 3);
    ctx.fillRect(x + 15, y + 29, 4, 3);
    ctx.fillStyle = tone('#f97316');
    ctx.fillRect(x + 6, y + 30, 2, 1);
    ctx.fillRect(x + 16, y + 30, 2, 1);
    ctx.fillStyle = tone('#4ade80');
    ctx.fillRect(x + 3, y + 30, 2, 1);
    ctx.fillRect(x + 19, y + 30, 2, 1);
  }

  private static drawEmilianoBust(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    tone: ToneFn,
    expr: 'smile' | 'tear' | 'peace' = 'smile',
    rimSide: 'left' | 'right' = 'left'
  ): void {
    // Chestnut tousled hair with indigo shadow & warm amber rim highlight
    ctx.fillStyle = tone('#1f1229');
    ctx.fillRect(x + 2, y - 1, 16, 10);
    ctx.fillStyle = tone('#5c3317');
    ctx.fillRect(x + 3, y, 14, 8);
    ctx.fillStyle = tone('#9a5833');
    ctx.fillRect(x + 4, y + 1, 10, 3);
    ctx.fillStyle = tone('#fcd34d');
    ctx.fillRect(rimSide === 'left' ? x + 3 : x + 15, y + 1, 2, 3);

    // Expressive child face with clear eyes & warm rim light
    ctx.fillStyle = tone('#3b1d2e');
    ctx.fillRect(x + 3, y + 7, 14, 12);
    ctx.fillStyle = tone('#d99b78');
    ctx.fillRect(x + 4, y + 7, 12, 11);
    ctx.fillStyle = tone('#f7cba9');
    ctx.fillRect(x + 5, y + 8, 10, 9);
    ctx.fillStyle = tone('#fde68a');
    ctx.fillRect(rimSide === 'left' ? x + 4 : x + 15, y + 8, 1, 8);

    ctx.fillStyle = tone('#1e1124');
    if (expr === 'peace') {
      ctx.fillRect(x + 6, y + 11, 3, 1);
      ctx.fillRect(x + 11, y + 11, 3, 1);
    } else {
      ctx.fillRect(x + 6, y + 10, 2, 3);
      ctx.fillRect(x + 12, y + 10, 2, 3);
      ctx.fillStyle = tone('#ffffff');
      ctx.fillRect(x + 6, y + 10, 1, 1);
      ctx.fillRect(x + 12, y + 10, 1, 1);
    }

    if (expr === 'tear') {
      ctx.fillStyle = tone('#38bdf8');
      ctx.fillRect(x + 6, y + 13, 2, 4);
      ctx.fillStyle = tone('#ffffff');
      ctx.fillRect(x + 6, y + 13, 1, 2);
      ctx.fillStyle = tone('#4a1d28');
      ctx.fillRect(x + 8, y + 15, 4, 1);
    } else {
      ctx.fillStyle = tone('#fb7185');
      ctx.fillRect(x + 5, y + 13, 2, 1);
      ctx.fillRect(x + 13, y + 13, 2, 1);
      ctx.fillStyle = tone('#4a1d28');
      ctx.fillRect(x + 8, y + 15, 4, 1);
      ctx.fillRect(x + 7, y + 14, 1, 1);
      ctx.fillRect(x + 12, y + 14, 1, 1);
    }

    // Crimson hoodie/sweater with indigo shadow & warm cream stripe
    ctx.fillStyle = tone('#2e1038');
    ctx.fillRect(x + 2, y + 19, 16, 22);
    ctx.fillStyle = tone('#be123c');
    ctx.fillRect(x + 3, y + 19, 14, 20);
    ctx.fillStyle = tone('#f43f5e');
    ctx.fillRect(x + 4, y + 20, 10, 12);
    ctx.fillStyle = tone('#fef3c7');
    ctx.fillRect(x + 3, y + 25, 14, 2);
  }

  // =========================================================================
  // 1. RECUERDO I — LA COCINA DE LA ABUELITA (128x96)
  // =========================================================================
  private static drawMemory1Kitchen(ctx: CanvasRenderingContext2D, tone: ToneFn): void {
    // Deep indigo corner shadows contrasting warm hearth/candle glow in center!
    PixelFactory.drawDitheredGradient(ctx, 0, 0, 128, 66, [
      tone('#2b1538'),
      tone('#6b2822'),
      tone('#b84a24'),
      tone('#f59e0b')
    ]);

    // Arched Nocturnal Window on left (x: 6..34, y: 6..38)
    ctx.fillStyle = tone('#241224');
    ctx.fillRect(6, 6, 28, 32);
    PixelFactory.drawDitheredGradient(ctx, 8, 8, 24, 28, [tone('#070b1e'), tone('#1e295e')]);
    ctx.fillStyle = tone('#fef9c3');
    ctx.fillRect(23, 12, 6, 6);
    ctx.fillStyle = tone('#1e295e');
    ctx.fillRect(25, 11, 5, 5);
    ctx.fillStyle = tone('#fde047');
    ctx.fillRect(12, 15, 2, 2);
    ctx.fillRect(16, 25, 1, 1);
    ctx.fillStyle = tone('#3b180e');
    ctx.fillRect(19, 8, 2, 28);
    ctx.fillRect(8, 21, 24, 2);

    // Wooden kitchen rack + hanging copper cazuelas & glazed clay jarritos (x: 74..124)
    ctx.fillStyle = tone('#2e1318');
    ctx.fillRect(74, 13, 48, 3);
    for (const [jx, isPot] of [
      [80, false],
      [95, true],
      [111, false]
    ] as Array<[number, boolean]>) {
      ctx.fillStyle = tone(isPot ? '#9a3412' : '#7c2d12');
      ctx.fillRect(jx, 4, isPot ? 10 : 8, 9);
      ctx.fillStyle = tone('#fdba74');
      ctx.fillRect(jx + 1, 5, 4, 4);
      ctx.fillStyle = tone('#1d4ed8');
      ctx.fillRect(jx + 1, 9, isPot ? 8 : 6, 2);
    }

    // Intricate Cobalt-and-Cream Talavera Tile Backsplash (y: 42..68)
    ctx.fillStyle = tone('#172554');
    ctx.fillRect(0, 42, 128, 27);
    for (let ty = 43; ty < 67; ty += 8) {
      for (let tx = 0; tx < 128; tx += 8) {
        ctx.fillStyle = tone('#fef9c3');
        ctx.fillRect(tx + 1, ty + 1, 6, 6);
        ctx.fillStyle = tone('#1d4ed8');
        ctx.fillRect(tx + 3, ty + 1, 2, 6);
        ctx.fillRect(tx + 1, ty + 3, 6, 2);
        ctx.fillStyle = tone('#f59e0b');
        ctx.fillRect(tx + 3, ty + 3, 2, 2);
      }
    }

    // Soft warm glow behind the steaming chocolate cup illuminating both faces
    ctx.fillStyle = tone('#fde68a');
    ctx.fillRect(56, 48, 16, 16);

    this.drawAbuelitaBust(ctx, 34, 25, tone, false, 'right');
    this.drawEmilianoBust(ctx, 73, 33, tone, 'smile', 'left');

    // Carved Timber Table + Woven Mantel Runner (y: 69..96)
    ctx.fillStyle = tone('#1f0e1c');
    ctx.fillRect(0, 69, 128, 27);
    ctx.fillStyle = tone('#6b2f16');
    ctx.fillRect(0, 70, 128, 6);
    ctx.fillStyle = tone('#fbbf24');
    ctx.fillRect(0, 70, 128, 1);
    ctx.fillStyle = tone('#3b1812');
    ctx.fillRect(0, 76, 128, 20);

    ctx.fillStyle = tone('#fef3c7');
    ctx.fillRect(36, 70, 56, 10);
    ctx.fillStyle = tone('#be123c');
    ctx.fillRect(38, 76, 52, 2);

    // Detailed Steaming Clay Jarrito with frothy chocolate & cinnamon stick!
    ctx.fillStyle = tone('#3b180e');
    ctx.fillRect(57, 59, 13, 14);
    ctx.fillRect(70, 62, 3, 7);
    ctx.fillStyle = tone('#b45309');
    ctx.fillRect(58, 60, 11, 12);
    ctx.fillStyle = tone('#fde047');
    ctx.fillRect(59, 61, 5, 4);
    ctx.fillStyle = tone('#1d4ed8');
    ctx.fillRect(58, 68, 11, 2);
    // Frothy chocolate rim + rising curling steam wisps!
    ctx.fillStyle = tone('#78350f');
    ctx.fillRect(59, 59, 9, 2);
    ctx.fillStyle = tone('#ffffff');
    ctx.fillRect(60, 53, 2, 4);
    ctx.fillRect(62, 49, 2, 4);
    ctx.fillRect(65, 51, 2, 5);
    ctx.fillRect(64, 46, 2, 4);
  }

  // =========================================================================
  // 2. RECUERDO II — TARDE EN LA PLAZA (128x96)
  // =========================================================================
  private static drawMemory2Plaza(ctx: CanvasRenderingContext2D, tone: ToneFn): void {
    PixelFactory.drawDitheredGradient(ctx, 0, 0, 128, 68, [
      tone('#1e1545'),
      tone('#6b21a8'),
      tone('#ea580c'),
      tone('#fde047')
    ]);

    // Distant colonial silhouette in golden haze
    ctx.fillStyle = tone('#4c1d6e');
    ctx.fillRect(38, 42, 54, 26);
    ctx.fillRect(44, 32, 10, 12);

    // Lush framing plaza trees with golden sunset rim leaves
    for (const [cx, cy, r] of [
      [14, 18, 18],
      [6, 34, 14],
      [114, 16, 18],
      [122, 34, 14]
    ]) {
      ctx.fillStyle = tone('#112429');
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = tone('#166534');
      ctx.fillRect(cx - r + 2, cy - r + 2, r * 2 - 4, r * 2 - 6);
      ctx.fillStyle = tone('#84cc16');
      ctx.fillRect(cx - r + 4, cy - r + 2, r - 2, 5);
    }

    // Carved Cantera Fountain with sparkling water arc on left (x: 8..44)
    ctx.fillStyle = tone('#3b2d4a');
    ctx.fillRect(7, 56, 37, 12);
    ctx.fillStyle = tone('#a8a29e');
    ctx.fillRect(9, 54, 33, 10);
    ctx.fillRect(22, 40, 7, 14);
    ctx.fillRect(15, 44, 21, 4);
    ctx.fillStyle = tone('#38bdf8');
    ctx.fillRect(11, 55, 29, 3);
    ctx.fillStyle = tone('#e0f2fe');
    ctx.fillRect(24, 35, 3, 5);
    ctx.fillRect(20, 38, 2, 6);
    ctx.fillRect(29, 38, 2, 6);

    // Indigo-shaded cobblestone plaza ground with golden sunset highlights
    ctx.fillStyle = tone('#1e162b');
    ctx.fillRect(0, 68, 128, 28);
    for (let py = 70; py < 95; py += 6) {
      for (let px = (py % 12) - 4; px < 126; px += 11) {
        ctx.fillStyle = tone((px + py) % 2 === 0 ? '#574c63' : '#3d334a');
        ctx.fillRect(px, py, 9, 4);
      }
    }

    // Ornate Wrought-Iron & Wood Plaza Bench
    ctx.fillStyle = tone('#3b1812');
    ctx.fillRect(44, 54, 60, 12);
    ctx.fillStyle = tone('#9a3412');
    ctx.fillRect(46, 55, 56, 3);
    ctx.fillRect(46, 60, 56, 3);
    ctx.fillStyle = tone('#170f24');
    ctx.fillRect(45, 52, 3, 28);
    ctx.fillRect(100, 52, 3, 28);

    this.drawAbuelitaBust(ctx, 48, 28, tone, false, 'left');
    this.drawEmilianoBust(ctx, 76, 35, tone, 'smile', 'left');
    ctx.fillStyle = tone('#f7cba9');
    ctx.fillRect(71, 58, 6, 4);

    ctx.fillStyle = tone('#78350f');
    ctx.fillRect(42, 68, 64, 4);
    ctx.fillStyle = tone('#fde047');
    ctx.fillRect(43, 68, 62, 1);

    // Two detailed plaza pigeons
    for (const [px, py, flip] of [
      [18, 78, 1],
      [108, 81, -1]
    ]) {
      ctx.fillStyle = tone('#94a3b8');
      ctx.fillRect(px, py, 7, 5);
      ctx.fillStyle = tone('#f8fafc');
      ctx.fillRect(px + (flip > 0 ? 4 : 0), py - 3, 4, 4);
      ctx.fillStyle = tone('#f97316');
      ctx.fillRect(px + (flip > 0 ? 8 : -1), py - 2, 2, 1);
      ctx.fillRect(px + 3, py + 5, 1, 2);
    }
  }

  // =========================================================================
  // 3. RECUERDO III — LA MILPA AL ATARDECER (128x96)
  // =========================================================================
  private static drawMemory3Milpa(ctx: CanvasRenderingContext2D, tone: ToneFn): void {
    PixelFactory.drawDitheredGradient(ctx, 0, 0, 128, 62, [
      tone('#161238'),
      tone('#5b21b6'),
      tone('#ea580c'),
      tone('#fde047')
    ]);

    // Crescent twilight moon high in the violet sky + warm setting sun glow!
    ctx.fillStyle = tone('#fef9c3');
    ctx.fillRect(96, 10, 9, 9);
    ctx.fillStyle = tone('#161238');
    ctx.fillRect(99, 9, 7, 7);
    ctx.fillStyle = tone('#fef08a');
    ctx.fillRect(54, 38, 18, 14);

    // Sierra silhouette
    ctx.fillStyle = tone('#291042');
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.lineTo(28, 40);
    ctx.lineTo(62, 52);
    ctx.lineTo(98, 38);
    ctx.lineTo(128, 54);
    ctx.lineTo(128, 64);
    ctx.lineTo(0, 64);
    ctx.fill();

    ctx.fillStyle = tone('#0f3824');
    ctx.fillRect(0, 54, 128, 42);
    ctx.fillStyle = tone('#78350f');
    ctx.beginPath();
    ctx.moveTo(54, 56);
    ctx.lineTo(72, 56);
    ctx.lineTo(96, 96);
    ctx.lineTo(34, 96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = tone('#b45309');
    ctx.fillRect(52, 62, 22, 34);

    // Detailed Cornstalks with golden kernel mazorcas!
    for (const cx of [4, 12, 20, 28, 96, 104, 112, 120]) {
      ctx.fillStyle = tone('#166534');
      ctx.fillRect(cx, 26, 3, 66);
      ctx.fillStyle = tone('#22c55e');
      ctx.fillRect(cx - 3, 34, 8, 4);
      ctx.fillRect(cx - 2, 48, 8, 4);
      ctx.fillStyle = tone('#facc15');
      ctx.fillRect(cx + 2, 39, 4, 8);
      ctx.fillStyle = tone('#fef9c3');
      ctx.fillRect(cx + 3, 40, 1, 5);
      ctx.fillRect(cx, 22, 3, 4);
    }

    // Friendly Smiling Scarecrow on left
    ctx.fillStyle = tone('#3b180e');
    ctx.fillRect(23, 36, 3, 38);
    ctx.fillRect(14, 48, 21, 3);
    ctx.fillStyle = tone('#eab308');
    ctx.fillRect(15, 36, 19, 3);
    ctx.fillRect(19, 32, 11, 4);
    ctx.fillStyle = tone('#e7cba9');
    ctx.fillRect(20, 39, 9, 8);
    ctx.fillStyle = tone('#1e1124');
    ctx.fillRect(22, 41, 1, 2);
    ctx.fillRect(26, 41, 1, 2);
    ctx.fillRect(23, 44, 3, 1);
    ctx.fillStyle = tone('#b91c1c');
    ctx.fillRect(18, 47, 13, 14);
    ctx.fillStyle = tone('#fde047');
    ctx.fillRect(19, 58, 11, 2);

    this.drawAbuelitaBust(ctx, 44, 34, tone, false, 'right');
    this.drawEmilianoBust(ctx, 73, 42, tone, 'smile', 'left');
    ctx.fillStyle = tone('#f7cba9');
    ctx.fillRect(67, 60, 8, 4);
  }

  // =========================================================================
  // 4. RECUERDO IV — ORILLA DEL RÍO (128x96)
  // =========================================================================
  private static drawMemory4River(ctx: CanvasRenderingContext2D, tone: ToneFn): void {
    PixelFactory.drawDitheredGradient(ctx, 0, 0, 128, 44, [
      tone('#050b1f'),
      tone('#0f295c'),
      tone('#1d4ed8')
    ]);
    ctx.fillStyle = tone('#e0f2fe');
    ctx.fillRect(20, 9, 13, 13);
    ctx.fillStyle = tone('#ffffff');
    ctx.fillRect(22, 11, 6, 5);
    for (const [sx, sy] of [
      [8, 8],
      [48, 13],
      [84, 8],
      [114, 15]
    ]) {
      ctx.fillStyle = tone('#fef9c3');
      ctx.fillRect(sx, sy, 2, 2);
    }

    PixelFactory.drawDitheredGradient(ctx, 0, 42, 128, 54, [
      tone('#082f49'),
      tone('#0369a1'),
      tone('#0284c7')
    ]);
    for (let ry = 46; ry < 92; ry += 5) {
      const rw = 22 - Math.floor((ry - 46) * 0.22);
      ctx.fillStyle = tone('#7dd3fc');
      ctx.fillRect(12 + ((ry * 3) % 9), ry, rw, 2);
      ctx.fillStyle = tone('#ffffff');
      ctx.fillRect(16 + ((ry * 3) % 9), ry, 7, 1);
    }

    ctx.fillStyle = tone('#0c2124');
    ctx.fillRect(34, 58, 94, 38);
    ctx.fillStyle = tone('#14532d');
    ctx.fillRect(38, 60, 90, 36);

    for (const lx of [36, 44, 52, 106, 114, 121]) {
      ctx.fillStyle = tone('#166534');
      ctx.fillRect(lx, 50, 3, 12);
      ctx.fillStyle = tone('#7e22ce');
      ctx.fillRect(lx - 1, 41, 5, 10);
      ctx.fillStyle = tone('#c084fc');
      ctx.fillRect(lx, 40, 3, 7);
      ctx.fillStyle = tone('#f3e8ff');
      ctx.fillRect(lx + 1, 40, 1, 2);
    }

    this.drawAbuelitaBust(ctx, 52, 30, tone, false, 'left');
    this.drawEmilianoBust(ctx, 82, 36, tone, 'tear', 'left');

    ctx.fillStyle = tone('#be185d');
    ctx.fillRect(74, 50, 9, 5);
    ctx.fillStyle = tone('#ffffff');
    ctx.fillRect(81, 47, 7, 6);
    ctx.fillStyle = tone('#a855f7');
    ctx.fillRect(83, 49, 3, 2);
  }

  // =========================================================================
  // 5. RECUERDO V — LA OFRENDA JUNTOS (128x96)
  // =========================================================================
  private static drawMemory5Ofrenda(ctx: CanvasRenderingContext2D, tone: ToneFn): void {
    PixelFactory.drawDitheredGradient(ctx, 0, 0, 128, 96, [
      tone('#180833'),
      tone('#4c1d95'),
      tone('#b45309'),
      tone('#fbbf24')
    ]);

    for (let x = 10; x <= 118; x += 7) {
      const ay = Math.round(6 + Math.pow((x - 64) / 54, 2) * 20);
      ctx.fillStyle = tone('#ea580c');
      ctx.fillRect(x - 3, ay - 3, 7, 7);
      ctx.fillStyle = tone('#fde047');
      ctx.fillRect(x - 1, ay - 1, 3, 3);
    }
    for (let y = 24; y < 90; y += 7) {
      for (const sx of [10, 118]) {
        ctx.fillStyle = tone('#ea580c');
        ctx.fillRect(sx - 3, y, 7, 7);
        ctx.fillStyle = tone('#fde047');
        ctx.fillRect(sx - 1, y + 2, 3, 3);
      }
    }

    ctx.fillStyle = tone('#2e1065');
    ctx.fillRect(18, 48, 92, 48);
    ctx.fillStyle = tone('#ec4899');
    ctx.fillRect(18, 48, 92, 4);

    for (const vx of [24, 34, 92, 102]) {
      ctx.fillStyle = tone('#fef3c7');
      ctx.fillRect(vx, 40, 4, 8);
      ctx.fillStyle = tone('#fde047');
      ctx.fillRect(vx + 1, 34, 2, 6);
      ctx.fillStyle = tone('#ffffff');
      ctx.fillRect(vx + 1, 36, 2, 2);
    }

    ctx.fillStyle = tone('#d97706');
    ctx.fillRect(22, 56, 12, 6);
    ctx.fillStyle = tone('#fef08a');
    ctx.fillRect(26, 55, 4, 2);
    ctx.fillStyle = tone('#f8fafc');
    ctx.fillRect(96, 55, 7, 7);
    ctx.fillStyle = tone('#ec4899');
    ctx.fillRect(97, 57, 2, 2);
    ctx.fillRect(100, 57, 2, 2);

    this.drawAbuelitaBust(ctx, 42, 32, tone, true, 'right');
    this.drawEmilianoBust(ctx, 64, 38, tone, 'peace', 'left');
    ctx.fillStyle = tone('#be185d');
    ctx.fillRect(58, 56, 20, 6);
    ctx.fillStyle = tone('#f7cba9');
    ctx.fillRect(76, 56, 5, 5);
  }
}
