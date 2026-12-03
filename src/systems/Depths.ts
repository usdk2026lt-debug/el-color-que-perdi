/**
 * Strict global rendering depth hierarchy across all scenes.
 * Guarantees background props/walls NEVER occlude platforms, enemies, or Emiliano.
 */
export enum DEPTH {
  SKY = 0,
  PARALLAX_FAR = 1,
  PARALLAX_MID = 2,
  PARALLAX_NEAR = 3,
  BG_PROPS = 5,
  PLATFORMS = 10,
  INTERACTABLES = 15,
  ENEMIES = 20,
  PLAYER = 25,
  CHISPA = 26,
  PARTICLES = 30,
  DARKNESS = 40,
  LIGHT_GLOW = 45,
  FG_SILHOUETTE = 50,
  DEBUG = 99
}
