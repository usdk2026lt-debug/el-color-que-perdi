import Phaser from 'phaser';
import { gameConfig } from './config/gameConfig';
import { UIOverlay } from './ui/UIOverlay';

const game = new Phaser.Game(gameConfig);
UIOverlay.attach(game);

(window as unknown as { __EL_COLOR_GAME__: Phaser.Game }).__EL_COLOR_GAME__ = game;
