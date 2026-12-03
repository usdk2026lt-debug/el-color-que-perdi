import Phaser from 'phaser';
import { ArchitectureFactory } from '../art/ArchitectureFactory';
import { MemoryArtFactory } from '../art/MemoryArtFactory';
import { PixelFactory } from '../art/PixelFactory';
import { EasterEggSystem } from '../systems/EasterEggSystem';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  public create(): void {
    // Pre-renders 128x96 4:3 Memory Polaroids, core sprites, colonial architecture & Easter Eggs once
    MemoryArtFactory.generateAllPortraits(this);
    PixelFactory.generateAllAssets(this);
    ArchitectureFactory.generateAllAssets(this);
    EasterEggSystem.generateTextures(this);
    this.scene.start('TitleScene');
  }
}
