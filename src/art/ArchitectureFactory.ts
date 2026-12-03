import Phaser from 'phaser';
import { PixelFactory } from './PixelFactory';
import { DEPTH } from '../systems/Depths';

export type ScenicTheme = 'mono' | 'dusk' | 'fiesta';

export type ColonialArchetype =
  | 'adobe_portico'
  | 'casona_2story'
  | 'portales_arches'
  | 'stone_vine_wall'
  | 'stepped_perspective';

interface FacadePalette {
  stuccoBase: string;
  stuccoLight: string;
  stuccoShadow: string;
  stuccoDeep: string;
  zocloBase: string;
  zocloDark: string;
  zocloTrim: string;
  canteraMid: string;
  canteraLight: string;
  canteraShadow: string;
  brickBase: string;
  brickDark: string;
  tileDark: string;
  tileMid: string;
  tileHighlight: string;
  woodDark: string;
  woodMid: string;
  woodLight: string;
  ironDark: string;
  ironRim: string;
  winGlowOuter: string;
  winGlowCore: string;
  winUnlit: string;
  foliageDark: string;
  foliageMid: string;
  flowerA: string;
  flowerB: string;
  litWindows: boolean;
  festiveGarlands: boolean;
}

interface TwinkleDot {
  img: Phaser.GameObjects.Image;
  phase: number;
  speed: number;
  minA: number;
  maxA: number;
}

interface DriftingCloud {
  img: Phaser.GameObjects.Image;
  speed: number;
  wrapW: number;
}

interface OrbitingMoth {
  img: Phaser.GameObjects.Image;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  phase: number;
  speed: number;
}

interface RisingCantoya {
  img: Phaser.GameObjects.Image;
  halo: Phaser.GameObjects.Image;
  baseX: number;
  vy: number;
  phase: number;
}

interface SwayingPennant {
  img: Phaser.GameObjects.Image;
  baseAngle: number;
  phase: number;
}

interface HorizonFirework {
  sparks: Phaser.GameObjects.Image[];
  timer: number;
  duration: number;
  cx: number;
  cy: number;
  active: boolean;
}

export interface DynamicBackdropController {
  registerLampMoths: (lampX: number, lampTopY: number, count?: number) => void;
  addAnchoredPapelSpan: (x1: number, y1: number, x2: number, y2: number, sag?: number) => void;
  update: (time: number, delta: number) => void;
}

const FACADE_PALETTES: Record<ScenicTheme, FacadePalette[]> = {
  mono: [
    {
      stuccoBase: '#2c3040',
      stuccoLight: '#3b4054',
      stuccoShadow: '#1e212d',
      stuccoDeep: '#12141c',
      zocloBase: '#1b1e28',
      zocloDark: '#101219',
      zocloTrim: '#4b5166',
      canteraMid: '#464c61',
      canteraLight: '#646b82',
      canteraShadow: '#262a38',
      brickBase: '#383c4f',
      brickDark: '#202330',
      tileDark: '#191c26',
      tileMid: '#313647',
      tileHighlight: '#555c73',
      woodDark: '#1a1c24',
      woodMid: '#2d3140',
      woodLight: '#494f63',
      ironDark: '#0e1017',
      ironRim: '#586078',
      winGlowOuter: '#353b4f',
      winGlowCore: '#525a73',
      winUnlit: '#161924',
      foliageDark: '#202533',
      foliageMid: '#3a4154',
      flowerA: '#646d85',
      flowerB: '#8690ab',
      litWindows: false,
      festiveGarlands: false
    },
    {
      stuccoBase: '#35394a',
      stuccoLight: '#474c61',
      stuccoShadow: '#242736',
      stuccoDeep: '#151721',
      zocloBase: '#202330',
      zocloDark: '#13151e',
      zocloTrim: '#5a6178',
      canteraMid: '#50566e',
      canteraLight: '#707791',
      canteraShadow: '#2d3142',
      brickBase: '#41465c',
      brickDark: '#262938',
      tileDark: '#1e212e',
      tileMid: '#3a3f54',
      tileHighlight: '#636b85',
      woodDark: '#1c1f29',
      woodMid: '#34384a',
      woodLight: '#525870',
      ironDark: '#10121a',
      ironRim: '#656d87',
      winGlowOuter: '#3c4359',
      winGlowCore: '#5d6682',
      winUnlit: '#181b26',
      foliageDark: '#252a38',
      foliageMid: '#434b61',
      flowerA: '#727b96',
      flowerB: '#9aa3bd',
      litWindows: false,
      festiveGarlands: false
    }
  ],
  dusk: [
    {
      stuccoBase: '#4a1f2c',
      stuccoLight: '#662b38',
      stuccoShadow: '#2f1221',
      stuccoDeep: '#1a0914',
      zocloBase: '#1d132b',
      zocloDark: '#10091a',
      zocloTrim: '#634b66',
      canteraMid: '#594157',
      canteraLight: '#856578',
      canteraShadow: '#301f36',
      brickBase: '#6e2c1e',
      brickDark: '#3d1510',
      tileDark: '#291014',
      tileMid: '#5c241b',
      tileHighlight: '#96452c',
      woodDark: '#241114',
      woodMid: '#47231d',
      woodLight: '#733e2d',
      ironDark: '#0f0917',
      ironRim: '#64537a',
      winGlowOuter: '#d97706',
      winGlowCore: '#fef08a',
      winUnlit: '#1b1129',
      foliageDark: '#16302b',
      foliageMid: '#245243',
      flowerA: '#c2410c',
      flowerB: '#eab308',
      litWindows: true,
      festiveGarlands: false
    },
    {
      stuccoBase: '#2d1b42',
      stuccoLight: '#43285e',
      stuccoShadow: '#1c102e',
      stuccoDeep: '#10081c',
      zocloBase: '#181126',
      zocloDark: '#0d0817',
      zocloTrim: '#574773',
      canteraMid: '#53436b',
      canteraLight: '#7b6894',
      canteraShadow: '#2a1f3d',
      brickBase: '#632923',
      brickDark: '#381414',
      tileDark: '#261117',
      tileMid: '#54231e',
      tileHighlight: '#8c4230',
      woodDark: '#211014',
      woodMid: '#42211d',
      woodLight: '#6b3a2b',
      ironDark: '#0d0814',
      ironRim: '#6f5e8c',
      winGlowOuter: '#ea580c',
      winGlowCore: '#fde047',
      winUnlit: '#170f26',
      foliageDark: '#17332d',
      foliageMid: '#275948',
      flowerA: '#a855f7',
      flowerB: '#f97316',
      litWindows: true,
      festiveGarlands: false
    },
    {
      stuccoBase: '#5c2d1e',
      stuccoLight: '#7d4128',
      stuccoShadow: '#3b1a16',
      stuccoDeep: '#210d0d',
      zocloBase: '#21152b',
      zocloDark: '#120a1a',
      zocloTrim: '#75565e',
      canteraMid: '#664a52',
      canteraLight: '#947173',
      canteraShadow: '#382430',
      brickBase: '#7d341f',
      brickDark: '#471a10',
      tileDark: '#2b1212',
      tileMid: '#63291c',
      tileHighlight: '#a34e2e',
      woodDark: '#261212',
      woodMid: '#4d271d',
      woodLight: '#7a442e',
      ironDark: '#110a17',
      ironRim: '#78627d',
      winGlowOuter: '#f59e0b',
      winGlowCore: '#fef9c3',
      winUnlit: '#1f1226',
      foliageDark: '#1a362b',
      foliageMid: '#2c5e46',
      flowerA: '#ea580c',
      flowerB: '#fde047',
      litWindows: true,
      festiveGarlands: false
    }
  ],
  fiesta: [
    {
      stuccoBase: '#8c233f',
      stuccoLight: '#b33253',
      stuccoShadow: '#59142b',
      stuccoDeep: '#33091a',
      zocloBase: '#2b123d',
      zocloDark: '#180824',
      zocloTrim: '#f59e0b',
      canteraMid: '#8a5a6e',
      canteraLight: '#bd8999',
      canteraShadow: '#4d2b42',
      brickBase: '#9e3b24',
      brickDark: '#591d14',
      tileDark: '#3d1414',
      tileMid: '#7c2d12',
      tileHighlight: '#ea580c',
      woodDark: '#301512',
      woodMid: '#5c2b1e',
      woodLight: '#8c492b',
      ironDark: '#140b21',
      ironRim: '#a78bfa',
      winGlowOuter: '#f97316',
      winGlowCore: '#fef9c3',
      winUnlit: '#291540',
      foliageDark: '#14532d',
      foliageMid: '#22c55e',
      flowerA: '#f97316',
      flowerB: '#fde047',
      litWindows: true,
      festiveGarlands: true
    },
    {
      stuccoBase: '#9a3b18',
      stuccoLight: '#c25425',
      stuccoShadow: '#632010',
      stuccoDeep: '#381008',
      zocloBase: '#311342',
      zocloDark: '#1a0826',
      zocloTrim: '#fbbf24',
      canteraMid: '#8c6258',
      canteraLight: '#c29886',
      canteraShadow: '#4f3030',
      brickBase: '#b04625',
      brickDark: '#662212',
      tileDark: '#401612',
      tileMid: '#853216',
      tileHighlight: '#f97316',
      woodDark: '#2e1410',
      woodMid: '#57281a',
      woodLight: '#874527',
      ironDark: '#160b24',
      ironRim: '#fde047',
      winGlowOuter: '#f59e0b',
      winGlowCore: '#ffffff',
      winUnlit: '#2b163d',
      foliageDark: '#166534',
      foliageMid: '#4ade80',
      flowerA: '#ec4899',
      flowerB: '#fde047',
      litWindows: true,
      festiveGarlands: true
    },
    {
      stuccoBase: '#4c1d7a',
      stuccoLight: '#6b2ba3',
      stuccoShadow: '#301052',
      stuccoDeep: '#1b0730',
      zocloBase: '#220d38',
      zocloDark: '#120521',
      zocloTrim: '#38bdf8',
      canteraMid: '#73568f',
      canteraLight: '#a68bc2',
      canteraShadow: '#3f2a59',
      brickBase: '#8f3529',
      brickDark: '#4f1816',
      tileDark: '#38131a',
      tileMid: '#782c1e',
      tileHighlight: '#f97316',
      woodDark: '#2b1217',
      woodMid: '#542621',
      woodLight: '#854230',
      ironDark: '#11081f',
      ironRim: '#7dd3fc',
      winGlowOuter: '#fb923c',
      winGlowCore: '#fef08a',
      winUnlit: '#221138',
      foliageDark: '#155e36',
      foliageMid: '#34d399',
      flowerA: '#f97316',
      flowerB: '#f472b6',
      litWindows: true,
      festiveGarlands: true
    }
  ]
};

/**
 * ArchitectureFactory:
 * Pre-renders modular Hi-Bit Mexican Colonial facades, catenary cut-paper garlands,
 * swaying plaza trees, fountains, street archways, wrought-iron lamps, and 5-layer parallax
 * canvases ONCE during `BootScene` so runtime scenes maintain a rock-solid 60 FPS!
 */
export class ArchitectureFactory {
  public static generateAllAssets(scene: Phaser.Scene): void {
    const themes: ScenicTheme[] = ['mono', 'dusk', 'fiesta'];
    const archetypes: ColonialArchetype[] = [
      'adobe_portico',
      'casona_2story',
      'portales_arches',
      'stone_vine_wall',
      'stepped_perspective'
    ];

    for (const theme of themes) {
      const pals = FACADE_PALETTES[theme];
      for (let v = 0; v < pals.length; v++) {
        const pal = pals[v];
        for (const arch of archetypes) {
          this.generateColonialFacade(scene, `arch_${arch}_${theme}_${v}`, arch, pal, v);
        }
      }
      this.generateCatenaryPapelSheet(scene, theme);
      this.generateIndividualPapelPennants(scene, theme);
      this.generateSwayingTreeSheet(scene, theme);
      this.generatePlazaProps(scene, theme);
      this.generateFiveLayerParallaxTextures(scene, theme);
    }

    this.generateEmilianoHomeCutaway(scene);
    this.generateWroughtLampsAndFog(scene);
    this.generateGrandOfrendaAndTapete(scene);
    this.generateZocaloFiestaLandmarks(scene);
  }

  public static getHouseKey(theme: ScenicTheme, archetype: ColonialArchetype, variant = 0): string {
    const count = FACADE_PALETTES[theme].length;
    return `arch_${archetype}_${theme}_${((variant % count) + count) % count}`;
  }

  // =========================================================================
  // 1. MODULAR HI-BIT COLONIAL FACADES (5 ARCHETYPES + EMILIANO CUTAWAY)
  // =========================================================================

  private static drawWeatheredStuccoBox(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    pal: FacadePalette,
    seed: number,
    withQuoins = true
  ): void {
    ctx.fillStyle = pal.stuccoDeep;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = pal.stuccoBase;
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);

    // Subtle upper shadow under roof eave & gentle lower moisture darkening
    ctx.fillStyle = pal.stuccoShadow;
    ctx.fillRect(x + 1, y + 1, w - 2, 5);
    ctx.fillRect(x + 1, y + h - 22, w - 2, 21);

    // Micro-tonal stucco patches (zero flat plastic blocks!)
    for (let i = 0; i < 18; i++) {
      const px = x + 6 + ((i * 23 + seed * 11) % Math.max(8, w - 18));
      const py = y + 8 + ((i * 17 + seed * 7) % Math.max(8, h - 28));
      ctx.fillStyle = i % 2 === 0 ? pal.stuccoLight : pal.stuccoShadow;
      ctx.fillRect(px, py, 4 + (i % 4), 2 + (i % 2));
    }

    // Exposed 4–5 adobe bricks peeking through peeled plaster!
    const bx = x + 14 + ((seed * 29) % Math.max(12, w - 42));
    const by = y + h - 34 - ((seed * 13) % 18);
    ctx.fillStyle = pal.stuccoShadow;
    ctx.fillRect(bx - 1, by - 1, 16, 10);
    ctx.fillStyle = pal.brickDark;
    ctx.fillRect(bx, by, 14, 8);
    ctx.fillStyle = pal.brickBase;
    ctx.fillRect(bx + 1, by + 1, 5, 2);
    ctx.fillRect(bx + 7, by + 1, 6, 2);
    ctx.fillRect(bx + 2, by + 4, 6, 2);
    ctx.fillRect(bx + 9, by + 4, 4, 2);

    // Fine hairline stucco crack
    const cx = x + w - 22 - ((seed * 9) % 16);
    const cy = y + 18 + ((seed * 5) % 14);
    ctx.fillStyle = pal.stuccoDeep;
    ctx.fillRect(cx, cy, 1, 6);
    ctx.fillRect(cx + 1, cy + 5, 2, 1);
    ctx.fillRect(cx + 2, cy + 6, 1, 5);

    // Volcanic stone Zoclo / Guardapolvo along base (15px tall)
    const zy = y + h - 15;
    ctx.fillStyle = pal.zocloDark;
    ctx.fillRect(x, zy, w, 15);
    ctx.fillStyle = pal.zocloTrim;
    ctx.fillRect(x, zy, w, 2);
    for (let sx = x + 1; sx < x + w - 4; sx += 9) {
      const sw = 6 + ((sx * 3) % 4);
      ctx.fillStyle = sx % 18 === 1 ? pal.canteraShadow : pal.zocloBase;
      ctx.fillRect(sx, zy + 3, Math.min(sw, x + w - 1 - sx), 5);
      ctx.fillRect(sx + 2, zy + 9, Math.min(sw - 1, x + w - 1 - sx - 2), 5);
    }

    // Cantera corner quoins (esquineros de cantera)
    if (withQuoins) {
      for (let qy = y + 4; qy < zy - 2; qy += 6) {
        const longBlock = ((qy - y) / 6) % 2 === 0;
        const qw = longBlock ? 6 : 4;
        ctx.fillStyle = pal.canteraShadow;
        ctx.fillRect(x, qy, qw + 1, 5);
        ctx.fillRect(x + w - qw - 1, qy, qw + 1, 5);
        ctx.fillStyle = pal.canteraMid;
        ctx.fillRect(x + 1, qy, qw - 1, 4);
        ctx.fillRect(x + w - qw, qy, qw - 1, 4);
        ctx.fillStyle = pal.canteraLight;
        ctx.fillRect(x + 1, qy, qw - 2, 1);
        ctx.fillRect(x + w - qw, qy, qw - 2, 1);
      }
    }
  }

  private static drawClayTileRoof(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    pal: FacadePalette,
    withChimney = false,
    withSleepingCat = false
  ): void {
    // Optional colonial brick/stucco chimney above roof
    if (withChimney) {
      const chX = x + w - 24;
      ctx.fillStyle = pal.stuccoShadow;
      ctx.fillRect(chX, y - 11, 9, 12);
      ctx.fillStyle = pal.stuccoBase;
      ctx.fillRect(chX + 1, y - 10, 6, 10);
      ctx.fillStyle = pal.canteraLight;
      ctx.fillRect(chX - 1, y - 12, 11, 2);
    }

    // Sloped terracotta tile courses + individual curved barrel tiles (tejas de barro)
    ctx.fillStyle = pal.tileDark;
    ctx.fillRect(x - 3, y, w + 6, 11);
    ctx.fillStyle = pal.tileMid;
    ctx.fillRect(x - 2, y + 1, w + 4, 8);

    for (let tx = x - 2; tx < x + w + 1; tx += 6) {
      ctx.fillStyle = pal.tileHighlight;
      ctx.fillRect(tx, y + 1, 4, 2);
      ctx.fillRect(tx, y + 5, 4, 2);
      ctx.fillStyle = pal.tileDark;
      ctx.fillRect(tx + 4, y + 2, 2, 8);
    }

    // Projected dark eave shadow + protruding wooden viga beams (aleros)
    ctx.fillStyle = pal.stuccoDeep;
    ctx.fillRect(x, y + 11, w, 4);
    for (let vx = x + 6; vx < x + w - 4; vx += 12) {
      ctx.fillStyle = pal.woodDark;
      ctx.fillRect(vx, y + 10, 3, 4);
      ctx.fillStyle = pal.woodLight;
      ctx.fillRect(vx, y + 10, 2, 2);
    }

    // Optional curled-up sleeping cat silhouette on the warm tiles!
    if (withSleepingCat) {
      const catX = x + 18;
      const catY = y - 4;
      ctx.fillStyle = pal.ironDark;
      ctx.fillRect(catX, catY + 1, 7, 4);
      ctx.fillRect(catX + 5, catY - 1, 3, 3);
      ctx.fillRect(catX + 5, catY - 2, 1, 1); // tiny ear
      ctx.fillRect(catX + 7, catY - 2, 1, 1); // tiny ear
      ctx.fillRect(catX - 2, catY + 3, 3, 1); // curled tail
    }

    if (pal.festiveGarlands) {
      for (let gx = x + 4; gx < x + w - 6; gx += 8) {
        const sag = Math.round(Math.sin(((gx - x) / w) * Math.PI) * 3);
        ctx.fillStyle = gx % 16 === 4 ? pal.flowerB : pal.flowerA;
        ctx.fillRect(gx, y + 12 + sag, 4, 3);
      }
    }
  }

  private static drawDetailedWindow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    pal: FacadePalette,
    withShutters = true,
    withIronGrille = true
  ): void {
    // Carved cantera surround + sill shadow
    ctx.fillStyle = pal.canteraShadow;
    ctx.fillRect(x - 2, y - 2, w + 4, h + 5);
    ctx.fillStyle = pal.canteraMid;
    ctx.fillRect(x - 2, y - 2, w + 4, h + 3);
    ctx.fillStyle = pal.canteraLight;
    ctx.fillRect(x - 3, y - 3, w + 6, 2);
    ctx.fillRect(x - 3, y + h, w + 6, 2);

    // Glass interior (warm glow gradient + curtain & pot silhouette!)
    if (pal.litWindows) {
      ctx.fillStyle = pal.winGlowOuter;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = pal.winGlowCore;
      ctx.fillRect(x + 2, y + 2, w - 4, h - 5);
      // Subtle curtain drapes on upper corners & small flowerpot silhouette at bottom!
      ctx.fillStyle = pal.winGlowOuter;
      ctx.fillRect(x, y, 3, Math.floor(h * 0.6));
      ctx.fillRect(x + w - 3, y, 3, Math.floor(h * 0.6));
      ctx.fillStyle = pal.woodDark;
      ctx.fillRect(x + Math.floor(w / 2) - 2, y + h - 4, 4, 4);
      ctx.fillRect(x + Math.floor(w / 2) - 3, y + h - 6, 6, 2);
    } else {
      ctx.fillStyle = pal.winUnlit;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = pal.winGlowOuter;
      ctx.fillRect(x + 1, y + 1, 4, h - 3);
      ctx.fillStyle = pal.winGlowCore;
      ctx.fillRect(x + 2, y + 2, 2, 5);
    }

    // 6-pane wooden mullions
    ctx.fillStyle = pal.woodDark;
    ctx.fillRect(x + Math.floor(w / 2), y, 1, h);
    ctx.fillRect(x, y + Math.floor(h / 3), w, 1);
    ctx.fillRect(x, y + Math.floor((h * 2) / 3), w, 1);

    // Half-open louvered wooden shutters (postigos)
    if (withShutters) {
      ctx.fillStyle = pal.woodDark;
      ctx.fillRect(x - 6, y, 5, h);
      ctx.fillRect(x + w + 1, y, 5, h);
      ctx.fillStyle = pal.woodMid;
      ctx.fillRect(x - 5, y + 1, 3, h - 2);
      ctx.fillRect(x + w + 2, y + 1, 3, h - 2);
      ctx.fillStyle = pal.woodLight;
      for (let sy = y + 3; sy < y + h - 2; sy += 3) {
        ctx.fillRect(x - 5, sy, 3, 1);
        ctx.fillRect(x + w + 2, sy, 3, 1);
      }
    }

    // Fine wrought-iron window grille (reja)
    if (withIronGrille) {
      ctx.fillStyle = pal.ironDark;
      ctx.fillRect(x - 1, y + 2, w + 2, 1);
      ctx.fillRect(x - 1, y + h - 2, w + 2, 1);
      for (let rx = x + 2; rx < x + w; rx += 4) {
        ctx.fillRect(rx, y - 1, 1, h + 2);
      }
    }
  }

  private static drawWroughtBalcony(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    pal: FacadePalette
  ): void {
    // Stone balcony slab + scrolled iron corbel brackets (ménsulas) + cast shadow
    ctx.fillStyle = pal.stuccoDeep;
    ctx.fillRect(x + 1, y + 13, w - 2, 4);
    ctx.fillStyle = pal.canteraMid;
    ctx.fillRect(x, y + 10, w, 3);
    ctx.fillStyle = pal.canteraLight;
    ctx.fillRect(x, y + 10, w, 1);

    ctx.fillStyle = pal.ironDark;
    ctx.fillRect(x + 4, y + 13, 3, 5);
    ctx.fillRect(x + 5, y + 18, 2, 2);
    ctx.fillRect(x + w - 7, y + 13, 3, 5);
    ctx.fillRect(x + w - 7, y + 18, 2, 2);

    // Wrought-iron top rail + vertical balusters + rim highlight
    ctx.fillStyle = pal.ironDark;
    ctx.fillRect(x, y, w, 2);
    ctx.fillRect(x, y + 9, w, 1);
    for (let bx = x + 1; bx < x + w; bx += 3) {
      ctx.fillRect(bx, y + 1, 1, 9);
    }
    ctx.fillStyle = pal.ironRim;
    ctx.fillRect(x + 1, y, w - 2, 1);

    // Clay flowerpots (macetas de barro) with trailing vines & blossoms!
    for (const px of [x + 5, x + w - 12]) {
      ctx.fillStyle = pal.brickBase;
      ctx.fillRect(px, y + 6, 6, 4);
      ctx.fillStyle = pal.foliageDark;
      ctx.fillRect(px - 1, y + 3, 8, 4);
      ctx.fillStyle = pal.foliageMid;
      ctx.fillRect(px, y + 2, 6, 3);
      ctx.fillRect(px + 1, y + 11, 2, 5); // cascading vine!
      ctx.fillRect(px + 4, y + 11, 1, 4);
      ctx.fillStyle = pal.flowerA;
      ctx.fillRect(px + 1, y + 2, 2, 2);
      ctx.fillStyle = pal.flowerB;
      ctx.fillRect(px + 4, y + 3, 2, 2);
    }

    // Lush cempasúchil garland draped across balcony in Level 5!
    if (pal.festiveGarlands) {
      for (let gx = x + 2; gx < x + w - 4; gx += 4) {
        const drop = Math.round(Math.sin(((gx - x) / w) * Math.PI) * 4);
        ctx.fillStyle = gx % 8 === 2 ? '#fde047' : '#f97316';
        ctx.fillRect(gx, y + 2 + drop, 3, 3);
      }
    }
  }

  private static drawColonialDoor(
    ctx: CanvasRenderingContext2D,
    x: number,
    bottomY: number,
    w: number,
    h: number,
    pal: FacadePalette
  ): void {
    const topY = bottomY - h;

    // Arched cantera surround (arco de medio punto)
    ctx.fillStyle = pal.canteraShadow;
    ctx.fillRect(x - 4, topY + 3, w + 8, h - 3);
    ctx.fillRect(x - 2, topY - 1, w + 4, 5);
    ctx.fillStyle = pal.canteraMid;
    ctx.fillRect(x - 3, topY + 3, w + 6, h - 4);
    ctx.fillRect(x - 1, topY, w + 2, 4);
    ctx.fillStyle = pal.canteraLight;
    ctx.fillRect(x + Math.floor(w / 2) - 2, topY - 2, 4, 4); // Keystone (clave)

    // Planked dark colonial timber door + iron studs & knockers
    ctx.fillStyle = pal.woodDark;
    ctx.fillRect(x, topY + 2, w, h - 4);
    ctx.fillStyle = pal.woodMid;
    ctx.fillRect(x + 1, topY + 3, w - 2, h - 6);

    ctx.fillStyle = pal.woodDark;
    ctx.fillRect(x + Math.floor(w / 2), topY + 2, 1, h - 4);
    ctx.fillRect(x + 2, topY + 6, w - 4, 1);
    ctx.fillRect(x + 2, topY + Math.floor(h * 0.55), w - 4, 1);

    ctx.fillStyle = pal.ironDark;
    for (const sy of [topY + 9, topY + 18]) {
      ctx.fillRect(x + 3, sy, 2, 2);
      ctx.fillRect(x + w - 5, sy, 2, 2);
    }

    // Carved stone threshold step
    ctx.fillStyle = pal.canteraLight;
    ctx.fillRect(x - 4, bottomY - 2, w + 8, 2);

    // Warm light spill beneath door in Levels 2 & 5!
    if (pal.litWindows) {
      ctx.fillStyle = pal.winGlowCore;
      ctx.fillRect(x + 1, bottomY - 3, w - 2, 1);
      ctx.fillStyle = pal.winGlowOuter;
      ctx.fillRect(x - 2, bottomY - 1, w + 4, 1);
    }
  }

  private static generateColonialFacade(
    scene: Phaser.Scene,
    key: string,
    archetype: ColonialArchetype,
    pal: FacadePalette,
    seed: number
  ): void {
    if (scene.textures.exists(key)) return;

    if (archetype === 'adobe_portico') {
      const w = 124;
      const h = 112;
      const tex = scene.textures.createCanvas(key, w, h)!;
      const ctx = tex.getContext();

      this.drawWeatheredStuccoBox(ctx, 4, 22, 116, 90, pal, seed, true);
      this.drawClayTileRoof(ctx, 3, 12, 118, pal, true, seed % 2 === 0);

      // Left window with shutters & grille
      this.drawDetailedWindow(ctx, 20, 52, 20, 26, pal, true, true);

      // Right wooden portico sheltering colonial door!
      ctx.fillStyle = pal.stuccoDeep;
      ctx.fillRect(58, 42, 56, 56);
      this.drawClayTileRoof(ctx, 56, 34, 60, pal, false, false);
      for (const px of [60, 108]) {
        ctx.fillStyle = pal.woodDark;
        ctx.fillRect(px, 45, 4, 65);
        ctx.fillStyle = pal.woodMid;
        ctx.fillRect(px + 1, 45, 2, 65);
        ctx.fillStyle = pal.woodLight;
        ctx.fillRect(px - 2, 45, 8, 3); // wooden corbel zapata
      }
      this.drawColonialDoor(ctx, 74, 112, 22, 42, pal);

      tex.refresh();
    } else if (archetype === 'casona_2story') {
      const w = 148;
      const h = 158;
      const tex = scene.textures.createCanvas(key, w, h)!;
      const ctx = tex.getContext();

      this.drawWeatheredStuccoBox(ctx, 4, 20, 140, 138, pal, seed + 3, true);

      // Colonial stepped parapet (pretil) + finials + tile cornice + rooftop tinaja!
      ctx.fillStyle = pal.canteraShadow;
      ctx.fillRect(4, 10, 140, 10);
      ctx.fillStyle = pal.stuccoBase;
      ctx.fillRect(6, 12, 136, 8);
      ctx.fillStyle = pal.canteraLight;
      ctx.fillRect(3, 9, 142, 2);
      ctx.fillRect(68, 5, 12, 5); // central crest
      ctx.fillRect(8, 6, 6, 4);
      ctx.fillRect(134, 6, 6, 4);
      // Clay tinaja pot on rooftop
      ctx.fillStyle = pal.brickBase;
      ctx.fillRect(28, 3, 7, 6);
      ctx.fillStyle = pal.foliageMid;
      ctx.fillRect(27, 0, 9, 4);

      this.drawClayTileRoof(ctx, 3, 18, 142, pal, false, false);

      // Horizontal floor-dividing cantera moldura + shadow
      ctx.fillStyle = pal.canteraLight;
      ctx.fillRect(3, 86, 142, 2);
      ctx.fillStyle = pal.canteraMid;
      ctx.fillRect(4, 88, 140, 3);
      ctx.fillStyle = pal.stuccoDeep;
      ctx.fillRect(4, 91, 140, 3);

      // Upper floor: 2 French doors + ornate wrought-iron balconies with hanging plants!
      this.drawDetailedWindow(ctx, 26, 42, 22, 34, pal, true, false);
      this.drawWroughtBalcony(ctx, 18, 68, 38, pal);

      this.drawDetailedWindow(ctx, 100, 42, 22, 34, pal, true, false);
      this.drawWroughtBalcony(ctx, 92, 68, 38, pal);

      // Ground floor: Grand double door + 2 barred side windows
      this.drawDetailedWindow(ctx, 18, 104, 18, 24, pal, false, true);
      this.drawColonialDoor(ctx, 60, 158, 28, 48, pal);
      this.drawDetailedWindow(ctx, 112, 104, 18, 24, pal, false, true);

      tex.refresh();
    } else if (archetype === 'portales_arches') {
      const w = 164;
      const h = 140;
      const tex = scene.textures.createCanvas(key, w, h)!;
      const ctx = tex.getContext();

      this.drawWeatheredStuccoBox(ctx, 4, 18, 156, 122, pal, seed + 7, true);
      this.drawClayTileRoof(ctx, 2, 9, 160, pal, true, true);

      // Upper gallery windows
      for (const wx of [24, 72, 120]) {
        this.drawDetailedWindow(ctx, wx, 36, 20, 24, pal, true, true);
      }

      // Cornice above the 3 Portales arches
      ctx.fillStyle = pal.canteraLight;
      ctx.fillRect(3, 74, 158, 2);
      ctx.fillStyle = pal.canteraMid;
      ctx.fillRect(4, 76, 156, 3);

      // 3 Recessed Colonial Arches (Portales) with pillars, keystones & inner hanging lanterns!
      for (let i = 0; i < 3; i++) {
        const ax = 16 + i * 46;
        const aw = 38;
        const ay = 84;
        // Deep shadowed arcade interior
        ctx.fillStyle = pal.stuccoDeep;
        ctx.fillRect(ax + 3, ay + 6, aw - 6, 50);
        ctx.fillRect(ax + 6, ay + 2, aw - 12, 6);

        // Recessed shop/courtyard door inside middle/side arches
        if (i === 1) {
          this.drawColonialDoor(ctx, ax + 10, 140, 18, 36, pal);
        } else {
          this.drawDetailedWindow(ctx, ax + 11, 100, 16, 20, pal, false, true);
        }

        // Hanging arcade lantern at arch crown
        ctx.fillStyle = pal.ironDark;
        ctx.fillRect(ax + 18, ay + 2, 2, 6);
        ctx.fillStyle = pal.litWindows ? pal.winGlowCore : pal.canteraMid;
        ctx.fillRect(ax + 17, ay + 8, 4, 4);

        // Cantera pillar & arch ring
        ctx.fillStyle = pal.canteraMid;
        ctx.fillRect(ax - 2, ay + 6, 6, 50);
        ctx.fillRect(ax + aw - 4, ay + 6, 6, 50);
        ctx.fillRect(ax + 2, ay, aw - 4, 5);
        ctx.fillStyle = pal.canteraLight;
        ctx.fillRect(ax - 3, ay + 6, 8, 2); // Capital
        ctx.fillRect(ax + aw - 5, ay + 6, 8, 2);
        ctx.fillRect(ax + 17, ay - 2, 4, 5); // Keystone
      }

      tex.refresh();
    } else if (archetype === 'stone_vine_wall') {
      const w = 112;
      const h = 102;
      const tex = scene.textures.createCanvas(key, w, h)!;
      const ctx = tex.getContext();

      // Coursed stone masonry wall
      this.drawWeatheredStuccoBox(ctx, 4, 28, 104, 74, pal, seed + 11, false);
      ctx.fillStyle = pal.canteraLight;
      ctx.fillRect(2, 26, 108, 3);

      // Stone pilasters with clay flowerpots on top!
      for (const px of [4, 40, 66, 100]) {
        ctx.fillStyle = pal.canteraMid;
        ctx.fillRect(px, 22, 8, 80);
        ctx.fillStyle = pal.canteraLight;
        ctx.fillRect(px - 1, 20, 10, 3);
        ctx.fillStyle = pal.brickBase;
        ctx.fillRect(px + 1, 14, 6, 6);
        ctx.fillStyle = pal.foliageMid;
        ctx.fillRect(px, 10, 8, 5);
        ctx.fillStyle = pal.flowerA;
        ctx.fillRect(px + 2, 9, 3, 2);
      }

      // Central ornate wrought-iron courtyard gate (reja)
      ctx.fillStyle = pal.stuccoDeep;
      ctx.fillRect(48, 32, 18, 70);
      if (pal.litWindows) {
        ctx.fillStyle = pal.winGlowOuter;
        ctx.fillRect(54, 48, 6, 8);
        ctx.fillStyle = pal.winGlowCore;
        ctx.fillRect(56, 50, 2, 4);
      }
      ctx.fillStyle = pal.ironDark;
      ctx.fillRect(48, 30, 18, 3);
      ctx.fillRect(48, 64, 18, 2);
      for (let rx = 49; rx < 66; rx += 3) {
        ctx.fillRect(rx, 28, 1, 74);
      }

      // Lush cascading vines & bougainvillea clusters!
      for (const vx of [14, 24, 76, 88]) {
        const vh = 28 + ((vx * 5) % 22);
        ctx.fillStyle = pal.foliageDark;
        ctx.fillRect(vx - 2, 26, 9, vh);
        ctx.fillStyle = pal.foliageMid;
        ctx.fillRect(vx - 1, 25, 7, vh - 4);
        ctx.fillStyle = pal.flowerA;
        ctx.fillRect(vx, 30, 3, 3);
        ctx.fillRect(vx + 2, 42, 3, 3);
        ctx.fillStyle = pal.flowerB;
        ctx.fillRect(vx + 3, 35, 2, 2);
      }

      tex.refresh();
    } else {
      // 'stepped_perspective': Two adjoined houses at stepped heights with 3D perspective side return!
      const w = 156;
      const h = 150;
      const tex = scene.textures.createCanvas(key, w, h)!;
      const ctx = tex.getContext();

      // Perspective shaded side wall of the taller left house!
      ctx.fillStyle = pal.stuccoShadow;
      ctx.fillRect(82, 18, 12, 132);
      ctx.fillStyle = pal.tileDark;
      ctx.fillRect(82, 10, 13, 10);

      // Lower right house (x: 88..152, y: 46..150)
      this.drawWeatheredStuccoBox(ctx, 88, 46, 64, 104, pal, seed + 15, true);
      this.drawClayTileRoof(ctx, 86, 37, 67, pal, false, true);
      this.drawDetailedWindow(ctx, 108, 66, 20, 24, pal, true, true);
      this.drawColonialDoor(ctx, 109, 150, 20, 38, pal);

      // Taller left house (x: 4..84, y: 18..150)
      this.drawWeatheredStuccoBox(ctx, 4, 18, 80, 132, pal, seed + 19, true);
      this.drawClayTileRoof(ctx, 2, 9, 84, pal, true, false);
      this.drawDetailedWindow(ctx, 32, 34, 22, 32, pal, true, false);
      this.drawWroughtBalcony(ctx, 24, 58, 38, pal);
      this.drawColonialDoor(ctx, 20, 150, 22, 42, pal);
      this.drawDetailedWindow(ctx, 54, 102, 16, 22, pal, false, true);

      tex.refresh();
    }
  }

  private static generateEmilianoHomeCutaway(scene: Phaser.Scene): void {
    const key = 'house_emiliano_cutaway';
    if (scene.textures.exists(key)) return;
    const pal = FACADE_PALETTES.mono[0];
    const w = 404;
    const h = 148;
    const tex = scene.textures.createCanvas(key, w, h)!;
    const ctx = tex.getContext();

    // Exterior masonry frame + clay tile roof with chimney & overhanging viga aleros
    this.drawWeatheredStuccoBox(ctx, 6, 20, 392, 128, pal, 42, true);
    this.drawClayTileRoof(ctx, 2, 10, 400, pal, true, true);

    // Warm poetic cutaway interior room (x: 18..384, y: 30..144)
    ctx.fillStyle = '#171924';
    ctx.fillRect(18, 30, 366, 114);
    ctx.fillStyle = '#222536';
    ctx.fillRect(20, 32, 362, 96);

    // Interior wooden ceiling vigas
    for (let vx = 26; vx < 380; vx += 24) {
      ctx.fillStyle = '#12141d';
      ctx.fillRect(vx, 30, 6, 7);
      ctx.fillStyle = '#32374a';
      ctx.fillRect(vx + 1, 31, 4, 4);
    }

    // Interior dado wainscot + stone floor trim
    ctx.fillStyle = '#1a1d2b';
    ctx.fillRect(20, 114, 362, 30);
    ctx.fillStyle = '#3e4459';
    ctx.fillRect(20, 113, 362, 2);

    // Window looking out into the misty pueblo + kitchen shelf with clay jarritos!
    this.drawDetailedWindow(ctx, 74, 56, 26, 30, pal, true, true);
    ctx.fillStyle = '#353a4f';
    ctx.fillRect(128, 62, 52, 3);
    for (const jx of [134, 148, 164]) {
      ctx.fillStyle = '#4f566e';
      ctx.fillRect(jx, 54, 7, 8);
      ctx.fillStyle = '#6c748f';
      ctx.fillRect(jx + 1, 55, 3, 4);
    }

    // Carved wooden dining table (supports the cold chocolate cup at x=164!)
    ctx.fillStyle = '#2e3345';
    ctx.fillRect(136, 140, 44, 4);
    ctx.fillRect(140, 143, 4, 5);
    ctx.fillRect(172, 143, 4, 5);

    // Woven rug on the floor + empty memory picture frames on the wall!
    ctx.fillStyle = '#2c3145';
    ctx.fillRect(202, 142, 62, 4);
    ctx.fillStyle = '#4c536b';
    ctx.fillRect(210, 143, 46, 2);
    for (const fx of [214, 240]) {
      ctx.fillStyle = '#3f455c';
      ctx.fillRect(fx, 58, 16, 20);
      ctx.fillStyle = '#181a26';
      ctx.fillRect(fx + 2, 60, 12, 16);
    }

    // Sacred Home Altar table (under the sole warm candle at altarX = 316 => local x = 308!)
    ctx.fillStyle = '#32374a';
    ctx.fillRect(280, 134, 56, 14);
    ctx.fillStyle = '#555d78';
    ctx.fillRect(278, 133, 60, 3);
    // Cut-paper altar runner silhouette
    for (let rx = 282; rx < 334; rx += 6) {
      ctx.fillRect(rx, 136, 4, 3);
    }

    tex.refresh();
  }

  // =========================================================================
  // 2. AUTHENTIC CATENARY PAPEL PICADO, SWAYING TREES & PLAZA PROPS
  // =========================================================================

  private static generateCatenaryPapelSheet(scene: Phaser.Scene, theme: ScenicTheme): void {
    const key = `catenary_papel_${theme}`;
    if (scene.textures.exists(key)) return;

    const frameW = 136;
    const frameH = 36;
    const canvas = document.createElement('canvas');
    canvas.width = frameW * 3;
    canvas.height = frameH;
    const ctx = canvas.getContext('2d')!;

    const colors =
      theme === 'mono'
        ? ['#475569', '#64748b', '#52525b', '#71717a']
        : theme === 'dusk'
          ? ['#9333ea', '#ea580c', '#eab308', '#db2777']
          : ['#ec4899', '#facc15', '#06b6d4', '#f97316', '#a855f7', '#4ade80'];

    for (let f = 0; f < 3; f++) {
      const ox = f * frameW;

      // Real catenary cord curve sagging smoothly between facades!
      ctx.fillStyle = theme === 'mono' ? '#94a3b8' : '#fef3c7';
      for (let x = 0; x < frameW; x++) {
        const u = (x - frameW / 2) / (frameW / 2); // -1..1
        const sagY = Math.round(2 + (1 - u * u) * 10);
        ctx.fillRect(ox + x, sagY, 1, 1);
      }

      // 7 cut-out papel picado flags hanging along the catenary curve, waving in phase!
      for (let i = 0; i < 7; i++) {
        const fx = 8 + i * 18;
        const u = (fx + 7 - frameW / 2) / (frameW / 2);
        const cordY = Math.round(2 + (1 - u * u) * 10);
        const wave = Math.round(Math.sin((f * Math.PI * 2) / 3 + i * 0.9) * 1.6);
        const bw = 14;
        const bh = 13 + Math.min(0, wave);

        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(ox + fx + (wave > 0 ? 1 : 0), cordY + 1, bw, bh);

        // Scalloped bottom edge + authentic calado cutouts (diamond / marigold flower)!
        const bx = ox + fx + (wave > 0 ? 1 : 0);
        const by = cordY + 1;
        ctx.clearRect(bx, by + bh - 1, 2, 1);
        ctx.clearRect(bx + 5, by + bh - 1, 4, 1);
        ctx.clearRect(bx + bw - 2, by + bh - 1, 2, 1);

        // Perforated diamond & floral filigree holes!
        ctx.clearRect(bx + 6, by + 3, 2, 2);
        ctx.clearRect(bx + 4, by + 5, 2, 2);
        ctx.clearRect(bx + 8, by + 5, 2, 2);
        ctx.clearRect(bx + 6, by + 7, 2, 2);
        ctx.clearRect(bx + 2, by + 2, 1, 1);
        ctx.clearRect(bx + bw - 3, by + 2, 1, 1);
      }
    }

    scene.textures.addSpriteSheet(key, canvas as unknown as HTMLImageElement, {
      frameWidth: frameW,
      frameHeight: frameH
    });
    if (!scene.anims.exists(`${key}_wave`)) {
      scene.anims.create({
        key: `${key}_wave`,
        frames: scene.anims.generateFrameNumbers(key, { start: 0, end: 2 }),
        frameRate: 4.5,
        repeat: -1
      });
    }
  }

  private static generateSwayingTreeSheet(scene: Phaser.Scene, theme: ScenicTheme): void {
    const key = `tree_colonial_${theme}`;
    if (scene.textures.exists(key)) return;

    const fw = 88;
    const fh = 98;
    const canvas = document.createElement('canvas');
    canvas.width = fw * 3;
    canvas.height = fh;
    const ctx = canvas.getContext('2d')!;

    const trunkDark = theme === 'mono' ? '#171924' : '#241314';
    const trunkMid = theme === 'mono' ? '#2c3042' : '#4a2820';
    const leafDeep = theme === 'mono' ? '#161924' : theme === 'dusk' ? '#112129' : '#113826';
    const leafMid = theme === 'mono' ? '#282d3e' : theme === 'dusk' ? '#1e3f3b' : '#166534';
    const leafLight = theme === 'mono' ? '#434a63' : theme === 'dusk' ? '#2f6356' : '#22c55e';
    const blossom = theme === 'mono' ? '#707996' : theme === 'dusk' ? '#a855f7' : '#fbbf24';

    const clusters = [
      [44, 26, 22],
      [24, 36, 17],
      [64, 34, 18],
      [18, 48, 14],
      [44, 42, 20],
      [68, 48, 14]
    ];

    for (let f = 0; f < 3; f++) {
      const ox = f * fw;
      const sway = f === 1 ? 1 : f === 2 ? -1 : 0;

      // Gnarled trunk + roots + spreading limbs
      ctx.fillStyle = trunkDark;
      ctx.fillRect(ox + 39, 52, 10, 46);
      ctx.fillRect(ox + 34, 93, 20, 5);
      ctx.fillRect(ox + 28, 44, 13, 4);
      ctx.fillRect(ox + 47, 42, 14, 4);
      ctx.fillStyle = trunkMid;
      ctx.fillRect(ox + 41, 54, 4, 42);

      for (let ci = 0; ci < clusters.length; ci++) {
        const [cx, cy, r] = clusters[ci];
        const sx = ox + cx + (ci % 2 === 0 ? sway : -sway);
        ctx.fillStyle = leafDeep;
        ctx.fillRect(sx - r, cy - r + 4, r * 2, r * 2 - 4);
        ctx.fillStyle = leafMid;
        ctx.fillRect(sx - r + 2, cy - r + 2, r * 2 - 4, r * 2 - 8);
        ctx.fillStyle = leafLight;
        ctx.fillRect(sx - r + 4, cy - r + 1, r * 2 - 9, Math.floor(r * 0.7));
        // Leaf-tip notches & blossoms
        ctx.fillStyle = blossom;
        ctx.fillRect(sx - 5, cy - 3, 2, 2);
        ctx.fillRect(sx + 6, cy + 1, 2, 2);
      }
    }

    scene.textures.addSpriteSheet(key, canvas as unknown as HTMLImageElement, {
      frameWidth: fw,
      frameHeight: fh
    });
    if (!scene.anims.exists(`${key}_sway`)) {
      scene.anims.create({
        key: `${key}_sway`,
        frames: scene.anims.generateFrameNumbers(key, { start: 0, end: 2 }),
        frameRate: 2.2,
        repeat: -1
      });
    }
  }

  private static generatePlazaProps(scene: Phaser.Scene, theme: ScenicTheme): void {
    const pal = FACADE_PALETTES[theme][0];

    // 1. Carved Cantera Plaza Fountain (96x62 px)
    const fKey = `fountain_cantera_${theme}`;
    if (!scene.textures.exists(fKey)) {
      const tex = scene.textures.createCanvas(fKey, 96, 62)!;
      const ctx = tex.getContext();

      // Stepped octagonal stone basin
      ctx.fillStyle = pal.canteraShadow;
      ctx.fillRect(4, 46, 88, 16);
      ctx.fillStyle = pal.canteraMid;
      ctx.fillRect(8, 42, 80, 18);
      ctx.fillStyle = pal.canteraLight;
      ctx.fillRect(6, 40, 84, 3);
      ctx.fillRect(2, 59, 92, 3);

      // Carved central pedestal + upper bowl + finial
      ctx.fillStyle = pal.canteraShadow;
      ctx.fillRect(41, 14, 14, 28);
      ctx.fillStyle = pal.canteraMid;
      ctx.fillRect(43, 14, 10, 28);
      ctx.fillRect(28, 22, 40, 6);
      ctx.fillStyle = pal.canteraLight;
      ctx.fillRect(26, 20, 44, 3);
      ctx.fillRect(45, 6, 6, 9);

      if (theme === 'fiesta') {
        // Overflowing marigold petals & rim veladoras!
        for (let px = 12; px < 84; px += 8) {
          ctx.fillStyle = px % 16 === 4 ? '#fde047' : '#f97316';
          ctx.fillRect(px, 39, 5, 3);
        }
        for (const vx of [14, 80]) {
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(vx, 35, 3, 5);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(vx + 1, 32, 1, 3);
        }
      } else if (theme === 'mono') {
        // Dry basin with fallen ash leaves
        ctx.fillStyle = '#64748b';
        ctx.fillRect(22, 40, 4, 1);
        ctx.fillRect(68, 40, 3, 1);
      }
      tex.refresh();
    }

    // 2. Wrought-Iron & Wood Colonial Plaza Bench (42x20 px)
    const bKey = `bench_plaza_${theme}`;
    if (!scene.textures.exists(bKey)) {
      const tex = scene.textures.createCanvas(bKey, 42, 20)!;
      const ctx = tex.getContext();
      ctx.fillStyle = pal.woodDark;
      ctx.fillRect(3, 3, 36, 7);
      ctx.fillStyle = pal.woodMid;
      ctx.fillRect(4, 4, 34, 2);
      ctx.fillRect(4, 7, 34, 2);
      ctx.fillRect(2, 11, 38, 3);
      ctx.fillStyle = pal.ironDark;
      ctx.fillRect(4, 2, 2, 18);
      ctx.fillRect(36, 2, 2, 18);
      ctx.fillRect(20, 3, 2, 15);
      ctx.fillStyle = pal.ironRim;
      ctx.fillRect(2, 8, 4, 2);
      ctx.fillRect(36, 8, 4, 2);
      tex.refresh();
    }

    // 3. Spanning Colonial Stone Street Archway (92x132 px)
    const aKey = `arch_street_${theme}`;
    if (!scene.textures.exists(aKey)) {
      const tex = scene.textures.createCanvas(aKey, 92, 132)!;
      const ctx = tex.getContext();

      // Left & right stone piers + semicircular arch bridge
      ctx.fillStyle = pal.canteraShadow;
      ctx.fillRect(4, 12, 16, 120);
      ctx.fillRect(72, 12, 16, 120);
      ctx.fillRect(4, 6, 84, 26);
      ctx.clearRect(20, 22, 52, 14);
      ctx.clearRect(26, 18, 40, 6);

      ctx.fillStyle = pal.canteraMid;
      ctx.fillRect(6, 8, 12, 124);
      ctx.fillRect(74, 8, 12, 124);
      ctx.fillRect(6, 8, 80, 10);
      ctx.fillStyle = pal.canteraLight;
      ctx.fillRect(3, 5, 86, 3);
      ctx.fillRect(43, 14, 6, 7); // Keystone

      // Clay flowerpots mounted on piers
      for (const mx of [8, 76]) {
        ctx.fillStyle = pal.brickBase;
        ctx.fillRect(mx, 56, 8, 6);
        ctx.fillStyle = pal.foliageMid;
        ctx.fillRect(mx - 1, 51, 10, 6);
        ctx.fillStyle = pal.flowerA;
        ctx.fillRect(mx + 1, 50, 3, 3);
      }

      // Hanging central lantern under keystone
      ctx.fillStyle = pal.ironDark;
      ctx.fillRect(45, 21, 2, 7);
      ctx.fillRect(42, 28, 8, 9);
      ctx.fillStyle = pal.litWindows ? pal.winGlowCore : pal.canteraShadow;
      ctx.fillRect(44, 30, 4, 5);

      if (theme === 'fiesta') {
        for (let gx = 10; gx < 82; gx += 6) {
          ctx.fillStyle = gx % 12 === 4 ? '#fde047' : '#f97316';
          ctx.fillRect(gx, 9, 5, 4);
        }
      }

      tex.refresh();
    }
  }

  private static generateWroughtLampsAndFog(scene: Phaser.Scene): void {
    const variants: Array<{ key: string; lit: boolean; fiesta: boolean }> = [
      { key: 'lamp_wrought_unlit', lit: false, fiesta: false },
      { key: 'lamp_wrought_warm', lit: true, fiesta: false },
      { key: 'lamp_wrought_fiesta', lit: true, fiesta: true }
    ];

    for (const v of variants) {
      if (scene.textures.exists(v.key)) continue;
      const tex = scene.textures.createCanvas(v.key, 28, 76)!;
      const ctx = tex.getContext();

      // Fluted cast-iron base & slender post + scrolled bracket arm
      ctx.fillStyle = '#0f0d1a';
      ctx.fillRect(8, 70, 8, 6);
      ctx.fillRect(10, 62, 4, 8);
      ctx.fillRect(11, 12, 2, 50);
      ctx.fillRect(11, 10, 9, 2);
      ctx.fillRect(13, 12, 4, 2); // scroll curl
      ctx.fillStyle = '#475569';
      ctx.fillRect(11, 14, 1, 46);

      // Hexagonal colonial lantern head centered at x=18, y=12
      ctx.fillStyle = '#0f0d1a';
      ctx.fillRect(14, 6, 9, 2);
      ctx.fillRect(16, 4, 5, 2);
      ctx.fillRect(13, 8, 11, 10);
      ctx.fillRect(15, 18, 7, 2);

      if (v.lit) {
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(15, 9, 7, 8);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(17, 10, 3, 6);
      } else {
        ctx.fillStyle = '#475569';
        ctx.fillRect(15, 9, 7, 8);
      }

      if (v.fiesta) {
        ctx.fillStyle = '#f97316';
        ctx.fillRect(9, 22, 6, 3);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(10, 25, 4, 2);
      }

      tex.refresh();
    }

    // Low translucent ground fog strip (256x34 seamless tileable texture)
    if (!scene.textures.exists('low_mist_strip')) {
      const tex = scene.textures.createCanvas('low_mist_strip', 256, 34)!;
      const ctx = tex.getContext();
      for (let y = 0; y < 34; y++) {
        const vNorm = y / 33;
        const alpha = Math.sin(vNorm * Math.PI) * 0.42;
        for (let x = 0; x < 256; x++) {
          const wave = Math.sin((x / 256) * Math.PI * 4) * 0.14 + Math.cos((x / 256) * Math.PI * 2) * 0.1;
          if (alpha + wave > PixelFactory.bayerThreshold(x, y) * 0.65) {
            ctx.fillStyle = 'rgba(203, 213, 225, 0.36)';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      tex.refresh();
    }

    // Glowing Globo de Cantoya (12x16 sky paper lantern for Level 5)
    if (!scene.textures.exists('cantoya_lantern')) {
      const tex = scene.textures.createCanvas('cantoya_lantern', 12, 16)!;
      const ctx = tex.getContext();
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(2, 2, 8, 10);
      ctx.fillRect(3, 1, 6, 12);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(3, 3, 6, 8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(4, 5, 4, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, 8, 2, 3);
      tex.refresh();
    }
  }

  private static generateGrandOfrendaAndTapete(scene: Phaser.Scene): void {
    // Monumental Marigold Arch & 4-Tier Stepped Ofrenda (176x146 px)
    if (!scene.textures.exists('grand_ofrenda_arch')) {
      const tex = scene.textures.createCanvas('grand_ofrenda_arch', 176, 146)!;
      const ctx = tex.getContext();

      const marigold = (cx: number, cy: number, r: number) => {
        ctx.fillStyle = '#9a3412';
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(cx - r + 1, cy - r + 1, r * 2 - 2, r * 2 - 2);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(cx - 1, cy - 1, 3, 2);
      };

      // Towering double-thick Arch of Cempasúchil + foliage backing
      ctx.fillStyle = '#14532d';
      ctx.fillRect(14, 28, 14, 118);
      ctx.fillRect(148, 28, 14, 118);
      for (let y = 30; y < 144; y += 7) {
        marigold(18, y, 6);
        marigold(25, y + 3, 5);
        marigold(158, y, 6);
        marigold(151, y + 3, 5);
      }
      for (let x = 20; x <= 156; x += 7) {
        const ay = Math.round(10 + Math.pow((x - 88) / 68, 2) * 22);
        marigold(x, ay, 6);
        marigold(x, ay + 6, 4);
      }

      // Hanging mini papel picado inside the arch crown!
      const pCols = ['#ec4899', '#38bdf8', '#fde047', '#a855f7', '#4ade80'];
      for (let i = 0; i < 7; i++) {
        const px = 38 + i * 15;
        ctx.fillStyle = pCols[i % pCols.length];
        ctx.fillRect(px, 28 + Math.round(Math.sin((i / 6) * Math.PI) * 5), 10, 8);
        ctx.clearRect(px + 4, 31 + Math.round(Math.sin((i / 6) * Math.PI) * 5), 2, 2);
      }

      // 4 Stepped Altar Tiers draped in purple cloth & cut-paper runners!
      const tiers: Array<[number, number, number, number, string]> = [
        [28, 122, 120, 24, '#ec4899'],
        [40, 100, 96, 22, '#f59e0b'],
        [52, 80, 72, 20, '#38bdf8'],
        [66, 62, 44, 18, '#a855f7']
      ];
      for (const [tx, ty, tw, th, trimCol] of tiers) {
        ctx.fillStyle = '#2e1065';
        ctx.fillRect(tx, ty, tw, th);
        ctx.fillStyle = '#4c1d95';
        ctx.fillRect(tx + 2, ty + 2, tw - 4, th - 3);
        ctx.fillStyle = trimCol;
        ctx.fillRect(tx, ty, tw, 4);
        for (let cx = tx + 3; cx < tx + tw - 4; cx += 6) {
          ctx.clearRect(cx, ty + 2, 2, 2);
        }
      }

      // Sugar Skulls (Calaveritas de Azúcar) on Tier 2 & 3
      for (const [sx, sy] of [
        [46, 92],
        [122, 92],
        [58, 72],
        [111, 72]
      ]) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(sx, sy, 7, 6);
        ctx.fillRect(sx + 1, sy + 6, 5, 2);
        ctx.fillStyle = '#ec4899';
        ctx.fillRect(sx + 1, sy + 2, 2, 2);
        ctx.fillRect(sx + 4, sy + 2, 2, 2);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(sx + 3, sy, 1, 1);
      }

      // Pan de Muerto + Clay Jarritos + Copal Sahumerio
      for (const [bx, by] of [
        [72, 94],
        [92, 94],
        [81, 74]
      ]) {
        ctx.fillStyle = '#92400e';
        ctx.fillRect(bx, by, 12, 6);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(bx + 1, by - 1, 10, 4);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(bx + 5, by - 2, 2, 2);
      }
      // Smoking black clay copalero in front center
      ctx.fillStyle = '#18181b';
      ctx.fillRect(84, 114, 8, 8);
      ctx.fillRect(82, 113, 12, 3);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.fillRect(87, 106, 2, 6);
      ctx.fillRect(89, 101, 2, 5);

      // Dozens of glowing glass Veladoras across all tiers!
      for (const [vx, vy] of [
        [34, 113],
        [52, 113],
        [120, 113],
        [138, 113],
        [60, 91],
        [110, 91],
        [68, 53],
        [104, 53]
      ]) {
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(vx - 1, vy, 5, 9);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(vx, vy + 1, 3, 8);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(vx, vy - 4, 3, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(vx + 1, vy - 2, 1, 2);
      }

      // Sacred Top Golden Frame awaiting the 5th Photograph (centered at x=88, y=49)!
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(79, 39, 18, 22);
      ctx.fillStyle = '#291528';
      ctx.fillRect(81, 41, 14, 18);

      tex.refresh();
    }

    // Intricate Cempasúchil Street Tapete (128x8 px)
    if (!scene.textures.exists('petal_carpet_strip')) {
      const tex = scene.textures.createCanvas('petal_carpet_strip', 128, 8)!;
      const ctx = tex.getContext();
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(0, 2, 128, 6);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(0, 3, 128, 4);
      for (let x = 2; x < 126; x += 16) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(x + 2, 3, 6, 4);
        ctx.fillStyle = '#ec4899';
        ctx.fillRect(x + 4, 4, 2, 2);
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(x + 10, 4, 4, 2);
      }
      tex.refresh();
    }
  }

  /**
   * Individual cut-paper pennants (`13x15` px) hung directly from real point-to-point catenary cords!
   */
  private static generateIndividualPapelPennants(scene: Phaser.Scene, theme: ScenicTheme): void {
    const colors =
      theme === 'mono'
        ? ['#475569', '#64748b', '#52525b', '#71717a']
        : theme === 'dusk'
          ? ['#9333ea', '#ea580c', '#eab308', '#db2777']
          : ['#ec4899', '#facc15', '#06b6d4', '#f97316', '#a855f7', '#4ade80'];

    for (let i = 0; i < colors.length; i++) {
      const key = `papel_flag_${theme}_${i}`;
      if (scene.textures.exists(key)) continue;
      const tex = scene.textures.createCanvas(key, 13, 15)!;
      const ctx = tex.getContext();

      // Top folded paper sleeve wrapping directly under the rope (y=0..1)
      ctx.fillStyle = colors[i];
      ctx.fillRect(0, 0, 13, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(0, 0, 13, 2);

      // Scalloped teeth along bottom edge
      ctx.clearRect(0, 13, 2, 2);
      ctx.clearRect(4, 13, 2, 2);
      ctx.clearRect(7, 13, 2, 2);
      ctx.clearRect(11, 13, 2, 2);

      // Authentic calado perforations (diamond / marigold flower / cross filigree)
      if (i % 2 === 0) {
        ctx.clearRect(5, 4, 3, 2);
        ctx.clearRect(3, 6, 2, 2);
        ctx.clearRect(8, 6, 2, 2);
        ctx.clearRect(5, 8, 3, 2);
      } else {
        ctx.clearRect(6, 3, 1, 7);
        ctx.clearRect(3, 6, 7, 1);
        ctx.clearRect(4, 4, 2, 2);
        ctx.clearRect(7, 8, 2, 2);
      }
      if (theme === 'mono' && i % 2 === 1) {
        // Weathered torn corner in desolate Level 1
        ctx.clearRect(10, 10, 3, 4);
      }
      tex.refresh();
    }
  }

  /**
   * Level 5 Zócalo & Día de Muertos Architectural Landmarks:
   * - `zocalo_kiosco` (168x144): Wrought-iron dome, ornate columns, warm string bulbs & marigolds
   * - `parroquia_illuminated` (196x188): Twin belltowers, golden rose window & lit dome
   * - `puesto_calaveritas` (76x56): Street altar/market stall with sugar skulls & flowers
   * - `petal_carpet_ornate` (160x10): Sawdust & cempasúchil geometric street tapete
   * - `ceremonial_bridge_arches` (380x92): Illuminated stone arches spanning the Marigold Bridge!
   */
  private static generateZocaloFiestaLandmarks(scene: Phaser.Scene): void {
    // 1. Kiosco Central del Zócalo (168x144)
    if (!scene.textures.exists('zocalo_kiosco')) {
      const tex = scene.textures.createCanvas('zocalo_kiosco', 168, 144)!;
      const ctx = tex.getContext();

      // Carved octagonal pink-cantera podium + central staircase (y: 108..144)
      ctx.fillStyle = '#4c1d4b';
      ctx.fillRect(14, 110, 140, 34);
      ctx.fillStyle = '#8a4f6a';
      ctx.fillRect(18, 112, 132, 30);
      ctx.fillStyle = '#d69eb1';
      ctx.fillRect(12, 108, 144, 4);
      for (let sy = 114; sy < 144; sy += 5) {
        ctx.fillStyle = sy % 10 === 4 ? '#bd8299' : '#6e3b56';
        ctx.fillRect(62, sy, 44, 4);
      }

      // Wrought-iron pavilion railings + slender cast-iron columns & filigree brackets (y: 54..108)
      ctx.fillStyle = '#140b24';
      ctx.fillRect(22, 94, 124, 2);
      for (let rx = 24; rx < 146; rx += 4) {
        if (rx >= 68 && rx <= 100) continue;
        ctx.fillRect(rx, 95, 1, 13);
      }
      for (const colX of [24, 50, 76, 90, 116, 142]) {
        ctx.fillStyle = '#164e63';
        ctx.fillRect(colX, 54, 4, 54);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(colX + 1, 56, 1, 50);
        // Ornamental iron bracket
        ctx.fillStyle = '#0e7490';
        ctx.fillRect(colX - 4, 54, 12, 4);
      }

      // Curved French-Mexican Wrought-Iron Dome (Cúpula, y: 8..54) + Weathervane Spire
      ctx.fillStyle = '#0f293d';
      ctx.fillRect(14, 48, 140, 7);
      ctx.fillStyle = '#155e75';
      ctx.beginPath();
      ctx.moveTo(16, 48);
      ctx.quadraticCurveTo(38, 18, 84, 16);
      ctx.quadraticCurveTo(130, 18, 152, 48);
      ctx.closePath();
      ctx.fill();
      // Dome ribs & golden finial spire
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(83, 16, 2, 32);
      ctx.fillRect(54, 24, 2, 24);
      ctx.fillRect(112, 24, 2, 24);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(78, 12, 12, 5);
      ctx.fillRect(83, 2, 2, 11);
      ctx.fillRect(80, 5, 8, 2);
      ctx.fillRect(12, 48, 144, 2);

      // Warm glowing string-bulb garlands + thick cempasúchil festoons under eaves!
      for (let bx = 20; bx < 148; bx += 8) {
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(bx, 55 + (bx % 16 === 4 ? 2 : 0), 3, 3);
        ctx.fillStyle = bx % 16 === 4 ? '#fde047' : '#f97316';
        ctx.fillRect(bx + 2, 108, 5, 4);
      }
      tex.refresh();
    }

    // 2. Parroquia / Iglesia Iluminada (196x188, twin belltowers, dome & golden rose window!)
    if (!scene.textures.exists('parroquia_illuminated')) {
      const tex = scene.textures.createCanvas('parroquia_illuminated', 196, 188)!;
      const ctx = tex.getContext();

      // Tiled Talavera Dome rising behind the nave
      ctx.fillStyle = '#3b1566';
      ctx.fillRect(62, 48, 72, 40);
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(98, 54, 30, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      for (let dx = 72; dx <= 124; dx += 8) {
        ctx.fillRect(dx, 52, 3, 2);
      }

      // Main church facade & Twin Campanario Towers
      ctx.fillStyle = '#442063';
      ctx.fillRect(18, 70, 160, 118);
      ctx.fillRect(18, 24, 36, 164);
      ctx.fillRect(142, 24, 36, 164);
      ctx.fillStyle = '#623185';
      ctx.fillRect(22, 28, 28, 158);
      ctx.fillRect(146, 28, 28, 158);
      ctx.fillRect(54, 74, 88, 112);

      // Tower crowns, crosses & illuminated bell arches!
      for (const tx of [18, 142]) {
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(tx - 2, 68, 40, 2);
        ctx.fillRect(tx, 24, 36, 2);
        ctx.fillRect(tx + 10, 12, 16, 12);
        ctx.fillRect(tx + 17, 3, 2, 10);
        ctx.fillRect(tx + 14, 6, 8, 2);
        // Illuminated belfry arch + bronze bell
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(tx + 11, 36, 14, 22);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(tx + 15, 40, 6, 8);
      }

      // Central Baroque Pediment + Radiant Golden Stained-Glass Rose Window (Rosetón)!
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(52, 70, 92, 3);
      ctx.fillRect(74, 58, 48, 12);
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(84, 86, 28, 28);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(86, 88, 24, 24);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(90, 92, 16, 16);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(96, 88, 4, 24);
      ctx.fillRect(86, 98, 24, 4);

      // Grand Illuminated Church Portal + Marigold Arch
      ctx.fillStyle = '#f97316';
      ctx.fillRect(76, 130, 44, 58);
      ctx.fillStyle = '#451a03';
      ctx.fillRect(82, 136, 32, 52);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(84, 185, 28, 3);
      tex.refresh();
    }

    // 3. Puesto / Altar Callejero con Calaveritas de Azúcar y Flores (76x56)
    if (!scene.textures.exists('puesto_calaveritas')) {
      const tex = scene.textures.createCanvas('puesto_calaveritas', 76, 56)!;
      const ctx = tex.getContext();

      // Wooden posts & striped/papel-picado festive awning
      ctx.fillStyle = '#451a03';
      ctx.fillRect(6, 12, 3, 44);
      ctx.fillRect(67, 12, 3, 44);
      const awningCols = ['#ec4899', '#fde047', '#06b6d4', '#f97316', '#a855f7'];
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = awningCols[i % awningCols.length];
        ctx.fillRect(4 + i * 8, 6, 8, 10);
        ctx.clearRect(6 + i * 8, 14, 4, 2);
      }

      // Table draped in purple cloth + sugar skulls, pan de muerto & marigold vases!
      ctx.fillStyle = '#4c1d95';
      ctx.fillRect(6, 36, 64, 20);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(6, 36, 64, 3);

      for (const sx of [14, 28, 42]) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(sx, 29, 7, 6);
        ctx.fillStyle = '#ec4899';
        ctx.fillRect(sx + 1, 31, 2, 2);
        ctx.fillRect(sx + 4, 31, 2, 2);
      }
      // Marigold bouquet on right
      ctx.fillStyle = '#9a3412';
      ctx.fillRect(55, 30, 8, 6);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(53, 23, 12, 8);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(56, 24, 6, 4);
      tex.refresh();
    }

    // 4. Ornate Zócalo Sawdust & Marigold Tapete (160x10)
    if (!scene.textures.exists('petal_carpet_ornate')) {
      const tex = scene.textures.createCanvas('petal_carpet_ornate', 160, 10)!;
      const ctx = tex.getContext();
      ctx.fillStyle = '#581c87';
      ctx.fillRect(0, 2, 160, 8);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(0, 3, 160, 6);
      for (let x = 4; x < 156; x += 20) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(x, 3, 12, 6);
        ctx.fillStyle = '#ec4899';
        ctx.fillRect(x + 3, 4, 6, 4);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + 5, 5, 2, 2);
      }
      tex.refresh();
    }

    // 5. Ceremonial Bridge Illuminated Arches (380x92)
    if (!scene.textures.exists('ceremonial_bridge_arches')) {
      const tex = scene.textures.createCanvas('ceremonial_bridge_arches', 380, 92)!;
      const ctx = tex.getContext();

      // Carved stone balustrade along bridge deck + 4 marigold-wrapped illuminated arch pillars
      ctx.fillStyle = '#4c1d4b';
      ctx.fillRect(0, 74, 380, 18);
      ctx.fillStyle = '#bd8299';
      ctx.fillRect(0, 72, 380, 3);
      for (let bx = 8; bx < 372; bx += 8) {
        ctx.fillStyle = '#1f0b2e';
        ctx.fillRect(bx, 77, 4, 11);
      }

      const pillars = [14, 132, 248, 366];
      for (let i = 0; i < pillars.length; i++) {
        const px = pillars[i];
        ctx.fillStyle = '#6e3b56';
        ctx.fillRect(px - 8, 18, 16, 74);
        ctx.fillStyle = '#d69eb1';
        ctx.fillRect(px - 10, 16, 20, 4);
        // Glowing ceremonial brazier/lantern atop each pillar
        ctx.fillStyle = '#f97316';
        ctx.fillRect(px - 5, 8, 10, 8);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(px - 3, 10, 6, 5);
        // Thick marigold garland spiraling pillar
        for (let gy = 24; gy < 70; gy += 10) {
          ctx.fillStyle = gy % 20 === 4 ? '#fde047' : '#f97316';
          ctx.fillRect(px - 7, gy, 14, 4);
        }
      }
      tex.refresh();
    }
  }

  // =========================================================================
  // 3. PRE-RENDERED 5-LAYER DYNAMIC PARALLAX TEXTURES & RUNTIME CONTROLLER
  // =========================================================================

  private static generateFiveLayerParallaxTextures(scene: Phaser.Scene, theme: ScenicTheme): void {
    const skyH = theme === 'fiesta' ? 390 : 270;

    // Layer 1: Artisanal Dithered Sky + Moon with Multi-Ring Halo
    const skyKey = `sky_backdrop_${theme}`;
    if (!scene.textures.exists(skyKey)) {
      const tex = scene.textures.createCanvas(skyKey, 540, skyH)!;
      const ctx = tex.getContext();
      const stops =
        theme === 'mono'
          ? ['#0a0b12', '#141724', '#222638', '#33394f']
          : theme === 'dusk'
            ? ['#060412', '#120b2b', '#261347', '#421a59']
            : ['#060312', '#13092e', '#2c1154', '#521c78'];

      PixelFactory.drawDitheredGradient(ctx, 0, 0, 540, skyH, stops);

      // Soft multi-ring Moon Halo + Full/Crescent Moon
      const mx = theme === 'dusk' ? 404 : 386;
      const my = theme === 'fiesta' ? 88 : 44;
      const haloCols =
        theme === 'mono'
          ? ['rgba(148,163,184,0.08)', 'rgba(203,213,225,0.16)']
          : ['rgba(251,191,36,0.09)', 'rgba(254,240,138,0.18)'];
      ctx.fillStyle = haloCols[0];
      ctx.fillRect(mx - 26, my - 26, 52, 52);
      ctx.fillStyle = haloCols[1];
      ctx.fillRect(mx - 16, my - 16, 32, 32);

      ctx.fillStyle = theme === 'mono' ? '#cbd5e1' : '#fef9c3';
      ctx.fillRect(mx - 9, my - 9, 18, 18);
      ctx.fillRect(mx - 7, my - 11, 14, 22);
      ctx.fillRect(mx - 11, my - 7, 22, 14);
      if (theme === 'dusk') {
        // Poetic crescent cutout in Level 2
        ctx.fillStyle = '#120b2b';
        ctx.fillRect(mx - 3, my - 9, 13, 15);
      } else {
        // Subtle lunar craters on full moon
        ctx.fillStyle = theme === 'mono' ? '#94a3b8' : '#fde047';
        ctx.fillRect(mx - 4, my - 3, 4, 3);
        ctx.fillRect(mx + 2, my + 2, 3, 3);
      }
      tex.refresh();
    }

    // Translucent Pixel-Art Clouds (2 sizes per theme)
    for (let ci = 0; ci < 2; ci++) {
      const cKey = `cloud_wispy_${theme}_${ci}`;
      if (scene.textures.exists(cKey)) continue;
      const cw = ci === 0 ? 136 : 98;
      const ch = ci === 0 ? 28 : 22;
      const tex = scene.textures.createCanvas(cKey, cw, ch)!;
      const ctx = tex.getContext();
      const cFill =
        theme === 'mono'
          ? 'rgba(148, 163, 184, 0.22)'
          : theme === 'dusk'
            ? 'rgba(167, 139, 250, 0.20)'
            : 'rgba(244, 114, 182, 0.20)';
      const cRim =
        theme === 'mono'
          ? 'rgba(226, 232, 240, 0.32)'
          : 'rgba(254, 240, 138, 0.28)';

      ctx.fillStyle = cFill;
      ctx.fillRect(10, 10, cw - 20, 10);
      ctx.fillRect(24, 5, cw - 48, 8);
      ctx.fillRect(4, 14, cw - 8, 6);
      ctx.fillStyle = cRim;
      ctx.fillRect(26, 4, cw - 52, 2);
      tex.refresh();
    }

    // Layer 2a & 2b: Dual Mexican Sierra Mountain Cordilleras (960x270 seamless)
    const farKey = `sierra_far_${theme}`;
    if (!scene.textures.exists(farKey)) {
      const tex = scene.textures.createCanvas(farKey, 960, 270)!;
      const ctx = tex.getContext();
      const col = theme === 'mono' ? '#181b28' : theme === 'dusk' ? '#160d30' : '#1b0b3d';
      const mist =
        theme === 'mono'
          ? 'rgba(148, 163, 184, 0.16)'
          : theme === 'dusk'
            ? 'rgba(139, 92, 246, 0.14)'
            : 'rgba(249, 115, 22, 0.14)';

      const peaks = [
        [0, 168],
        [110, 88],
        [210, 136],
        [340, 74],
        [480, 152],
        [610, 82],
        [740, 132],
        [850, 92],
        [960, 168]
      ];
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, 270);
      for (const [px, py] of peaks) ctx.lineTo(px, py);
      ctx.lineTo(960, 270);
      ctx.closePath();
      ctx.fill();

      // Soft valley mist band separating the two cordilleras
      ctx.fillStyle = mist;
      ctx.fillRect(0, 168, 960, 28);
      tex.refresh();
    }

    const nearKey = `sierra_near_${theme}`;
    if (!scene.textures.exists(nearKey)) {
      const tex = scene.textures.createCanvas(nearKey, 960, 270)!;
      const ctx = tex.getContext();
      const col = theme === 'mono' ? '#1f2333' : theme === 'dusk' ? '#1f113d' : '#260f52';
      const ridges = [
        [0, 192],
        [90, 138],
        [195, 174],
        [310, 124],
        [430, 178],
        [555, 130],
        [690, 172],
        [815, 128],
        [960, 192]
      ];
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, 270);
      for (const [rx, ry] of ridges) ctx.lineTo(rx, ry);
      ctx.lineTo(960, 270);
      ctx.closePath();
      ctx.fill();
      tex.refresh();
    }

    // Layer 3: Distant Pueblo Silhouette with Colonial Church Dome & Belltower (960x270)
    const puebloKey = `pueblo_silhouette_${theme}`;
    if (!scene.textures.exists(puebloKey)) {
      const tex = scene.textures.createCanvas(puebloKey, 960, 270)!;
      const ctx = tex.getContext();
      const sil = theme === 'mono' ? '#262b3d' : theme === 'dusk' ? '#28154a' : '#321463';
      const rim = theme === 'mono' ? '#3f465e' : theme === 'dusk' ? '#4c2878' : '#7c3aed';

      ctx.fillStyle = sil;
      ctx.fillRect(0, 206, 960, 64);

      for (let x = 12; x < 940; x += 48) {
        if (x >= 260 && x <= 360) continue;
        if (x >= 720 && x <= 810) continue;
        const hh = 22 + ((x * 13) % 24);
        ctx.fillStyle = sil;
        ctx.fillRect(x, 208 - hh, 42, hh + 6);
        ctx.fillStyle = rim;
        ctx.fillRect(x - 1, 207 - hh, 44, 2);
      }

      // Colonial Church #1 & #2 (twin belltowers + tiled dome cúpula + cross!)
      for (const chX of [272, 732]) {
        ctx.fillStyle = sil;
        ctx.fillRect(chX, 152, 76, 60);
        // Twin campanarios
        ctx.fillRect(chX + 2, 118, 16, 40);
        ctx.fillRect(chX + 58, 124, 16, 34);
        ctx.fillRect(chX + 6, 108, 8, 10);
        ctx.fillRect(chX + 62, 114, 8, 10);
        ctx.fillRect(chX + 9, 102, 2, 6); // spire cross
        // Bell arches cutouts
        ctx.clearRect(chX + 8, 128, 4, 8);
        ctx.clearRect(chX + 64, 132, 4, 7);
        // Tiled colonial dome (cúpula)
        ctx.fillRect(chX + 24, 134, 28, 20);
        ctx.fillRect(chX + 30, 128, 16, 8);
        ctx.fillStyle = rim;
        ctx.fillRect(chX + 28, 128, 20, 2);
      }
      tex.refresh();
    }

    // Layer 4a: Mid-Scenic Rooftops & Garden Arches at scrollFactor 0.72 (960x270)
    const midKey = `mid_scenic_strip_${theme}`;
    if (!scene.textures.exists(midKey)) {
      const tex = scene.textures.createCanvas(midKey, 960, 270)!;
      const ctx = tex.getContext();
      const wallCol = theme === 'mono' ? '#1c202e' : theme === 'dusk' ? '#1b0f33' : '#230d47';
      const roofCol = theme === 'mono' ? '#33394d' : theme === 'dusk' ? '#4a1d24' : '#7c2d12';

      for (let x = 24; x < 930; x += 120) {
        const h = 46 + ((x * 7) % 24);
        ctx.fillStyle = wallCol;
        ctx.fillRect(x, 238 - h, 86, h);
        ctx.fillStyle = roofCol;
        ctx.fillRect(x - 3, 234 - h, 92, 5);
        // Cypress silhouette beside rooftop
        ctx.fillStyle = wallCol;
        ctx.fillRect(x + 96, 184, 10, 54);
        ctx.fillRect(x + 98, 172, 6, 14);
      }
      tex.refresh();
    }

    // Layer 5: Subtle Foreground Vignette Silhouettes at scrollFactor 1.15 (640x270)
    // Strictly restricted to top y=0..22 and bottom y=256..270 so gameplay is NEVER occluded!
    const fgKey = `fg_vignette_${theme}`;
    if (!scene.textures.exists(fgKey)) {
      const tex = scene.textures.createCanvas(fgKey, 640, 270)!;
      const ctx = tex.getContext();
      ctx.fillStyle = theme === 'mono' ? '#090a10' : '#070412';

      // Discreet overhanging branch & leaf tips at top edge (y < 22)
      for (const bx of [40, 290, 520]) {
        ctx.fillRect(bx, 0, 54, 5);
        ctx.fillRect(bx + 8, 5, 12, 6);
        ctx.fillRect(bx + 12, 11, 5, 6);
        ctx.fillRect(bx + 28, 5, 10, 8);
        ctx.fillRect(bx + 32, 13, 4, 5);
      }

      // Discreet bottom edge grass blades & terracotta pot rims (y: 256..270)
      ctx.fillRect(0, 265, 640, 5);
      for (let gx = 18; gx < 620; gx += 76) {
        ctx.fillRect(gx, 258, 14, 8);
        ctx.fillRect(gx + 3, 254, 3, 5);
        ctx.fillRect(gx + 8, 255, 2, 4);
      }
      tex.refresh();
    }
  }

  /**
   * Spawns all 5 pre-rendered depth layers + lightweight dynamic sky/fog/moth/cantoya atmosphere!
   */
  public static createDynamicBackdrop(
    scene: Phaser.Scene,
    theme: ScenicTheme,
    worldWidth: number
  ): DynamicBackdropController {
    const twinkleDots: TwinkleDot[] = [];
    const clouds: DriftingCloud[] = [];
    const moths: OrbitingMoth[] = [];
    const cantoyas: RisingCantoya[] = [];
    const swayingPennants: SwayingPennant[] = [];
    const fireworks: HorizonFirework[] = [];

    // 1. Sky with moon halo (`scrollFactor 0.05`)
    const skyY = theme === 'fiesta' ? 75 : 135;
    const skyScrollY = theme === 'fiesta' ? 0.35 : 0;
    scene.add
      .image(260, skyY, `sky_backdrop_${theme}`)
      .setScrollFactor(0.05, skyScrollY)
      .setDepth(DEPTH.SKY);

    // Out-of-phase twinkling stars (`scrollFactor 0.05`)
    const starCount = theme === 'mono' ? 28 : theme === 'dusk' ? 42 : 56;
    for (let i = 0; i < starCount; i++) {
      const sx = (i * 73 + 19) % 510;
      const sy = theme === 'fiesta' ? ((i * 37 + 9) % 190) - 60 : (i * 29 + 11) % 126;
      const star = scene.add
        .image(sx, sy, i % 6 === 0 ? 'pixel_spark' : 'pixel_dot')
        .setScrollFactor(0.05, skyScrollY)
        .setDepth(DEPTH.SKY)
        .setScale(i % 6 === 0 ? 0.65 : 0.8);

      if (theme === 'mono') {
        star.setTint(0xcbd5e1);
      } else if (theme === 'dusk') {
        star.setTint(i % 3 === 0 ? 0xfde047 : 0xc4b5fd);
      } else {
        star.setTint(i % 3 === 0 ? 0xfef08a : i % 2 === 0 ? 0xf472b6 : 0x7dd3fc);
      }
      twinkleDots.push({
        img: star,
        phase: i * 1.37,
        speed: 0.0022 + (i % 5) * 0.0007,
        minA: 0.2,
        maxA: 0.92
      });
    }

    // Translucent pixel-art clouds drifting horizontally (`scrollFactor 0.08`)
    const cloudWrap = 680;
    for (let i = 0; i < 5; i++) {
      const cImg = scene.add
        .image(i * 135 + 40, (theme === 'fiesta' ? -10 : 28) + (i % 3) * 22, `cloud_wispy_${theme}_${i % 2}`)
        .setScrollFactor(0.08, skyScrollY)
        .setDepth(DEPTH.SKY);
      clouds.push({
        img: cImg,
        speed: 3.2 + (i % 3) * 1.4,
        wrapW: cloudWrap
      });
    }

    // Level 5: Glowing Globos de Cantoya rising slowly in the starry sky (`scrollFactor 0.12`)!
    if (theme === 'fiesta') {
      for (let i = 0; i < 14; i++) {
        const bx = 35 + i * 52;
        const by = Phaser.Math.Between(-60, 175);
        const halo = scene.add
          .image(bx, by, 'warm_glow_circle')
          .setScrollFactor(0.12, 0.35)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setScale(0.32)
          .setAlpha(0.38)
          .setDepth(DEPTH.SKY + 0.5);
        const lantern = scene.add
          .image(bx, by, 'cantoya_lantern')
          .setScrollFactor(0.12, 0.35)
          .setScale(i % 3 === 0 ? 0.95 : 0.72)
          .setAlpha(0.9)
          .setDepth(DEPTH.SKY + 0.6);
        cantoyas.push({
          img: lantern,
          halo,
          baseX: bx,
          vy: 5.5 + (i % 4) * 1.8,
          phase: i * 1.1
        });
      }

      // Soft distant celebratory fireworks in the Zócalo horizon (`scrollFactor 0.14`, zero allocations in update!)
      const fwCols = [0xfde047, 0xf472b6, 0x38bdf8, 0xf97316];
      for (let f = 0; f < 3; f++) {
        const sparks: Phaser.GameObjects.Image[] = [];
        for (let s = 0; s < 10; s++) {
          const sp = scene.add
            .image(0, 0, 'pixel_dot')
            .setScrollFactor(0.14, 0.35)
            .setDepth(DEPTH.SKY + 0.7)
            .setTint(fwCols[(f + s) % fwCols.length])
            .setAlpha(0);
          sparks.push(sp);
        }
        fireworks.push({
          sparks,
          timer: 900 + f * 1700,
          duration: 1350,
          cx: 120 + f * 185,
          cy: 34 + (f % 2) * 22,
          active: false
        });
      }
    }

    // 2. Dual Sierra Cordilleras (`scrollFactor 0.15` & `0.28`)
    const spanFar = Math.ceil((worldWidth * 0.25 + 600) / 960);
    for (let i = 0; i <= spanFar; i++) {
      scene.add
        .image(i * 960, 0, `sierra_far_${theme}`)
        .setOrigin(0, 0)
        .setScrollFactor(0.15, 1)
        .setDepth(DEPTH.PARALLAX_FAR);
    }
    const spanNear = Math.ceil((worldWidth * 0.35 + 600) / 960);
    for (let i = 0; i <= spanNear; i++) {
      scene.add
        .image(i * 960, 0, `sierra_near_${theme}`)
        .setOrigin(0, 0)
        .setScrollFactor(0.28, 1)
        .setDepth(DEPTH.PARALLAX_FAR + 0.2);
    }

    // 3. Distant Pueblo Silhouette + Flickering Tiny Village Windows (`scrollFactor 0.42`)
    const spanPueblo = Math.ceil((worldWidth * 0.5 + 600) / 960);
    for (let i = 0; i <= spanPueblo; i++) {
      const ox = i * 960;
      scene.add
        .image(ox, 0, `pueblo_silhouette_${theme}`)
        .setOrigin(0, 0)
        .setScrollFactor(0.42, 1)
        .setDepth(DEPTH.PARALLAX_MID);

      // Tiny distant flickering village windows!
      for (let wx = 26; wx < 920; wx += 64) {
        const wy = 190 + ((wx * 7) % 16);
        const winDot = scene.add
          .image(ox + wx, wy, 'pixel_dot')
          .setScrollFactor(0.42, 1)
          .setDepth(DEPTH.PARALLAX_MID + 0.1)
          .setTint(theme === 'mono' ? 0x94a3b8 : 0xfbbf24);
        twinkleDots.push({
          img: winDot,
          phase: (ox + wx) * 0.09,
          speed: 0.0034 + (wx % 4) * 0.0008,
          minA: theme === 'mono' ? 0.12 : 0.28,
          maxA: theme === 'mono' ? 0.42 : 0.9
        });
      }
    }

    // 4a. Mid-Scenic Layer (`scrollFactor 0.72`)
    const spanMid = Math.ceil((worldWidth * 0.8 + 600) / 960);
    for (let i = 0; i <= spanMid; i++) {
      scene.add
        .image(i * 960, 0, `mid_scenic_strip_${theme}`)
        .setOrigin(0, 0)
        .setScrollFactor(0.72, 1)
        .setDepth(DEPTH.PARALLAX_NEAR);
    }

    // Low Drifting Ground Mist over cobblestone in Levels 1 & 2!
    let fogTile: Phaser.GameObjects.TileSprite | null = null;
    if (theme === 'mono' || theme === 'dusk') {
      fogTile = scene.add
        .tileSprite(0, 210, worldWidth, 32, 'low_mist_strip')
        .setOrigin(0, 0)
        .setDepth(DEPTH.PARTICLES - 1)
        .setAlpha(theme === 'mono' ? 0.42 : 0.26);
      if (theme === 'dusk') fogTile.setTint(0xc4b5fd);
    }

    // 5. Subtle Foreground Cinematic Silhouettes (`scrollFactor 1.15`, never blocks gameplay!)
    const spanFg = Math.ceil((worldWidth * 1.2 + 640) / 640);
    for (let i = 0; i <= spanFg; i++) {
      scene.add
        .image(i * 640, 0, `fg_vignette_${theme}`)
        .setOrigin(0, 0)
        .setScrollFactor(1.15, 1)
        .setDepth(DEPTH.FG_SILHOUETTE)
        .setAlpha(0.78);
    }

    const registerLampMoths = (lampX: number, lampTopY: number, count = 2) => {
      for (let m = 0; m < count; m++) {
        const moth = scene.add
          .image(lampX, lampTopY, 'pixel_dot')
          .setScale(m === 0 ? 0.85 : 0.65)
          .setTint(0xfef3c7)
          .setAlpha(0.82)
          .setDepth(DEPTH.LIGHT_GLOW + 1);
        moths.push({
          img: moth,
          cx: lampX,
          cy: lampTopY,
          rx: 5 + m * 3,
          ry: 3 + m * 2,
          phase: lampX * 0.13 + m * 2.1,
          speed: 3.4 + m * 1.1
        });
      }
    };

    const addAnchoredPapelSpan = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      sag?: number
    ) => {
      const ax1 = Math.round(Math.min(x1, x2));
      const ax2 = Math.round(Math.max(x1, x2));
      const ay1 = Math.round(x1 <= x2 ? y1 : y2);
      const ay2 = Math.round(x1 <= x2 ? y2 : y1);
      const spanW = Math.max(24, ax2 - ax1);
      const sagPx = sag ?? Math.min(20, Math.max(7, Math.round(spanW * 0.095)));

      const minY = Math.min(ay1, ay2) - 3;
      const maxY = Math.max(ay1, ay2) + sagPx + 4;
      const texW = spanW + 6;
      const texH = Math.max(12, maxY - minY);
      const cordKey = `papel_cord_${theme}_${spanW}_${ay2 - ay1}_${sagPx}`;

      if (!scene.textures.exists(cordKey)) {
        const tex = scene.textures.createCanvas(cordKey, texW, texH)!;
        const ctx = tex.getContext();

        // Iron wall/post anchor nails/hooks at exact start & end points!
        const hookCol = theme === 'mono' ? '#1e293b' : '#1c1026';
        const rimCol = theme === 'mono' ? '#94a3b8' : '#fbbf24';
        ctx.fillStyle = hookCol;
        ctx.fillRect(1, ay1 - minY - 1, 4, 4);
        ctx.fillRect(texW - 5, ay2 - minY - 1, 4, 4);
        ctx.fillStyle = rimCol;
        ctx.fillRect(2, ay1 - minY, 2, 2);
        ctx.fillRect(texW - 4, ay2 - minY, 2, 2);

        // Continuous real catenary rope: y(t) = lerp(y1, y2, t) + sag * 4 * t * (1 - t)
        ctx.fillStyle = theme === 'mono' ? '#94a3b8' : '#fef3c7';
        for (let px = 0; px <= spanW; px++) {
          const t = px / spanW;
          const cy = Phaser.Math.Linear(ay1, ay2, t) + sagPx * 4 * t * (1 - t);
          ctx.fillRect(3 + px, Math.round(cy - minY), 1, 1);
        }
        tex.refresh();
      }

      scene.add
        .image(ax1 - 3, minY, cordKey)
        .setOrigin(0, 0)
        .setDepth(DEPTH.BG_PROPS + 2);

      // Evenly spaced cut-paper pennants glued right below y(t) & tilted along the rope tangent!
      const flagVariants = theme === 'fiesta' ? 6 : 4;
      const count = Math.max(2, Math.floor((spanW - 14) / 16));
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count;
        const wx = ax1 + t * spanW;
        const wy = Phaser.Math.Linear(ay1, ay2, t) + sagPx * 4 * t * (1 - t);
        const dydx = ((ay2 - ay1) + sagPx * 4 * (1 - 2 * t)) / spanW;
        const baseAngle = Math.atan(dydx) * 0.85;

        const flagImg = scene.add
          .image(Math.round(wx), Math.round(wy), `papel_flag_${theme}_${(i + ax1) % flagVariants}`)
          .setOrigin(0.5, 0)
          .setRotation(baseAngle)
          .setDepth(DEPTH.BG_PROPS + 2.1);

        swayingPennants.push({
          img: flagImg,
          baseAngle,
          phase: wx * 0.055 + i * 0.65
        });
      }
    };

    const update = (time: number, delta: number) => {
      const dt = delta / 1000;

      for (const td of twinkleDots) {
        const s = 0.5 + 0.5 * Math.sin(time * td.speed + td.phase);
        td.img.setAlpha(td.minA + (td.maxA - td.minA) * s);
      }

      for (const cl of clouds) {
        cl.img.x += cl.speed * dt;
        if (cl.img.x > cl.wrapW) cl.img.x = -120;
      }

      if (fogTile) {
        fogTile.tilePositionX -= 9 * dt;
      }

      for (const m of moths) {
        m.phase += m.speed * dt;
        m.img.x = m.cx + Math.cos(m.phase) * m.rx;
        m.img.y = m.cy + Math.sin(m.phase * 1.6) * m.ry;
      }

      for (const sp of swayingPennants) {
        sp.img.setRotation(sp.baseAngle + Math.sin(time * 0.0038 + sp.phase) * 0.085);
      }

      for (const c of cantoyas) {
        c.phase += dt * 1.4;
        c.img.y -= c.vy * dt;
        c.img.x = c.baseX + Math.sin(c.phase) * 5;
        if (c.img.y < -110) {
          c.img.y = 195;
        }
        c.halo.setPosition(c.img.x, c.img.y);
      }

      for (const fw of fireworks) {
        fw.timer -= delta;
        if (!fw.active && fw.timer <= 0) {
          fw.active = true;
          fw.timer = fw.duration;
          fw.cx = Phaser.Math.Between(70, 520);
          fw.cy = Phaser.Math.Between(-20, 68);
        } else if (fw.active) {
          const p = 1 - Math.max(0, fw.timer) / fw.duration;
          const radius = Math.sin(p * Math.PI * 0.5) * 24;
          const alpha = Math.max(0, (1 - p) * 0.72);
          fw.sparks.forEach((sImg, idx) => {
            const ang = (Math.PI * 2 * idx) / fw.sparks.length;
            sImg.setPosition(fw.cx + Math.cos(ang) * radius, fw.cy + Math.sin(ang) * radius + p * 6);
            sImg.setAlpha(alpha);
          });
          if (fw.timer <= 0) {
            fw.active = false;
            fw.timer = Phaser.Math.Between(1800, 3400);
            for (const sImg of fw.sparks) sImg.setAlpha(0);
          }
        }
      }
    };

    return { registerLampMoths, addAnchoredPapelSpan, update };
  }

  // =========================================================================
  // 4. CONVENIENT SCENIC PLACEMENT HELPERS (ZERO GAMEPLAY COLLISION OVERLAP)
  // =========================================================================

  public static placeHouse(
    scene: Phaser.Scene,
    x: number,
    groundY: number,
    theme: ScenicTheme,
    archetype: ColonialArchetype,
    variant = 0
  ): Phaser.GameObjects.Image {
    const key = this.getHouseKey(theme, archetype, variant);
    return scene.add.image(Math.round(x), Math.round(groundY), key).setOrigin(0, 1).setDepth(DEPTH.BG_PROPS);
  }

  public static placeCatenaryGarland(
    scene: Phaser.Scene,
    centerX: number,
    topY: number,
    theme: ScenicTheme,
    startFrame = 0
  ): Phaser.GameObjects.Sprite {
    const key = `catenary_papel_${theme}`;
    const sp = scene.add
      .sprite(Math.round(centerX), Math.round(topY), key, startFrame % 3)
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.BG_PROPS + 2);
    sp.play({ key: `${key}_wave`, startFrame: startFrame % 3 });
    return sp;
  }

  public static placeTree(
    scene: Phaser.Scene,
    centerX: number,
    groundY: number,
    theme: ScenicTheme,
    scrollFactorX = 1
  ): Phaser.GameObjects.Sprite {
    const key = `tree_colonial_${theme}`;
    const depth = scrollFactorX < 1 ? DEPTH.PARALLAX_NEAR + 0.3 : DEPTH.BG_PROPS + 1;
    const sp = scene.add
      .sprite(Math.round(centerX), Math.round(groundY), key, 0)
      .setOrigin(0.5, 1)
      .setScrollFactor(scrollFactorX, 1)
      .setDepth(depth);
    sp.play(`${key}_sway`);
    return sp;
  }

  public static placeFountain(
    scene: Phaser.Scene,
    centerX: number,
    groundY: number,
    theme: ScenicTheme
  ): Phaser.GameObjects.Image {
    return scene.add
      .image(Math.round(centerX), Math.round(groundY), `fountain_cantera_${theme}`)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.BG_PROPS + 1);
  }

  public static placeBench(
    scene: Phaser.Scene,
    centerX: number,
    groundY: number,
    theme: ScenicTheme
  ): Phaser.GameObjects.Image {
    return scene.add
      .image(Math.round(centerX), Math.round(groundY), `bench_plaza_${theme}`)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.BG_PROPS + 1);
  }

  public static placeStoneArch(
    scene: Phaser.Scene,
    centerX: number,
    groundY: number,
    theme: ScenicTheme
  ): Phaser.GameObjects.Image {
    const img = scene.add
      .image(Math.round(centerX), Math.round(groundY), `arch_street_${theme}`)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.BG_PROPS + 1);

    if (theme !== 'mono') {
      scene.add
        .image(Math.round(centerX), Math.round(groundY - 98), 'warm_glow_circle')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(0.75)
        .setAlpha(0.45)
        .setDepth(DEPTH.LIGHT_GLOW);
    }
    return img;
  }
}
