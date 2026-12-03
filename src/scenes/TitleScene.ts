import Phaser from 'phaser';
import { PixelFactory } from '../art/PixelFactory';
import { SoundManager } from '../audio/SoundManager';
import { GameState } from '../state/GameState';
import { DEPTH } from '../systems/Depths';
import { MICTLAN_LEVELS, UIOverlay } from '../ui/UIOverlay';

interface FallingPetal {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  wobble: number;
}

export class TitleScene extends Phaser.Scene {
  private petals: FallingPetal[] = [];
  private selectedIndex = 0;
  private levelIndex = 0;
  private candleHalo!: Phaser.GameObjects.Image;
  private glowPulse = 0;

  constructor() {
    super('TitleScene');
  }

  public create(): void {
    this.scene.stop('HUDScene');
    this.petals = [];
    this.selectedIndex = 0;
    this.levelIndex = 0;

    const cam = this.cameras.main;
    cam.setBackgroundColor('#090814');
    cam.fadeIn(450, 0, 0, 0);

    SoundManager.setTension(0);
    SoundManager.playMusic('title');

    this.input.once('pointerdown', () => {
      SoundManager.unlock();
      SoundManager.playMusic('title');
    });
    this.input.keyboard?.once('keydown', () => {
      SoundManager.unlock();
      SoundManager.playMusic('title');
    });

    this.buildNocturnalPuebloBackdrop();

    const garlandKeys = ['papel_purple', 'papel_orange', 'papel_pink', 'papel_cyan', 'papel_yellow'];
    for (let x = 12; x < 480; x += 22) {
      const pk = garlandKeys[Math.floor(x / 22) % garlandKeys.length];
      const flag = this.add.sprite(x, 10, pk, 0).setAlpha(0.88).setDepth(DEPTH.BG_PROPS);
      flag.play(`${pk}_wave`);
    }

    for (let i = 0; i < 30; i++) {
      const sprite = this.add
        .image(Phaser.Math.Between(0, 480), Phaser.Math.Between(0, 270), 'cempasuchil_petal')
        .setDepth(DEPTH.PARTICLES)
        .setAlpha(0.92);
      this.petals.push({
        sprite,
        vx: -18 - Math.random() * 14,
        vy: 16 + Math.random() * 14,
        wobble: Math.random() * Math.PI * 2
      });
    }

    this.candleHalo = this.add
      .image(240, 114, 'warm_glow_circle')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.LIGHT_GLOW);

    const candle = this.add.sprite(240, 120, 'candle_prop', 1).setDepth(DEPTH.INTERACTABLES);
    candle.play('candle_flame_loop');

    // Render 100% crisp DOM Title Menu & Submodals
    const uiCtrl = UIOverlay.renderTitleScreen({
      onStart: () => this.startNewJourney(),
      onSelectLevel: (num, key) => this.launchSelectedLevel(num, key)
    });

    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (ev.code === 'KeyM') {
        GameState.toggleMute();
        return;
      }

      const mode = uiCtrl.getMode();
      if (mode === 'controls') {
        if (['Escape', 'Space', 'Enter', 'KeyZ', 'KeyE'].includes(ev.code)) {
          SoundManager.playUiMove();
          uiCtrl.closeSubmodals();
        }
        return;
      }

      if (mode === 'levels') {
        if (ev.code === 'Escape') {
          SoundManager.playUiMove();
          uiCtrl.closeSubmodals();
        } else if (ev.code === 'ArrowUp' || ev.code === 'KeyW') {
          this.levelIndex = (this.levelIndex + MICTLAN_LEVELS.length - 1) % MICTLAN_LEVELS.length;
          SoundManager.playUiMove();
          uiCtrl.setLevelCursor(this.levelIndex);
        } else if (ev.code === 'ArrowDown' || ev.code === 'KeyS') {
          this.levelIndex = (this.levelIndex + 1) % MICTLAN_LEVELS.length;
          SoundManager.playUiMove();
          uiCtrl.setLevelCursor(this.levelIndex);
        } else if (['Space', 'Enter', 'KeyZ', 'KeyE'].includes(ev.code)) {
          const chosen = MICTLAN_LEVELS[this.levelIndex];
          this.launchSelectedLevel(chosen.num, chosen.key);
        } else if (ev.key >= '1' && ev.key <= '5') {
          const chosen = MICTLAN_LEVELS[parseInt(ev.key, 10) - 1];
          this.launchSelectedLevel(chosen.num, chosen.key);
        }
        return;
      }

      if (ev.code === 'ArrowUp' || ev.code === 'KeyW') {
        this.selectedIndex = (this.selectedIndex + 2) % 3;
        SoundManager.playUiMove();
        uiCtrl.setSelected(this.selectedIndex);
      } else if (ev.code === 'ArrowDown' || ev.code === 'KeyS') {
        this.selectedIndex = (this.selectedIndex + 1) % 3;
        SoundManager.playUiMove();
        uiCtrl.setSelected(this.selectedIndex);
      } else if (['Space', 'Enter', 'KeyZ', 'KeyE'].includes(ev.code)) {
        if (this.selectedIndex === 0) this.startNewJourney();
        else if (this.selectedIndex === 1) uiCtrl.openControls();
        else uiCtrl.openLevels();
      }
    });
  }

  private startNewJourney(): void {
    SoundManager.playUiConfirm();
    UIOverlay.clearScreenLayer();
    GameState.startNewGame();
    this.cameras.main.fadeOut(380, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start('IntroScene');
    });
  }

  private launchSelectedLevel(levelNum: number, sceneKey: string): void {
    SoundManager.playUiConfirm();
    UIOverlay.clearScreenLayer();
    GameState.prepareForLevel(levelNum);
    this.cameras.main.fadeOut(320, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(sceneKey);
      this.scene.launch('HUDScene');
    });
  }

  private buildNocturnalPuebloBackdrop(): void {
    if (!this.textures.exists('title_sky_dither')) {
      const tex = this.textures.createCanvas('title_sky_dither', 480, 270)!;
      const ctx = tex.getContext();
      PixelFactory.drawDitheredGradient(ctx, 0, 0, 480, 210, [
        '#080614',
        '#151030',
        '#2b194d',
        '#462161'
      ]);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(390, 34, 14, 14);
      ctx.fillStyle = '#151030';
      ctx.fillRect(395, 32, 12, 12);

      for (let i = 0; i < 55; i++) {
        ctx.fillStyle = i % 3 === 0 ? '#fef08a' : '#94a3b8';
        ctx.fillRect((i * 67 + 19) % 476, (i * 31 + 11) % 140, 1, 1);
      }

      ctx.fillStyle = '#140e29';
      ctx.beginPath();
      ctx.moveTo(0, 215);
      ctx.lineTo(95, 138);
      ctx.lineTo(205, 195);
      ctx.lineTo(320, 128);
      ctx.lineTo(480, 198);
      ctx.lineTo(480, 270);
      ctx.lineTo(0, 270);
      ctx.fill();

      ctx.fillStyle = '#0c0818';
      ctx.fillRect(0, 204, 480, 66);
      ctx.fillRect(54, 158, 26, 48);
      ctx.fillRect(60, 146, 14, 12);
      ctx.fillRect(88, 174, 48, 32);
      ctx.fillRect(344, 172, 62, 36);
      ctx.fillRect(414, 180, 56, 28);

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(65, 166, 4, 7);
      ctx.fillRect(104, 184, 6, 8);
      ctx.fillRect(362, 184, 6, 8);
      ctx.fillRect(382, 184, 6, 8);

      ctx.fillStyle = '#231e42';
      ctx.fillRect(212, 132, 56, 6);
      ctx.fillStyle = '#151129';
      ctx.fillRect(216, 138, 48, 68);

      tex.refresh();
    }
    this.add.image(240, 135, 'title_sky_dither').setDepth(DEPTH.SKY);
  }

  public update(_time: number, delta: number): void {
    const dt = delta / 1000;
    this.glowPulse += dt * 4.2;

    this.candleHalo.setScale(1.05 + Math.sin(this.glowPulse) * 0.08);
    this.candleHalo.setAlpha(0.75 + Math.cos(this.glowPulse * 1.3) * 0.1);

    for (const p of this.petals) {
      p.wobble += dt * 3;
      p.sprite.x += (p.vx + Math.sin(p.wobble) * 6) * dt;
      p.sprite.y += p.vy * dt;
      if (p.sprite.y > 276 || p.sprite.x < -8) {
        p.sprite.x = Phaser.Math.Between(60, 490);
        p.sprite.y = -6;
      }
    }
  }
}
