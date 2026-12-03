import Phaser from 'phaser';
import { BootScene } from '../scenes/BootScene';
import { HUDScene } from '../scenes/HUDScene';
import { IntroScene } from '../scenes/IntroScene';
import { Level1HouseScene } from '../scenes/Level1HouseScene';
import { Level2AlleyScene } from '../scenes/Level2AlleyScene';
import { Level3MilpaScene } from '../scenes/Level3MilpaScene';
import { Level4RiverScene } from '../scenes/Level4RiverScene';
import { Level5FestivalScene } from '../scenes/Level5FestivalScene';
import { MemoryRevealScene } from '../scenes/MemoryRevealScene';
import { TitleScene } from '../scenes/TitleScene';

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: 480,
  height: 270,
  backgroundColor: '#06060b',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  render: {
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    powerPreference: 'high-performance'
  },
  fps: {
    target: 60,
    smoothStep: true
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false
    }
  },
  scene: [
    BootScene,
    TitleScene,
    IntroScene,
    MemoryRevealScene,
    Level1HouseScene,
    Level2AlleyScene,
    Level3MilpaScene,
    Level4RiverScene,
    Level5FestivalScene,
    HUDScene
  ]
};
