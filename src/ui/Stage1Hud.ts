import type { TileData, TileType } from '../game/types';

export interface Stage1HudHandlers {
  onResetCamera: () => void;
  onToggleAutoRotate: () => boolean;
  onCloseTileCard: () => void;
}

const TILE_TYPE_LABELS: Record<TileType, string> = {
  start: '起点格',
  city: '中国城市',
  hub: '交通枢纽',
  chance: '机会格',
  fate: '命运格',
  rest: '休息驿站'
};

export class Stage1Hud {
  private readonly root: HTMLElement;
  private readonly handlers: Stage1HudHandlers;
  private readonly tileCardEl: HTMLDivElement;
  private readonly rotateBtn: HTMLButtonElement;

  constructor(root: HTMLElement, handlers: Stage1HudHandlers) {
    this.root = root;
    this.handlers = handlers;

    this.root.innerHTML = '';

    // Top-left title badge card
    const headerCard = document.createElement('div');
    headerCard.className = 'hud-card hud-brand';
    headerCard.innerHTML = `
      <div class="hud-brand-row">
        <span class="hud-brand-dot"></span>
        <h1 class="hud-title">中国之旅</h1>
        <span class="hud-stage-tag">3D 沙盘棋盘</span>
      </div>
      <p class="hud-subtitle">拖拽旋转 · 滚轮缩放 · 点击任意格子查看详情</p>
    `;
    this.root.appendChild(headerCard);

    // Bottom-right camera controls
    const controlsBar = document.createElement('div');
    controlsBar.className = 'hud-controls';

    this.rotateBtn = document.createElement('button');
    this.rotateBtn.type = 'button';
    this.rotateBtn.className = 'hud-btn';
    this.rotateBtn.textContent = '缓慢旋转';
    this.rotateBtn.addEventListener('click', () => {
      const active = this.handlers.onToggleAutoRotate();
      this.rotateBtn.classList.toggle('is-active', active);
      this.rotateBtn.textContent = active ? '停止旋转' : '缓慢旋转';
    });

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'hud-btn hud-btn-primary';
    resetBtn.textContent = '视角复位';
    resetBtn.addEventListener('click', () => this.handlers.onResetCamera());

    controlsBar.append(this.rotateBtn, resetBtn);
    this.root.appendChild(controlsBar);

    // Floating tile details card (hidden until a tile is clicked)
    this.tileCardEl = document.createElement('div');
    this.tileCardEl.className = 'hud-card tile-inspector is-hidden';
    this.root.appendChild(this.tileCardEl);
  }

  public showTile(tile: TileData | null): void {
    if (!tile) {
      this.tileCardEl.classList.add('is-hidden');
      return;
    }

    const typeLabel = TILE_TYPE_LABELS[tile.type];
    const regionPart = tile.regionName ? ` · ${tile.regionName}` : '';

    let detailsHtml = '';
    if (tile.type === 'city' && tile.price !== undefined && tile.tolls) {
      detailsHtml = `
        <div class="tile-meta-grid">
          <div class="tile-meta-item">
            <span class="tile-meta-label">购地价格</span>
            <span class="tile-meta-value">¥${tile.price}</span>
          </div>
          <div class="tile-meta-item">
            <span class="tile-meta-label">建房升级</span>
            <span class="tile-meta-value">¥${tile.buildCost ?? 0} / 级</span>
          </div>
        </div>
        <div class="tile-tolls">
          <div class="tile-toll-row"><span>空地过路费</span><strong>¥${tile.tolls[0]}</strong></div>
          <div class="tile-toll-row"><span>1 级小屋</span><strong>¥${tile.tolls[1]}</strong></div>
          <div class="tile-toll-row"><span>2 级洋房</span><strong>¥${tile.tolls[2]}</strong></div>
          <div class="tile-toll-row"><span>3 级地标酒店</span><strong>¥${tile.tolls[3]}</strong></div>
        </div>
      `;
    } else if (tile.type === 'hub' && tile.price !== undefined) {
      detailsHtml = `
        <div class="tile-meta-grid">
          <div class="tile-meta-item">
            <span class="tile-meta-label">枢纽购价</span>
            <span class="tile-meta-value">¥${tile.price}</span>
          </div>
          <div class="tile-meta-item">
            <span class="tile-meta-label">归属状态</span>
            <span class="tile-meta-value">无主待购</span>
          </div>
        </div>
        <div class="tile-tolls">
          <div class="tile-toll-row"><span>拥有 1 / 2 / 3 / 4 座</span><strong>¥300 / ¥600 / ¥1200 / ¥2400</strong></div>
        </div>
      `;
    }

    this.tileCardEl.innerHTML = `
      <div class="tile-inspector-banner" style="background: ${tile.accentColor}">
        <span class="tile-inspector-type">${typeLabel}${regionPart}</span>
        <button type="button" class="tile-close-btn" aria-label="关闭详情">×</button>
      </div>
      <div class="tile-inspector-body">
        <div class="tile-inspector-head">
          <h2>${tile.name}</h2>
          <span class="tile-index-badge">#${tile.id + 1}</span>
        </div>
        <p class="tile-inspector-desc">${tile.description}</p>
        ${detailsHtml}
      </div>
    `;

    const closeBtn = this.tileCardEl.querySelector('.tile-close-btn');
    closeBtn?.addEventListener('click', () => {
      this.tileCardEl.classList.add('is-hidden');
      this.handlers.onCloseTileCard();
    });

    this.tileCardEl.classList.remove('is-hidden');
  }
}
