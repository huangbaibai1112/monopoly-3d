import './styles/main.css';
import { GameEngine } from './game/GameEngine';
import { loadGameRecord } from './game/storage';
import { SceneManager } from './scene/SceneManager';
import { GameHud } from './ui/GameHud';
import { OverlayScreens } from './ui/OverlayScreens';

const sceneContainer = document.getElementById('scene-container');
const hudRoot = document.getElementById('hud-root');

if (!sceneContainer || !hudRoot) {
  throw new Error('Failed to find #scene-container or #hud-root in index.html');
}

let hud: GameHud | null = null;
let engine: GameEngine | null = null;
let overlays: OverlayScreens | null = null;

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
  onEndGameConfirmed: () => {
    engine?.abortGame();
    hud?.setGameplayVisible(false);
    overlays?.showTitle(null);
  },
  onPlayAgain: () => {
    hud?.setGameplayVisible(false);
    sceneManager.enterShowcasePreview();
    overlays?.showSetup();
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
  onTurnBanner: (round, player) => hud?.showTurnBanner(round, player, sceneManager.getSpeedMultiplier()),
  onSpeechBubble: (playerId, quip) => {
    const pos = sceneManager.projectPlayerScreenPos(playerId);
    if (pos) {
      hud?.showSpeechBubble(pos.x, pos.y, quip, sceneManager.getSpeedMultiplier());
    }
  },
  onCashDelta: (playerId, text, tone) => {
    const pos = sceneManager.projectPlayerScreenPos(playerId);
    if (pos) {
      hud?.showFloatingDelta(pos.x, pos.y, text, tone);
    }
  },
  onRequestDecision: (decision) => {
    if (!hud) return Promise.resolve(false);
    return hud.showDecisionModal(decision);
  },
  onShowEventCard: (card, player, autoCloseMs) => {
    if (!hud) return Promise.resolve();
    return hud.showEventCardModal(card, player, autoCloseMs);
  }
});

overlays = new OverlayScreens(hudRoot, {
  onStartNewGame: (config) => {
    hud?.setGameplayVisible(true);
    engine?.startNewGame(config);
  },
  onContinueSavedGame: (saved) => {
    hud?.setGameplayVisible(true);
    engine?.restoreSavedGame(saved);
  }
});

// Launch on the cream-tabletop Title Screen with slowly rotating 3D board preview
sceneManager.enterShowcasePreview();
overlays.showTitle(loadGameRecord());
