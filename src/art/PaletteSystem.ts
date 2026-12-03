export type ColorMap = Record<string, string>;

export interface MaterialRamp {
  deepShadow: string; // Hue-shifted dark outline / deep crevice
  shadow: string;     // Cool indigo / umber / forest shadow
  mid: string;        // Natural midtone
  light: string;      // Warm lit surface
  highlight: string;  // Warm lunar / amber rim highlight
}

export function lerpHexColor(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.replace('#', ''), 16);
  const b = parseInt(hexB.replace('#', ''), 16);

  const ar = (a >> 16) & 0xff;
  const ag = (a >> 8) & 0xff;
  const ab = a & 0xff;

  const br = (b >> 16) & 0xff;
  const bg = (b >> 8) & 0xff;
  const bb = b & 0xff;

  const rr = Math.round(ar + (br - ar) * clamped);
  const rg = Math.round(ag + (bg - ag) * clamped);
  const rb = Math.round(ab + (bb - ab) * clamped);

  return (
    '#' +
    rr.toString(16).padStart(2, '0') +
    rg.toString(16).padStart(2, '0') +
    rb.toString(16).padStart(2, '0')
  );
}

/**
 * Hi-Bit 5-Tone Hue-Shifted & Selective-Outline (Sel-Out) Palette System.
 * Zero flat pure-black outlines: every material & body region uses darkened hue-shifted outlines!
 */
export class PaletteSystem {
  public static readonly MATERIALS: Record<string, MaterialRamp> = {
    ashStone: {
      deepShadow: '#161824',
      shadow: '#26293b',
      mid: '#3f445c',
      light: '#646b87',
      highlight: '#9ea6c4'
    },
    volcanicStone: {
      deepShadow: '#16112e',
      shadow: '#28214f',
      mid: '#423975',
      light: '#675c9e',
      highlight: '#a698d6'
    },
    terracotta: {
      deepShadow: '#261126',
      shadow: '#542033',
      mid: '#943a31',
      light: '#cf5e3c',
      highlight: '#f7ad6a'
    },
    clayRoof: {
      deepShadow: '#211026',
      shadow: '#4a1b2e',
      mid: '#872c30',
      light: '#c44935',
      highlight: '#f59256'
    },
    wetWood: {
      deepShadow: '#1c1224',
      shadow: '#3b2430',
      mid: '#664035',
      light: '#996645',
      highlight: '#cfa06b'
    },
    milpaCorn: {
      deepShadow: '#0d1c24',
      shadow: '#163b33',
      mid: '#266941',
      light: '#569e47',
      highlight: '#f2cf57'
    },
    milpaDirt: {
      deepShadow: '#1c1324',
      shadow: '#302029',
      mid: '#52372e',
      light: '#78523d',
      highlight: '#a87a54'
    },
    tearWater: {
      deepShadow: '#081733',
      shadow: '#0e3263',
      mid: '#155c99',
      light: '#3098cf',
      highlight: '#bae6fd'
    },
    lavenderGrass: {
      deepShadow: '#0e1f2b',
      shadow: '#164038',
      mid: '#246947',
      light: '#44995c',
      highlight: '#c084fc'
    },
    fiestaStone: {
      deepShadow: '#1d0e36',
      shadow: '#381b5e',
      mid: '#5c2d8a',
      light: '#884bb3',
      highlight: '#fcd34d'
    }
  };

  /**
   * Emiliano (24x32) with Selective Outlining (Sel-Out) tokens:
   * - `u` = warm espresso-umber outline around hair, skin & shorts
   * - `v` = deep crimson-plum outline around red shirt & sneakers
   * - `n` = deep indigo-navy outline around backpack & white socks/stripe
   */
  public static getEmilianoPalette(stage: number): ColorMap {
    const mono: ColorMap = {
      u: '#1b1d29', // Sel-Out warm/skin-slate
      v: '#181a24', // Sel-Out shirt-slate
      n: '#141620', // Sel-Out indigo-slate
      H: '#2c2f3d',
      h: '#44485c',
      L: '#636880',
      S: '#b5bac9',
      s: '#83889c',
      E: '#161822',
      w: '#eef0f6',
      R: '#595d70',
      r: '#3b3e4d',
      W: '#dce0eb',
      K: '#232633',
      B: '#404454',
      b: '#676c82',
      P: '#363947',
      p: '#242733',
      T: '#72778c',
      t: '#4d5163'
    };

    const vibrant: ColorMap = {
      u: '#36191b', // Sel-Out warm espresso-brown (skin/hair/wood)
      v: '#420e22', // Sel-Out deep wine-burgundy (shirt/shoes)
      n: '#141e42', // Sel-Out deep midnight-indigo (backpack/socks)
      H: '#3d1d1c',
      h: '#6b3620',
      L: '#a65c32',
      S: '#f6c6a4',
      s: '#d18d68',
      E: '#1f1224',
      w: '#ffffff',
      R: '#e11d48', // Rich Mexican carmine-red shirt
      r: '#9f1239',
      W: '#f8fafc',
      K: '#450a0a',
      B: '#2563eb',
      b: '#60a5fa',
      P: '#713f26',
      p: '#472417',
      T: '#f97316',
      t: '#c2410c'
    };

    const ratios = [0, 0.24, 0.5, 0.76, 1.0, 1.0];
    const t = ratios[Math.max(0, Math.min(5, stage))] ?? 0;

    const out: ColorMap = {};
    for (const k of Object.keys(mono)) {
      out[k] = lerpHexColor(mono[k], vibrant[k], t);
    }
    return out;
  }

  /**
   * Chispa (24x24) with Selective Outlining (Sel-Out) tokens:
   * - `u` = body/chest dark sienna outline
   * - `v` = wing deep royal-violet outline
   * - `n` = tail deep ocean-indigo outline
   */
  public static getChispaPalette(photosCollected: number): ColorMap {
    const stage = Math.max(0, Math.min(5, photosCollected));

    const pal: ColorMap = {
      u: '#1d1f2b',
      v: '#191b26',
      n: '#161824',
      B: '#989db0',
      b: '#686d80',
      l: '#c4c9d9',
      C: '#dadde8',
      c: '#a4a9bd',
      E: '#ffffff',
      N: '#343746',
      W: '#767b8f',
      w: '#54586b',
      p: '#a2a7ba',
      T: '#898e9e',
      s: '#606578',
      t: '#484c5c'
    };

    if (stage >= 1) {
      pal.C = '#FDE047';
      pal.c = '#EAB308';
      pal.u = '#3b2510';
    }
    if (stage >= 2) {
      pal.B = '#F97316';
      pal.b = '#9A3412';
      pal.l = '#FDBA74';
      pal.N = '#431407';
      pal.u = '#451a08';
    }
    if (stage >= 3) {
      pal.W = '#9333EA';
      pal.w = '#EF4444';
      pal.p = '#F472B6';
      pal.v = '#3b0764';
    }
    if (stage >= 4) {
      pal.T = '#38BDF8';
      pal.s = '#0284C7';
      pal.t = '#EF4444';
      pal.n = '#0c2e59';
    }
    if (stage >= 5) {
      pal.l = '#FEF08A';
      pal.C = '#FEF9C3';
    }

    return pal;
  }

  public static getChispaSparkColors(photosCollected: number): number[] {
    switch (Math.max(0, Math.min(5, photosCollected))) {
      case 0:
        return [0xd4d4d8, 0x9ca3af];
      case 1:
        return [0xfde047, 0xfef08a];
      case 2:
        return [0xfde047, 0xf97316, 0xfdba74];
      case 3:
        return [0xfde047, 0xf97316, 0xef4444, 0x9333ea];
      case 4:
        return [0xfde047, 0xf97316, 0xef4444, 0x9333ea, 0x38bdf8];
      default:
        return [0xfef08a, 0xfde047, 0xf97316, 0xef4444, 0xa855f7, 0x38bdf8, 0x4ade80];
    }
  }
}
