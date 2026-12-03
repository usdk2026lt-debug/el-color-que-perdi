import Phaser from 'phaser';
import { ArchitectureFactory } from '../art/ArchitectureFactory';
import { MemoryArtFactory } from '../art/MemoryArtFactory';
import { PixelFactory } from '../art/PixelFactory';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  public create(): void {
    // Pre-renders 128x96 Hi-Bit Memory Polaroids, core pixel sheets, and colonial architecture once
    MemoryArtFactory.generateAllPortraits(this);
    PixelFactory.generateAllAssets(this);
    ArchitectureFactory.generateAllAssets(this);
    this.scene.start('TitleScene');
  }
}
