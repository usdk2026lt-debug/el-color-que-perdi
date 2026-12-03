/**
 * SpriteData.ts
 * Hi-Bit Pixel Art with Selective Outlining (Sel-Out) & Expanded Fluid Animations:
 * - Emiliano (24x32 px, 36 frames):
 *   0..3   : idle (4 frames: subtle breathing & blink)
 *   4..11  : run (8 fluid frames: full arm swing, stride, hair & backpack bounce!)
 *   12..13 : jump_up (2 frames)
 *   14..15 : fall (2 frames)
 *   16..17 : dash (2 frames)
 *   18..19 : hurt (2 frames)
 *   20..23 : td_down (4 frames)
 *   24..27 : td_up (4 frames)
 *   28..31 : td_right (4 frames)
 *   32..35 : td_left (4 frames)
 * - Chispa (24x24 px, 8 organic wing-flap & undulating spotted-tail frames!)
 * - Shadows (24x28 px, 6 undulating smoke frames + 2 charge telegraph frames)
 */

export class PixelCanvasGrid {
  public readonly w: number;
  public readonly h: number;
  private data: string[][];

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = Array.from({ length: h }, () => Array(w).fill('.'));
  }

  public set(x: number, y: number, ch: string): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix >= 0 && ix < this.w && iy >= 0 && iy < this.h) {
      this.data[iy][ix] = ch;
    }
  }

  public rect(x: number, y: number, rw: number, rh: number, ch: string): void {
    for (let dy = 0; dy < rh; dy++) {
      for (let dx = 0; dx < rw; dx++) {
        this.set(x + dx, y + dy, ch);
      }
    }
  }

  /**
   * Selective Outlining (Sel-Out): inspects adjacent fill pixels and assigns a hue-shifted dark outline
   * matching the adjacent material rather than flat pure black!
   */
  public selectiveOutline(mapper: (neighborChar: string) => string): void {
    const copy = this.data.map((r) => [...r]);
    const outlineTokens = new Set(['u', 'v', 'n', 'O', 's']);
    const dirs = [
      [0, 1],
      [0, -1],
      [-1, 0],
      [1, 0]
    ];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (copy[y][x] !== '.') continue;
        for (const [dx, dy] of dirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < this.w && ny >= 0 && ny < this.h) {
            const nb = copy[ny][nx];
            if (nb !== '.' && !outlineTokens.has(nb)) {
              this.data[y][x] = mapper(nb);
              break;
            }
          }
        }
      }
    }
  }

  public toRows(): string[] {
    return this.data.map((r) => r.join(''));
  }
}

export function mirrorRowsH(rows: string[]): string[] {
  return rows.map((r) => r.split('').reverse().join(''));
}

const emilianoSelOut = (nb: string): string => {
  if ('RrTtK'.includes(nb)) return 'v'; // Burgundy-wine outline for red shirt & orange shoes
  if ('BbWw'.includes(nb)) return 'n';  // Deep indigo outline for blue backpack & crisp whites
  return 'u';                           // Warm espresso outline for skin, hair & brown shorts
};

const chispaSelOut = (nb: string): string => {
  if ('Wwp'.includes(nb)) return 'v'; // Royal violet outline on wings
  if ('Tst'.includes(nb)) return 'n'; // Deep ocean-indigo outline on tail
  return 'u';                         // Warm burnt-umber outline on body/chest
};

// ============================================================================
// EMILIANO HI-BIT GENERATOR (24x32 px, 36 frames)
// ============================================================================

interface EmilianoSidePose {
  bobY: number;
  leanX: number;
  blink?: boolean;
  hairLift?: number;
  packBounce?: number;
  leftLeg: [number, number];
  rightLeg: [number, number];
  frontArm: [number, number];
  backArm?: [number, number];
  hurt?: boolean;
}

function buildEmilianoSideFrame(pose: EmilianoSidePose): string[] {
  const g = new PixelCanvasGrid(24, 32);
  const bx = 9 + pose.leanX;
  const by = 4 + pose.bobY;
  const pb = pose.packBounce ?? 0;

  // Back arm swing (visible ahead of torso when striding)
  if (pose.backArm) {
    const bax = bx + 4 + pose.backArm[0];
    const bay = by + 11 + pose.backArm[1];
    g.rect(bax, bay, 3, 3, 'r');
    g.rect(bax + 1, bay + 3, 2, 2, 's');
  }

  // Travel Backpack with bounce & rim highlight
  g.rect(bx - 4, by + 10 + pb, 4, 9, 'B');
  g.rect(bx - 3, by + 10 + pb, 3, 3, 'b');

  // Articulated legs
  const drawLeg = (hipX: number, footDX: number, footDY: number, isBack: boolean) => {
    const lx = hipX + footDX;
    const ly = by + 20 + footDY;
    g.rect(hipX, by + 17, 4, 3, isBack ? 'p' : 'P');
    g.rect(lx, ly, 3, 2, isBack ? 's' : 'S');
    g.rect(lx, ly + 2, 3, 2, 'W');
    g.rect(lx, ly + 4, 5, 2, isBack ? 't' : 'T');
  };

  drawLeg(bx + 1, pose.leftLeg[0], pose.leftLeg[1], true);
  drawLeg(bx + 3, pose.rightLeg[0], pose.rightLeg[1], false);

  // Torso: Red shirt + white stripe + dark heart
  g.rect(bx, by + 10, 7, 8, 'R');
  g.rect(bx, by + 10, 2, 8, 'r');
  g.rect(bx + 1, by + 13, 6, 2, 'W');
  g.set(bx + 5, by + 13, 'K');
  g.set(bx + 5, by + 14, 'K');
  g.rect(bx + 1, by + 10, 1, 5, 'b');

  // Head & expressive eyes
  const hy = by;
  const hairLift = pose.hairLift ?? 0;
  g.rect(bx, hy + 3, 8, 7, 'S');
  g.rect(bx, hy + 3, 2, 7, 's');
  g.set(bx + 7, hy + 7, 's');

  if (pose.blink || pose.hurt) {
    g.rect(bx + 4, hy + 6, 3, 1, 'E');
  } else {
    g.rect(bx + 5, hy + 5, 2, 2, 'E');
    g.set(bx + 5, hy + 5, 'w');
  }

  // Voluminous chestnut hair with rim highlights
  g.rect(bx - 2, hy + hairLift, 10, 4, 'h');
  g.rect(bx - 3, hy + 1 + hairLift, 4, 5, 'H');
  g.rect(bx - 1, hy - 1 + hairLift, 6, 2, 'h');
  g.rect(bx + 1, hy - 1 + hairLift, 4, 2, 'L');
  g.set(bx + 8, hy + 2 + hairLift, 'h');
  g.set(bx - 3, hy + 3 + hairLift, 'H');

  // Front arm swing
  const ax = bx + 2 + pose.frontArm[0];
  const ay = by + 11 + pose.frontArm[1];
  g.rect(ax, ay, 3, 3, 'R');
  g.rect(ax, ay + 3, 3, 2, 'S');

  g.selectiveOutline(emilianoSelOut);
  return g.toRows();
}

function buildEmilianoTopDownFrame(dir: 'down' | 'up', step: number): string[] {
  const g = new PixelCanvasGrid(24, 32);
  const bob = step % 2 === 1 ? 1 : 0;
  const leftY = step === 1 ? -1 : step === 3 ? 1 : 0;
  const rightY = step === 1 ? 1 : step === 3 ? -1 : 0;

  const bx = 7;
  const by = 4 + bob;

  g.rect(bx + 1, by + 18 + leftY, 3, 3, 'P');
  g.rect(bx + 1, by + 21 + leftY, 3, 2, 'W');
  g.rect(bx + 1, by + 23 + leftY, 3, 2, 'T');

  g.rect(bx + 6, by + 18 + rightY, 3, 3, 'P');
  g.rect(bx + 6, by + 21 + rightY, 3, 2, 'W');
  g.rect(bx + 6, by + 23 + rightY, 3, 2, 'T');

  g.rect(bx - 2, by + 11 - leftY, 2, 5, 'R');
  g.set(bx - 2, by + 16 - leftY, 'S');
  g.rect(bx + 10, by + 11 - rightY, 2, 5, 'R');
  g.set(bx + 10, by + 16 - rightY, 'S');

  if (dir === 'down') {
    g.rect(bx, by + 10, 10, 8, 'R');
    g.rect(bx, by + 13, 10, 2, 'W');
    g.rect(bx + 4, by + 13, 2, 2, 'K');
    g.rect(bx + 1, by + 10, 1, 4, 'b');
    g.rect(bx + 8, by + 10, 1, 4, 'b');

    g.rect(bx + 1, by + 3, 8, 7, 'S');
    g.rect(bx + 1, by + 8, 8, 2, 's');
    g.rect(bx + 2, by + 5, 2, 2, 'E');
    g.set(bx + 2, by + 5, 'w');
    g.rect(bx + 6, by + 5, 2, 2, 'E');
    g.set(bx + 6, by + 5, 'w');

    g.rect(bx, by, 10, 4, 'h');
    g.rect(bx + 2, by - 1, 6, 2, 'L');
    g.rect(bx - 1, by + 1, 2, 4, 'H');
    g.rect(bx + 9, by + 1, 2, 4, 'H');
  } else {
    g.rect(bx, by + 10, 10, 8, 'r');
    g.rect(bx + 1, by + 10, 8, 8, 'B');
    g.rect(bx + 2, by + 11, 6, 3, 'b');

    g.rect(bx, by, 10, 9, 'H');
    g.rect(bx + 1, by + 1, 8, 6, 'h');
    g.rect(bx + 3, by, 4, 3, 'L');
  }

  g.selectiveOutline(emilianoSelOut);
  return g.toRows();
}

export function buildAllEmilianoFrames(): string[][] {
  const frames: string[][] = [];

  // 0..3: Idle (4 frames: subtle breathing & occasional blink)
  frames.push(buildEmilianoSideFrame({ bobY: 0, leanX: 0, leftLeg: [0, 0], rightLeg: [0, 0], frontArm: [0, 0] }));
  frames.push(buildEmilianoSideFrame({ bobY: 1, leanX: 0, packBounce: 1, leftLeg: [0, -1], rightLeg: [0, -1], frontArm: [0, 0] }));
  frames.push(buildEmilianoSideFrame({ bobY: 1, leanX: 0, leftLeg: [0, -1], rightLeg: [0, -1], frontArm: [0, 1] }));
  frames.push(buildEmilianoSideFrame({ bobY: 0, leanX: 0, blink: true, leftLeg: [0, 0], rightLeg: [0, 0], frontArm: [0, 0] }));

  // 4..11: Run (8 fluid frames with full arm swing, stride, hair & backpack bounce!)
  const runPoses: EmilianoSidePose[] = [
    { bobY: 0, leanX: 1, packBounce: 0, leftLeg: [-4, -2], rightLeg: [3, -1], frontArm: [3, -2], backArm: [-3, 1] },
    { bobY: -1, leanX: 1, hairLift: 1, packBounce: -1, leftLeg: [-3, -2], rightLeg: [2, 0], frontArm: [2, -1], backArm: [-2, 0] },
    { bobY: 1, leanX: 1, packBounce: 1, leftLeg: [-1, 0], rightLeg: [1, -1], frontArm: [1, 0] },
    { bobY: 1, leanX: 1, packBounce: 1, leftLeg: [1, 0], rightLeg: [-1, -2], frontArm: [-1, 1] },
    { bobY: 0, leanX: 1, packBounce: 0, leftLeg: [3, -1], rightLeg: [-4, -2], frontArm: [-3, -2], backArm: [3, -1] },
    { bobY: -1, leanX: 1, hairLift: 1, packBounce: -1, leftLeg: [2, 0], rightLeg: [-3, -2], frontArm: [-2, -1], backArm: [2, 0] },
    { bobY: 1, leanX: 1, packBounce: 1, leftLeg: [1, -1], rightLeg: [-1, 0], frontArm: [-1, 0] },
    { bobY: 1, leanX: 1, packBounce: 1, leftLeg: [-1, -2], rightLeg: [1, 0], frontArm: [1, 1] }
  ];
  runPoses.forEach((p) => frames.push(buildEmilianoSideFrame(p)));

  // 12..13: Jump Up (2 frames — arms lifted, legs tucked)
  frames.push(buildEmilianoSideFrame({ bobY: -2, leanX: 1, packBounce: 1, leftLeg: [-2, -2], rightLeg: [2, -3], frontArm: [3, -3] }));
  frames.push(buildEmilianoSideFrame({ bobY: -2, leanX: 1, hairLift: 1, packBounce: 1, leftLeg: [-2, -3], rightLeg: [3, -3], frontArm: [3, -4] }));

  // 14..15: Fall (2 frames — hair swept up, legs extended down)
  frames.push(buildEmilianoSideFrame({ bobY: -1, leanX: 0, hairLift: -1, packBounce: -1, leftLeg: [-2, 0], rightLeg: [2, 1], frontArm: [-2, -3], backArm: [2, -3] }));
  frames.push(buildEmilianoSideFrame({ bobY: 0, leanX: 0, hairLift: -1, packBounce: -1, leftLeg: [-1, 0], rightLeg: [2, 0], frontArm: [-2, -2], backArm: [2, -2] }));

  // 16..17: Dash (2 horizontal aerodynamic frames)
  frames.push(buildEmilianoSideFrame({ bobY: 1, leanX: 2, hairLift: 1, leftLeg: [-4, -2], rightLeg: [2, -2], frontArm: [-3, 0] }));
  frames.push(buildEmilianoSideFrame({ bobY: 1, leanX: 3, hairLift: 1, leftLeg: [-4, -2], rightLeg: [3, -2], frontArm: [-3, 0] }));

  // 18..19: Hurt (2 frames)
  frames.push(buildEmilianoSideFrame({ bobY: 0, leanX: -1, hurt: true, leftLeg: [1, -1], rightLeg: [-1, 0], frontArm: [2, -2] }));
  frames.push(buildEmilianoSideFrame({ bobY: 1, leanX: -2, hurt: true, leftLeg: [2, -1], rightLeg: [-1, -1], frontArm: [2, -2] }));

  // 20..23: td_down (4)
  for (let s = 0; s < 4; s++) frames.push(buildEmilianoTopDownFrame('down', s));
  // 24..27: td_up (4)
  for (let s = 0; s < 4; s++) frames.push(buildEmilianoTopDownFrame('up', s));
  // 28..31: td_right (4)
  const tdRight = [frames[4], frames[6], frames[8], frames[10]];
  tdRight.forEach((f) => frames.push(f));
  // 32..35: td_left (4)
  tdRight.forEach((f) => frames.push(mirrorRowsH(f)));

  return frames;
}

// ============================================================================
// CHISPA HI-BIT GENERATOR (24x24 px, 8 organic wing-flap & spotted-tail frames)
// ============================================================================

export function buildAllChispaFrames(): string[][] {
  const wingHeights = [-4, -3, -1, 2, 3, 2, 0, -2];
  const tailWaves = [-1, -1, 0, 1, 1, 0, -1, 0];
  const frames: string[][] = [];

  for (let f = 0; f < 8; f++) {
    const g = new PixelCanvasGrid(24, 24);
    const bob = f === 1 || f === 2 ? -1 : f === 5 || f === 6 ? 1 : 0;
    const wy = wingHeights[f];
    const tw = tailWaves[f];

    // Undulating sky-blue spotted tail
    g.rect(2, 11 + bob + tw, 5, 4, 'T');
    g.rect(4, 13 + bob, 4, 3, 's');
    g.set(3, 12 + bob + tw, 't');
    g.set(5, 13 + bob + tw, 't');
    g.set(2, 10 + bob + tw, 'T');

    // Feathered Alebrije Wings
    const wingTop = 9 + bob + wy;
    g.rect(7, wingTop, 6, 4, 'W');
    g.rect(6, wingTop - 1, 4, 2, 'w');
    g.set(8, wingTop + 1, 'p');
    g.set(5, wingTop - 1, 'w');

    // Body & Golden Chest
    g.rect(8, 12 + bob, 8, 5, 'B');
    g.rect(13, 11 + bob, 5, 5, 'C');
    g.rect(14, 15 + bob, 3, 2, 'c');

    // Tucked paws
    g.rect(9, 17 + bob, 2, 2, 'b');
    g.rect(14, 17 + bob, 2, 2, 'b');

    // Expressive Fox/Puppy Head & Rim Highlight
    g.rect(13, 6 + bob, 7, 6, 'B');
    g.rect(14, 6 + bob, 5, 2, 'l');
    g.rect(19, 9 + bob, 3, 3, 'B');
    g.set(21, 9 + bob, 'N');
    g.rect(13, 3 + bob, 2, 3, 'b');
    g.rect(18, 3 + bob, 2, 3, 'b');
    g.rect(16, 8 + bob, 2, 2, 'E');

    g.selectiveOutline(chispaSelOut);
    frames.push(g.toRows());
  }

  return frames;
}

export function buildChispaShootingStarFrames(): string[][] {
  const frames: string[][] = [];
  for (let f = 0; f < 3; f++) {
    const g = new PixelCanvasGrid(36, 20);
    g.rect(1 + f, 9, 8, 2, 'C');
    g.rect(6, 8, 9, 4, 'B');
    g.rect(12, 7, 9, 6, 'P');
    g.rect(17, 6, 8, 8, 'R');
    g.rect(21, 5, 8, 10, 'O');
    g.rect(25, 4, 7, 12, 'Y');
    g.rect(23, 7, 11, 6, 'Y');
    g.rect(28, 2, 2, 16, 'Y');
    g.rect(26, 7, 6, 6, 'W');
    frames.push(g.toRows());
  }
  return frames;
}

// ============================================================================
// SOMBRAS HI-BIT GENERATOR (24x28 px, 3 Archetypes, 8 frames each)
// Note: Base sprite leaves eye sockets subtle so ShadowEnemy's live pupil tracker
// shifts glowing white/crimson pupils smoothly toward Emiliano!
// ============================================================================

export type ShadowSpriteArchetype = 'patrol' | 'stalker' | 'watcher';

export function buildShadowArchetypeFrames(kind: ShadowSpriteArchetype): string[][] {
  const frames: string[][] = [];
  const selOutShadow = () => 's';

  for (let f = 0; f < 8; f++) {
    const g = new PixelCanvasGrid(24, 28);
    const isTelegraph = f >= 6;
    const phase = f % 6;
    const sway = phase < 3 ? phase - 1 : 4 - phase;
    const eyeChar = isTelegraph && f === 6 ? 'R' : 'W';

    if (kind === 'patrol') {
      g.rect(6, 5, 12, 16, 'm');
      g.rect(7, 6, 10, 14, 'D');
      g.rect(8, 3, 8, 3, 'm');
      for (let tx = 6; tx <= 16; tx += 3) {
        const len = 3 + ((tx + phase) % 4);
        g.rect(tx + (sway > 0 ? 1 : 0), 20, 2, len, 'm');
      }
      g.selectiveOutline(selOutShadow);
      if (isTelegraph) {
        g.rect(9, 10, 2, 2, eyeChar);
        g.rect(14, 10, 2, 2, eyeChar);
      }
    } else if (kind === 'stalker') {
      const lean = isTelegraph ? -1 : 1;
      g.rect(5 + lean, 6, 13, 14, 'm');
      g.rect(6 + lean, 7, 11, 12, 'D');
      g.rect(6 + lean, 2, 2, 4, 'm');
      g.rect(15 + lean, 2, 2, 4, 'm');
      g.rect(3, 18 + (phase % 2), 14, 4, 'm');
      g.selectiveOutline(selOutShadow);
      if (isTelegraph) {
        g.rect(9 + lean, 10, 3, 2, eyeChar);
        g.rect(14 + lean, 10, 3, 2, eyeChar);
      }
    } else {
      const wingY = phase < 3 ? 4 + phase : 9 - phase;
      g.rect(2, wingY, 6, 7, 'm');
      g.rect(16, wingY, 6, 7, 'm');
      g.rect(3, wingY + 1, 4, 4, 'D');
      g.rect(17, wingY + 1, 4, 4, 'D');
      g.rect(8, 6, 8, 13, 'D');
      g.rect(10, 19, 4, 4 + (phase % 3), 'm');
      g.selectiveOutline(selOutShadow);
      if (isTelegraph) {
        g.rect(9, 10, 2, 2, eyeChar);
        g.rect(13, 10, 2, 2, eyeChar);
      }
    }

    frames.push(g.toRows());
  }

  return frames;
}

export function buildMemoryPhotoFrames(): string[][] {
  const frames: string[][] = [];
  for (let f = 0; f < 4; f++) {
    const g = new PixelCanvasGrid(18, 20);
    const dy = f === 1 || f === 2 ? -1 : 0;
    g.rect(3, 2 + dy, 12, 15, 'F');
    g.rect(4, 3 + dy, 10, 10, 'B');
    g.rect(7, 4 + dy, 4, 3, 'H');
    g.rect(7, 7 + dy, 4, 3, 'S');
    g.rect(5, 10 + dy, 8, 3, 'R');
    g.selectiveOutline(() => 'O');
    if (f % 2 === 0) {
      g.set(1, 2, 'G');
      g.set(16, 16, 'G');
    } else {
      g.set(16, 2, 'G');
      g.set(1, 16, 'G');
    }
    frames.push(g.toRows());
  }
  return frames;
}
