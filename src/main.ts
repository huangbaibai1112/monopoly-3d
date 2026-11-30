import './styles/main.css';
import { GameEngine } from './game/GameEngine';
import type { GameConfig } from './game/types';
import { SceneManager } from './scene/SceneManager';
import { GameHud } from './ui/GameHud';

const sceneContainer = document.getElementById('scene-container');
const hudRoot = document.getElementById('hud-root');

if (!sceneContainer || !hudRoot) {
  throw new Error('Failed to find #scene-container or #hud-root in index.html');
}

const DEFAULT_STAGE3_CONFIG: GameConfig = {
  players: [
    { presetId: 0, control: 'human' },
    { presetId: 1, control: 'ai' },
    { presetId: 2, control: 'ai' },
    { presetId: 3, control: 'ai' }
  ],
  maxRounds: 20,
  startingCash: 15000
};

let hud: GameHud | null = null;
let engine: GameEngine | null = null;

const sceneManager = new SceneManager({
  container: sceneContainer,
  onTileSelect: (tile) => {
    hud?.showTile(tile);
  }
});

hud = new GameHud(hudRoot, {
  onRollDice: () => engine?.triggerHumanRoll(),
  onResetCamera: () => {
    sceneManager.resetCamera();
    hud?.showToast('已复位至当前玩家回合视角');
  },
  onOverviewCamera: () => {
    sceneManager.focusOverviewCamera();
    hud?.showToast('已切换至棋盘全景视角');
  },
  onToggleSpeed: () => {
    const next: 1 | 2 = sceneManager.getSpeedMultiplier() === 1 ? 2 : 1;
    sceneManager.setSpeedMultiplier(next);
    hud?.showToast(`动画与 AI 节奏已切换为 ${next}x`);
    return next;
  },
  onRestartGame: () => {
    engine?.startNewGame(DEFAULT_STAGE3_CONFIG);
    hud?.showToast('已开启新一局《中国之旅》');
  },
  onFocusPlayer: (playerId) => {
    if (sceneManager.isMoving()) return;
    sceneManager.focusOnPlayer(playerId);
  },
  onCloseTileCard: () => sceneManager.clearTileSelection()
});

engine = new GameEngine(sceneManager, {
  onStateChange: (snapshot) => hud?.updateState(snapshot),
  onToast: (message) => hud?.showToast(message),
  onRequestDecision: (decision) => {
    if (!hud) return Promise.resolve(false);
    return hud.showDecisionModal(decision);
  },
  onShowEventCard: (card, player, autoCloseMs) => {
    if (!hud) return Promise.resolve();
    return hud.showEventCardModal(card, player, autoCloseMs);
  }
});

engine.startNewGame(DEFAULT_STAGE3_CONFIG);
