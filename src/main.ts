import './styles/main.css';
import { SceneManager } from './scene/SceneManager';
import { Stage1Hud } from './ui/Stage1Hud';

const sceneContainer = document.getElementById('scene-container');
const hudRoot = document.getElementById('hud-root');

if (!sceneContainer || !hudRoot) {
  throw new Error('Failed to find #scene-container or #hud-root in index.html');
}

let hud: Stage1Hud | null = null;

const sceneManager = new SceneManager({
  container: sceneContainer,
  onTileSelect: (tile) => {
    hud?.showTile(tile);
  }
});

hud = new Stage1Hud(hudRoot, {
  onResetCamera: () => sceneManager.resetCamera(),
  onToggleAutoRotate: () => {
    const next = !sceneManager.isAutoRotateEnabled();
    sceneManager.setAutoRotate(next);
    return next;
  },
  onCloseTileCard: () => sceneManager.clearTileSelection()
});
