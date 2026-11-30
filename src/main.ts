import './styles/main.css';
import { BOARD_TILES } from './game/boardData';
import { SceneManager } from './scene/SceneManager';
import { Stage2Hud, type PlayerHudSnapshot } from './ui/Stage2Hud';

const sceneContainer = document.getElementById('scene-container');
const hudRoot = document.getElementById('hud-root');

if (!sceneContainer || !hudRoot) {
  throw new Error('Failed to find #scene-container or #hud-root in index.html');
}

let hud: Stage2Hud | null = null;

function buildRosterSnapshots(scene: SceneManager): PlayerHudSnapshot[] {
  const activeId = scene.getActivePlayerId();
  return scene.getPlayers().map((piece) => ({
    preset: piece.preset,
    tileId: piece.tileId,
    isActive: piece.id === activeId
  }));
}

const sceneManager = new SceneManager({
  container: sceneContainer,
  onTileSelect: (tile) => {
    hud?.showTile(tile);
  },
  onPlayerStep: () => {
    hud?.updateRoster(buildRosterSnapshots(sceneManager));
  }
});

hud = new Stage2Hud(hudRoot, {
  onHopActivePlayer: async () => {
    if (sceneManager.isMoving()) return;
    const activeId = sceneManager.getActivePlayerId();
    const piece = sceneManager.getPlayers()[activeId];
    const steps = Math.floor(Math.random() * 5) + 2; // 2..6 steps for clear multi-hop preview

    hud?.setBusy(true);
    hud?.showToast(`${piece.preset.name} 准备前进 ${steps} 格`);
    const landedTileId = await sceneManager.movePlayerSteps(activeId, steps);
    const tileName = BOARD_TILES[landedTileId]?.name ?? '起点';
    hud?.updateRoster(buildRosterSnapshots(sceneManager));
    hud?.showToast(`${piece.preset.name} 抵达 ${tileName}`);
    hud?.setBusy(false);
  },
  onNextTurn: () => {
    if (sceneManager.isMoving()) return;
    const count = sceneManager.getPlayers().length;
    const nextId = (sceneManager.getActivePlayerId() + 1) % count;
    sceneManager.setActivePlayer(nextId, true);
    const nextPiece = sceneManager.getPlayers()[nextId];
    const tileName = BOARD_TILES[nextPiece.tileId]?.name ?? '起点';
    hud?.updateRoster(buildRosterSnapshots(sceneManager));
    hud?.showToast(`轮到 ${nextPiece.preset.name} · 当前位于 ${tileName}`);
  },
  onSelectPlayer: (playerId) => {
    if (sceneManager.isMoving()) return;
    sceneManager.setActivePlayer(playerId, true);
    const piece = sceneManager.getPlayers()[playerId];
    hud?.updateRoster(buildRosterSnapshots(sceneManager));
    hud?.showToast(`镜头已聚焦 ${piece.preset.name}`);
  },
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
    hud?.showToast(`动画速度已切换为 ${next}x`);
    return next;
  },
  onCloseTileCard: () => sceneManager.clearTileSelection()
});

hud.updateRoster(buildRosterSnapshots(sceneManager));
