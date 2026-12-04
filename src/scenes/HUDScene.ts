import Phaser from 'phaser';
import { SoundManager } from '../audio/SoundManager';
import { GameState } from '../state/GameState';
import { UIOverlay } from '../ui/UIOverlay';

const LEVEL_SCENE_KEYS: Record<number, string> = {
  1: 'Level1HouseScene',
  2: 'Level2AlleyScene',
  3: 'Level3MilpaScene',
  4: 'Level4RiverScene',
  5: 'Level5FestivalScene'
};

export class HUDScene extends Phaser.Scene {
  constructor() {
    super('HUDScene');
  }

  public create(): void {
    UIOverlay.clearScreenLayer();
    UIOverlay.setHudVisible(true);
    UIOverlay.syncHud();

    const onRestart = () => this.restartCurrentLevel();
    const onReturnTitle = () => this.returnToTitle();

    GameState.on('request-restart-level', onRestart);
    GameState.on('request-return-title', onReturnTitle);

    this.input.keyboard?.on('keydown-P', () => {
      SoundManager.playUiMove();
      GameState.togglePause();
    });
    this.input.keyboard?.on('keydown-M', () => {
      GameState.toggleMute();
    });
    this.input.keyboard?.on('keydown-C', () => {
      if (GameState.paused) {
        SoundManager.playUiMove();
        GameState.toggleDifficultyMode();
      }
    });
    this.input.keyboard?.on('keydown-R', () => {
      if (GameState.paused) this.restartCurrentLevel();
    });
    this.input.keyboard?.on('keydown-T', () => {
      if (GameState.paused) this.returnToTitle();
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      GameState.off('request-restart-level', onRestart);
      GameState.off('request-return-title', onReturnTitle);
      UIOverlay.setHudVisible(false);
    });
  }

  private restartCurrentLevel(): void {
    const key = LEVEL_SCENE_KEYS[GameState.currentLevel];
    GameState.setPaused(false);
    GameState.prepareForLevel(GameState.currentLevel, false);
    if (key) {
      this.scene.stop(key);
      this.scene.start(key);
      this.scene.bringToTop();
      UIOverlay.setHudVisible(true);
    }
  }

  private returnToTitle(): void {
    const key = LEVEL_SCENE_KEYS[GameState.currentLevel];
    GameState.setPaused(false);
    UIOverlay.setHudVisible(false);
    if (key) this.scene.stop(key);
    this.scene.start('TitleScene');
  }
}
