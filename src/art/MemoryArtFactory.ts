import Phaser from 'phaser';
import { lerpHexColor } from './PaletteSystem';
import { PixelFactory } from './PixelFactory';

type ToneFn = (hex: string) => string;

/**
 * MemoryArtFactory:
 * Generates the 5 high-resolution Polaroid memory illustrations (`144x122` total Polaroid frame
 * containing a crisp native `128x96` Hi-Bit Pixel Art scene at `(8, 8)`) in both full color
 * (`portrait_color_1..5`) and warm vintage sepia (`portrait_sepia_1..5`), using 5-tone shading,
 * sel-out outlines, and expressive faces & Mexican environments.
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
      this.buildPolaroid(scene, `portrait_color_${id}`, id, false);
      this.buildPolaroid(scene, `portrait_sepia_${id}`, id, true);
    }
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

    // Crisp Polaroid Paper Frame (144x122) with warm bevel & subtle bottom emblem
    ctx.fillStyle = '#38291e';
    ctx.fillRect(0, 0, this.FRAME_W, this.FRAME_H);
    ctx.fillStyle = '#fbf5e8';
    ctx.fillRect(1, 1, this.FRAME_W - 2, this.FRAME_H - 2);
    ctx.fillStyle = '#efe4cd';
    ctx.fillRect(1, this.FRAME_H - 17, this.FRAME_W - 2, 16);
    ctx.fillStyle = '#e2d3b5';
    ctx.fillRect(1, this.FRAME_H - 3, this.FRAME_W - 2, 2);

    // Subtle embossed golden diamond flourish on the Polaroid chin
    ctx.fillStyle = sepia ? '#b8a282' : '#d97706';
    ctx.fillRect(70, 111, 4, 2);
    ctx.fillRect(66, 112, 2, 1);
    ctx.fillRect(76, 112, 2, 1);

    // Inner bevel shadow framing the 128x96 illustration
    ctx.fillStyle = '#5c4738';
    ctx.fillRect(this.INNER_X - 1, this.INNER_Y - 1, this.INNER_W + 2, this.INNER_H + 2);

    ctx.save();
    ctx.beginPath();
    ctx.rect(this.INNER_X, this.INNER_Y, this.INNER_W, this.INNER_H);
    ctx.clip();
    ctx.translate(this.INNER_X, this.INNER_Y);

    if (photoId === 1) this.drawMemory1Kitchen(ctx, tone);
    else if (photoId === 2) this.drawMemory2Plaza(ctx, tone);
    else if (photoId === 3) this.drawMemory3Milpa(ctx, tone);
    else if (photoId === 4) this.drawMemory4River(ctx, tone);
    else this.drawMemory5Ofrenda(ctx, tone);

    ctx.restore();
    tex.refresh();
  }

  // =========================================================================
  // SHARED HI-BIT EXPRESSIVE CHARACTERS (5-tone ramps + sel-out outlines)
  // =========================================================================

  private static drawAbuelitaBust(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    tone: ToneFn,
    eyesClosed = false
  ): void {
    // Sel-out hair & braided silver bun + magenta ribbon bow!
    ctx.fillStyle = tone('#475569');
    ctx.fillRect(x + 6, y - 5, 12, 6);
    ctx.fillRect(x + 2, y, 20, 12);
    ctx.fillStyle = tone('#cbd5e1');
    ctx.fillRect(x + 7, y - 4, 10, 4);
    ctx.fillRect(x + 3, y + 1, 18, 9);
    ctx.fillStyle = tone('#f8fafc');
    ctx.fillRect(x + 8, y - 3, 6, 2);
    ctx.fillRect(x + 5, y + 2, 12, 3);
    // Ribbon bow at bun base
    ctx.fillStyle = tone('#be185d');
    ctx.fillRect(x + 7, y, 3, 2);
    ctx.fillRect(x + 14, y, 3, 2);
    ctx.fillStyle = tone('#f472b6');
    ctx.fillRect(x + 10, y, 4, 2);

    // Warm 5-tone face with sel-out warm brown contour
    ctx.fillStyle = tone('#593224');
    ctx.fillRect(x + 4, y + 6, 16, 15);
    ctx.fillStyle = tone('#d99b78');
    ctx.fillRect(x + 5, y + 7, 14, 13);
    ctx.fillStyle = tone('#ecc0a1');
    ctx.fillRect(x + 6, y + 7, 11, 11);
    ctx.fillStyle = tone('#fae0cb');
    ctx.fillRect(x + 7, y + 8, 7, 4);

    // Gentle silver eyebrows + kind expressive eyes + warm rosy cheeks + tender smile!
    ctx.fillStyle = tone('#e2e8f0');
    ctx.fillRect(x + 7, y + 10, 3, 1);
    ctx.fillRect(x + 14, y + 10, 3, 1);

    ctx.fillStyle = tone('#29161a');
    if (eyesClosed) {
      ctx.fillRect(x + 7, y + 12, 3, 1);
      ctx.fillRect(x + 14, y + 12, 3, 1);
    } else {
      ctx.fillRect(x + 8, y + 11, 2, 3);
      ctx.fillRect(x + 14, y + 11, 2, 3);
      ctx.fillStyle = tone('#ffffff');
      ctx.fillRect(x + 8, y + 11, 1, 1);
      ctx.fillRect(x + 14, y + 11, 1, 1);
    }

    // Rosy cheeks & gentle laugh lines
    ctx.fillStyle = tone('#e11d48');
    ctx.fillRect(x + 6, y + 14, 3, 2);
    ctx.fillRect(x + 15, y + 14, 3, 2);
    ctx.fillStyle = tone('#593224');
    ctx.fillRect(x + 9, y + 16, 6, 1);
    ctx.fillRect(x + 8, y + 15, 1, 1);
    ctx.fillRect(x + 15, y + 15, 1, 1);

    // Embroidered Rebozo & blouse (5 tones + marigold/pink floral embroidery)
    ctx.fillStyle = tone('#4a044e');
    ctx.fillRect(x, y + 21, 24, 28);
    ctx.fillStyle = tone('#831843');
    ctx.fillRect(x + 1, y + 21, 22, 26);
    ctx.fillStyle = tone('#be185d');
    ctx.fillRect(x + 3, y + 22, 18, 16);
    ctx.fillStyle = tone('#fbcfe8');
    ctx.fillRect(x + 5, y + 22, 14, 4); // Lace collar
    // Floral embroidery motifs on rebozo
    ctx.fillStyle = tone('#fde047');
    ctx.fillRect(x + 6, y + 29, 3, 3);
    ctx.fillRect(x + 15, y + 29, 3, 3);
    ctx.fillStyle = tone('#4ade80');
    ctx.fillRect(x + 4, y + 30, 2, 1);
    ctx.fillRect(x + 18, y + 30, 2, 1);
  }

  private static drawEmilianoBust(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    tone: ToneFn,
    expr: 'smile' | 'tear' | 'peace' = 'smile'
  ): void {
    // Rich chestnut hair with warm highlight & sel-out outline
    ctx.fillStyle = tone('#2e160b');
    ctx.fillRect(x + 2, y, 16, 9);
    ctx.fillStyle = tone('#5c3317');
    ctx.fillRect(x + 3, y + 1, 14, 7);
    ctx.fillStyle = tone('#9a5833');
    ctx.fillRect(x + 5, y + 1, 8, 3);

    // Face
    ctx.fillStyle = tone('#593224');
    ctx.fillRect(x + 3, y + 7, 14, 12);
    ctx.fillStyle = tone('#e0a682');
    ctx.fillRect(x + 4, y + 7, 12, 11);
    ctx.fillStyle = tone('#f6c9a8');
    ctx.fillRect(x + 5, y + 8, 9, 9);

    ctx.fillStyle = tone('#241318');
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
      // Glistening tear on cheek + tender expression
      ctx.fillStyle = tone('#7dd3fc');
      ctx.fillRect(x + 6, y + 13, 2, 3);
      ctx.fillStyle = tone('#ffffff');
      ctx.fillRect(x + 6, y + 13, 1, 1);
      ctx.fillStyle = tone('#593224');
      ctx.fillRect(x + 8, y + 15, 4, 1);
    } else {
      ctx.fillStyle = tone('#fb7185');
      ctx.fillRect(x + 5, y + 13, 2, 1);
      ctx.fillRect(x + 13, y + 13, 2, 1);
      ctx.fillStyle = tone('#593224');
      ctx.fillRect(x + 8, y + 15, 4, 1);
      ctx.fillRect(x + 7, y + 14, 1, 1);
      ctx.fillRect(x + 12, y + 14, 1, 1);
    }

    // Crimson hoodie/poncho with cream trim
    ctx.fillStyle = tone('#4c0519');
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
    // Warm adobe kitchen wall gradient
    PixelFactory.drawDitheredGradient(ctx, 0, 0, 128, 66, [
      tone('#5c2314'),
      tone('#8c381c'),
      tone('#c25929'),
      tone('#eab368')
    ]);

    // Arched Nocturnal Kitchen Window on left (x: 8..34, y: 8..38)
    ctx.fillStyle = tone('#3b180e');
    ctx.fillRect(8, 8, 26, 30);
    PixelFactory.drawDitheredGradient(ctx, 10, 10, 22, 26, [tone('#0b1026'), tone('#1e2952')]);
    ctx.fillStyle = tone('#fef9c3');
    ctx.fillRect(23, 14, 5, 5); // Moon outside window
    ctx.fillStyle = tone('#1e2952');
    ctx.fillRect(25, 13, 4, 4);
    ctx.fillStyle = tone('#fde047');
    ctx.fillRect(14, 17, 1, 1);
    ctx.fillRect(18, 25, 1, 1);
    // Window mullions
    ctx.fillStyle = tone('#451a03');
    ctx.fillRect(20, 10, 2, 26);
    ctx.fillRect(10, 22, 22, 2);

    // Wooden kitchen shelf + hanging clay jarritos & copper cazuela (x: 78..122)
    ctx.fillStyle = tone('#451a03');
    ctx.fillRect(76, 14, 46, 3);
    for (const jx of [82, 96, 110]) {
      ctx.fillStyle = tone('#9a3412');
      ctx.fillRect(jx, 6, 8, 8);
      ctx.fillStyle = tone('#fdba74');
      ctx.fillRect(jx + 1, 7, 4, 4);
      ctx.fillStyle = tone('#1e40af');
      ctx.fillRect(jx + 1, 10, 6, 2);
    }

    // Intricate Blue-and-Cream Talavera Tile Backsplash (y: 44..68, 8x8 tiles!)
    ctx.fillStyle = tone('#1e3a8a');
    ctx.fillRect(0, 43, 128, 26);
    for (let ty = 44; ty < 68; ty += 8) {
      for (let tx = 0; tx < 128; tx += 8) {
        ctx.fillStyle = tone('#fef9c3');
        ctx.fillRect(tx + 1, ty + 1, 6, 6);
        ctx.fillStyle = tone('#1d4ed8');
        ctx.fillRect(tx + 3, ty + 2, 2, 4);
        ctx.fillRect(tx + 2, ty + 3, 4, 2);
        ctx.fillStyle = tone('#f59e0b');
        ctx.fillRect(tx + 3, ty + 3, 2, 2);
      }
    }

    // Abuelita & Emiliano side-by-side behind the warm wooden kitchen table!
    this.drawAbuelitaBust(ctx, 36, 26, tone, false);
    this.drawEmilianoBust(ctx, 72, 34, tone, 'smile');

    // Carved Wooden Kitchen Table + Woven Table Runner (y: 70..96)
    ctx.fillStyle = tone('#2e1308');
    ctx.fillRect(0, 70, 128, 26);
    ctx.fillStyle = tone('#6b2f16');
    ctx.fillRect(0, 71, 128, 6);
    ctx.fillStyle = tone('#9a4822');
    ctx.fillRect(0, 71, 128, 2);
    ctx.fillStyle = tone('#4a1e0c');
    ctx.fillRect(0, 77, 128, 19);

    // Embroidered cream & crimson mantel runner
    ctx.fillStyle = tone('#fef3c7');
    ctx.fillRect(38, 71, 52, 9);
    ctx.fillStyle = tone('#e11d48');
    ctx.fillRect(40, 77, 48, 2);

    // Glazed Clay Chocolate Mug (Taza de barro con espuma) at (58, 60)
    ctx.fillStyle = tone('#451a03');
    ctx.fillRect(57, 60, 13, 13);
    ctx.fillRect(70, 63, 3, 7); // handle
    ctx.fillStyle = tone('#b45309');
    ctx.fillRect(58, 61, 11, 11);
    ctx.fillStyle = tone('#fbbf24');
    ctx.fillRect(59, 62, 5, 4);
    ctx.fillStyle = tone('#1d4ed8');
    ctx.fillRect(58, 68, 11, 2);
    // Subtle base steam curl
    ctx.fillStyle = tone('#fef9c3');
    ctx.fillRect(61, 55, 2, 3);
    ctx.fillRect(65, 52, 2, 4);
  }

  // =========================================================================
  // 2. RECUERDO II — TARDE EN LA PLAZA (128x96)
  // =========================================================================
  private static drawMemory2Plaza(ctx: CanvasRenderingContext2D, tone: ToneFn): void {
    // Golden-violet afternoon sunset sky
    PixelFactory.drawDitheredGradient(ctx, 0, 0, 128, 68, [
      tone('#311b61'),
      tone('#7e22ce'),
      tone('#ea580c'),
      tone('#fde047')
    ]);

    // Lush framing plaza trees on left & right
    for (const [cx, cy, r] of [
      [14, 18, 18],
      [6, 34, 14],
      [114, 16, 18],
      [122, 34, 14]
    ]) {
      ctx.fillStyle = tone('#143829');
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = tone('#166534');
      ctx.fillRect(cx - r + 2, cy - r + 2, r * 2 - 4, r * 2 - 6);
      ctx.fillStyle = tone('#4ade80');
      ctx.fillRect(cx - r + 4, cy - r + 2, r - 2, 5);
    }

    // Carved Cantera Fountain glistening in the background left (x: 10..44, y: 40..68)
    ctx.fillStyle = tone('#57534e');
    ctx.fillRect(8, 56, 36, 12);
    ctx.fillStyle = tone('#a8a29e');
    ctx.fillRect(10, 54, 32, 10);
    ctx.fillRect(22, 42, 8, 12);
    ctx.fillRect(16, 45, 20, 4);
    ctx.fillStyle = tone('#7dd3fc');
    ctx.fillRect(12, 55, 28, 3);
    ctx.fillRect(18, 41, 16, 4);

    // Cobblestone plaza ground (y: 68..96)
    ctx.fillStyle = tone('#292524');
    ctx.fillRect(0, 68, 128, 28);
    for (let py = 70; py < 95; py += 6) {
      for (let px = (py % 12) - 4; px < 126; px += 11) {
        ctx.fillStyle = tone((px + py) % 2 === 0 ? '#57534e' : '#44403c');
        ctx.fillRect(px, py, 9, 4);
      }
    }

    // Wrought-iron & slatted wood Plaza Bench (x: 42..106, y: 52..82)
    ctx.fillStyle = tone('#451a03');
    ctx.fillRect(44, 54, 60, 12);
    ctx.fillStyle = tone('#92400e');
    ctx.fillRect(46, 55, 56, 3);
    ctx.fillRect(46, 60, 56, 3);
    ctx.fillStyle = tone('#1c1917');
    ctx.fillRect(45, 52, 3, 28);
    ctx.fillRect(100, 52, 3, 28);

    // Abuelita & Emiliano seated warmly on the bench holding hands!
    this.drawAbuelitaBust(ctx, 48, 28, tone, false);
    this.drawEmilianoBust(ctx, 76, 35, tone, 'smile');
    // Clasped hands in warm golden light
    ctx.fillStyle = tone('#ecc0a1');
    ctx.fillRect(71, 58, 6, 4);

    // Slatted bench seat rail across lap + legs
    ctx.fillStyle = tone('#78350f');
    ctx.fillRect(42, 68, 64, 4);
    ctx.fillStyle = tone('#fbbf24');
    ctx.fillRect(43, 68, 62, 1);

    // Two cute plaza pigeons (palomas) pecking on cobblestones!
    for (const [px, py, flip] of [
      [18, 78, 1],
      [108, 81, -1]
    ]) {
      ctx.fillStyle = tone('#cbd5e1');
      ctx.fillRect(px, py, 7, 5);
      ctx.fillStyle = tone('#f8fafc');
      ctx.fillRect(px + (flip > 0 ? 4 : 0), py - 3, 4, 4);
      ctx.fillStyle = tone('#94a3b8');
      ctx.fillRect(px + 1, py + 1, 4, 3);
      ctx.fillStyle = tone('#f97316');
      ctx.fillRect(px + (flip > 0 ? 8 : -1), py - 2, 2, 1); // beak
      ctx.fillRect(px + 3, py + 5, 1, 2);
    }
  }

  // =========================================================================
  // 3. RECUERDO III — LA MILPA AL ATARDECER (128x96)
  // =========================================================================
  private static drawMemory3Milpa(ctx: CanvasRenderingContext2D, tone: ToneFn): void {
    // Rich orange-violet twilight sky + setting sun
    PixelFactory.drawDitheredGradient(ctx, 0, 0, 128, 62, [
      tone('#1e1b4b'),
      tone('#6d28d9'),
      tone('#ea580c'),
      tone('#fde047')
    ]);
    ctx.fillStyle = tone('#fef9c3');
    ctx.fillRect(56, 36, 16, 14);

    // Distant Sierra silhouette
    ctx.fillStyle = tone('#311042');
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.lineTo(28, 40);
    ctx.lineTo(62, 52);
    ctx.lineTo(98, 38);
    ctx.lineTo(128, 54);
    ctx.lineTo(128, 64);
    ctx.lineTo(0, 64);
    ctx.fill();

    // Lush Cornfield & Winding Dirt Path (y: 54..96)
    ctx.fillStyle = tone('#14532d');
    ctx.fillRect(0, 54, 128, 42);
    // Winding warm dirt path through the center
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

    // Tall Golden Cornstalks with mazorcas on left & right!
    for (const cx of [4, 12, 20, 28, 96, 104, 112, 120]) {
      ctx.fillStyle = tone('#166534');
      ctx.fillRect(cx, 26, 3, 66);
      ctx.fillStyle = tone('#22c55e');
      ctx.fillRect(cx - 3, 34, 8, 4);
      ctx.fillRect(cx - 2, 48, 8, 4);
      ctx.fillStyle = tone('#facc15');
      ctx.fillRect(cx + 2, 40, 3, 7); // golden mazorca!
      ctx.fillStyle = tone('#fef08a');
      ctx.fillRect(cx, 22, 3, 4); // tassel
    }

    // Friendly Smiling Scarecrow on the left (x: 16, y: 34)
    ctx.fillStyle = tone('#451a03');
    ctx.fillRect(23, 36, 3, 38);
    ctx.fillRect(14, 48, 21, 3);
    ctx.fillStyle = tone('#eab308');
    ctx.fillRect(15, 36, 19, 3); // straw sombrero brim
    ctx.fillRect(19, 32, 11, 4);
    ctx.fillStyle = tone('#e7cba9');
    ctx.fillRect(20, 39, 9, 8);
    ctx.fillStyle = tone('#29161a');
    ctx.fillRect(22, 41, 1, 2);
    ctx.fillRect(26, 41, 1, 2);
    ctx.fillRect(23, 44, 3, 1); // friendly smile!
    ctx.fillStyle = tone('#b91c1c');
    ctx.fillRect(18, 47, 13, 14);
    ctx.fillStyle = tone('#fde047');
    ctx.fillRect(19, 58, 11, 2);

    // Abuelita guiding Emiliano by the hand along the path!
    this.drawAbuelitaBust(ctx, 44, 34, tone, false);
    this.drawEmilianoBust(ctx, 73, 42, tone, 'smile');
    // Guiding hand bridge
    ctx.fillStyle = tone('#ecc0a1');
    ctx.fillRect(67, 60, 8, 4);
  }

  // =========================================================================
  // 4. RECUERDO IV — ORILLA DEL RÍO (128x96)
  // =========================================================================
  private static drawMemory4River(ctx: CanvasRenderingContext2D, tone: ToneFn): void {
    // Starry sapphire night sky
    PixelFactory.drawDitheredGradient(ctx, 0, 0, 128, 44, [
      tone('#040d21'),
      tone('#0c2952'),
      tone('#1d4ed8')
    ]);
    ctx.fillStyle = tone('#e0f2fe');
    ctx.fillRect(24, 10, 12, 12); // Moon above the river
    for (const [sx, sy] of [
      [10, 8],
      [48, 14],
      [84, 9],
      [112, 16]
    ]) {
      ctx.fillStyle = tone('#fef9c3');
      ctx.fillRect(sx, sy, 2, 2);
    }

    // Shimmering River Water on left/mid (y: 42..96)
    PixelFactory.drawDitheredGradient(ctx, 0, 42, 128, 54, [
      tone('#082f49'),
      tone('#0369a1'),
      tone('#0284c7')
    ]);
    // Moonlight reflections across the water
    for (let ry = 46; ry < 92; ry += 6) {
      const rw = 20 - Math.floor((ry - 46) * 0.2);
      ctx.fillStyle = tone('#7dd3fc');
      ctx.fillRect(14 + ((ry * 3) % 10), ry, rw, 2);
      ctx.fillStyle = tone('#ffffff');
      ctx.fillRect(18 + ((ry * 3) % 10), ry, 6, 1);
    }

    // Mossy diagonal riverbank on right & foreground (x: 34..128, y: 56..96)
    ctx.fillStyle = tone('#0f2922');
    ctx.fillRect(34, 58, 94, 38);
    ctx.fillStyle = tone('#14532d');
    ctx.fillRect(38, 60, 90, 36);

    // Lush swaying purple Lavender bushes along the shore!
    for (const lx of [36, 44, 52, 106, 114, 121]) {
      ctx.fillStyle = tone('#166534');
      ctx.fillRect(lx, 50, 3, 12);
      ctx.fillStyle = tone('#7e22ce');
      ctx.fillRect(lx - 1, 42, 5, 9);
      ctx.fillStyle = tone('#c084fc');
      ctx.fillRect(lx, 41, 3, 6);
      ctx.fillStyle = tone('#f3e8ff');
      ctx.fillRect(lx + 1, 41, 1, 2);
    }

    // Abuelita tenderly wiping Emiliano's tear with her embroidered handkerchief!
    this.drawAbuelitaBust(ctx, 52, 30, tone, false);
    this.drawEmilianoBust(ctx, 82, 36, tone, 'tear');

    // Abuelita's gentle arm + embroidered white-and-violet handkerchief touching Emiliano's cheek!
    ctx.fillStyle = tone('#be185d');
    ctx.fillRect(74, 50, 9, 5);
    ctx.fillStyle = tone('#ffffff');
    ctx.fillRect(81, 47, 7, 6);
    ctx.fillStyle = tone('#a855f7');
    ctx.fillRect(83, 49, 3, 2); // violet embroidery!
  }

  // =========================================================================
  // 5. RECUERDO V — LA OFRENDA JUNTOS (128x96)
  // =========================================================================
  private static drawMemory5Ofrenda(ctx: CanvasRenderingContext2D, tone: ToneFn): void {
    // Radiant warm purple-amber sanctuary glow
    PixelFactory.drawDitheredGradient(ctx, 0, 0, 128, 96, [
      tone('#1b0936'),
      tone('#581c87'),
      tone('#c2410c'),
      tone('#fbbf24')
    ]);

    // Cempasúchil Flower Arch framing the background!
    for (let x = 10; x <= 118; x += 8) {
      const ay = Math.round(6 + Math.pow((x - 64) / 54, 2) * 20);
      ctx.fillStyle = tone('#f97316');
      ctx.fillRect(x - 3, ay - 3, 7, 7);
      ctx.fillStyle = tone('#fde047');
      ctx.fillRect(x - 1, ay - 1, 3, 3);
    }
    for (let y = 24; y < 90; y += 8) {
      for (const sx of [10, 118]) {
        ctx.fillStyle = tone('#f97316');
        ctx.fillRect(sx - 3, y, 7, 7);
        ctx.fillStyle = tone('#fde047');
        ctx.fillRect(sx - 1, y + 2, 3, 3);
      }
    }

    // Stepped Ofrenda Table behind them with Pan de Muerto, Calaveritas & Veladoras!
    ctx.fillStyle = tone('#3b0764');
    ctx.fillRect(18, 48, 92, 48);
    ctx.fillStyle = tone('#ec4899');
    ctx.fillRect(18, 48, 92, 4);

    for (const vx of [24, 34, 92, 102]) {
      ctx.fillStyle = tone('#fef3c7');
      ctx.fillRect(vx, 40, 4, 8);
      ctx.fillStyle = tone('#fde047');
      ctx.fillRect(vx + 1, 35, 2, 5);
    }
    // Pan de muerto on left & sugar skull on right
    ctx.fillStyle = tone('#d97706');
    ctx.fillRect(22, 56, 12, 6);
    ctx.fillStyle = tone('#f8fafc');
    ctx.fillRect(96, 55, 7, 7);
    ctx.fillStyle = tone('#ec4899');
    ctx.fillRect(97, 57, 2, 2);
    ctx.fillRect(100, 57, 2, 2);

    // Abuelita and Emiliano closely embracing in warm golden peace!
    this.drawAbuelitaBust(ctx, 42, 32, tone, true);
    this.drawEmilianoBust(ctx, 64, 38, tone, 'peace');
    // Warm hugging arm wrapped across Emiliano's shoulders!
    ctx.fillStyle = tone('#be185d');
    ctx.fillRect(58, 56, 20, 6);
    ctx.fillStyle = tone('#ecc0a1');
    ctx.fillRect(76, 56, 5, 5);
  }
}
