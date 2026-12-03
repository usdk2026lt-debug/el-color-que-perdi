import Phaser from 'phaser';
import { SoundManager } from '../audio/SoundManager';
import { GameState } from '../state/GameState';
import { DEPTH } from '../systems/Depths';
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

    if (GameState.isTouchDevice) {
      this.buildTouchControls();
    }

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

  private buildTouchControls(): void {
    this.input.addPointer(3);
    const makeBtn = (
      x: number,
      y: number,
      w: number,
      h: number,
      onDown: () => void,
      onUp: () => void
    ) => {
      const r = this.add
        .rectangle(x, y, w, h, 0xffffff, 0.15)
        .setStrokeStyle(1, 0xfde047, 0.4)
        .setDepth(DEPTH.LIGHT_GLOW + 5)
        .setInteractive();
      r.on('pointerdown', onDown);
      r.on('pointerup', onUp);
      r.on('pointerout', onUp);
    };

    makeBtn(26, 226, 28, 28, () => (GameState.touch.left = true), () => (GameState.touch.left = false));
    makeBtn(86, 226, 28, 28, () => (GameState.touch.right = true), () => (GameState.touch.right = false));
    makeBtn(56, 198, 28, 28, () => (GameState.touch.up = true), () => (GameState.touch.up = false));
    makeBtn(56, 250, 28, 28, () => (GameState.touch.down = true), () => (GameState.touch.down = false));

    makeBtn(
      444,
      236,
      34,
      34,
      () => {
        GameState.touch.jumpHeld = true;
        GameState.touch.jumpJustPressed = true;
      },
      () => {
        GameState.touch.jumpHeld = false;
      }
    );
    makeBtn(402, 242, 30, 26, () => (GameState.touch.dashJustPressed = true), () => {});
    makeBtn(444, 196, 32, 26, () => (GameState.touch.pulseJustPressed = true), () => {});
    makeBtn(402, 204, 28, 24, () => (GameState.touch.inspectJustPressed = true), () => {});
  }
}
