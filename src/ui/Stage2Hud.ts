import { BOARD_TILES } from '../game/boardData';
import type { CharacterPreset, TileData, TileType } from '../game/types';

export interface PlayerHudSnapshot {
  preset: CharacterPreset;
  tileId: number;
  isActive: boolean;
}

export interface Stage2HudHandlers {
  onHopActivePlayer: () => void;
  onNextTurn: () => void;
  onSelectPlayer: (playerId: number) => void;
  onResetCamera: () => void;
  onOverviewCamera: () => void;
  onToggleSpeed: () => 1 | 2;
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

export class Stage2Hud {
  private readonly root: HTMLElement;
  private readonly handlers: Stage2HudHandlers;
  private readonly rosterListEl: HTMLDivElement;
  private readonly tileCardEl: HTMLDivElement;
  private readonly toastEl: HTMLDivElement;
  private readonly hopBtn: HTMLButtonElement;
  private readonly nextTurnBtn: HTMLButtonElement;
  private readonly speedBtn: HTMLButtonElement;
  private toastTimer: number | null = null;

  constructor(root: HTMLElement, handlers: Stage2HudHandlers) {
    this.root = root;
    this.handlers = handlers;
    this.root.innerHTML = '';

    // 1. Top-left refined brand plaque
    const headerCard = document.createElement('div');
    headerCard.className = 'hud-card hud-brand';
    headerCard.innerHTML = `
      <div class="hud-brand-row">
        <span class="hud-brand-dot"></span>
        <h1 class="hud-title">中国之旅</h1>
        <span class="hud-stage-tag">棋子与镜头</span>
      </div>
      <p class="hud-subtitle">点击前进体验跳跃跟随 · 点击玩家切换回合视角</p>
    `;
    this.root.appendChild(headerCard);

    // 2. Top-center lightweight event toast
    this.toastEl = document.createElement('div');
    this.toastEl.className = 'hud-toast is-hidden';
    this.root.appendChild(this.toastEl);

    // 3. Right-side 4-player animal roster panel
    const rosterPanel = document.createElement('aside');
    rosterPanel.className = 'hud-card player-roster';
    rosterPanel.innerHTML = `
      <div class="roster-header">
        <span class="roster-title">旅人队列</span>
        <span class="roster-hint">点击切视角</span>
      </div>
    `;
    this.rosterListEl = document.createElement('div');
    this.rosterListEl.className = 'roster-list';
    rosterPanel.appendChild(this.rosterListEl);
    this.root.appendChild(rosterPanel);

    // 4. Bottom-right camera & movement action dock
    const actionDock = document.createElement('div');
    actionDock.className = 'hud-controls';

    this.speedBtn = document.createElement('button');
    this.speedBtn.type = 'button';
    this.speedBtn.className = 'hud-btn hud-btn-compact';
    this.speedBtn.textContent = '1x';
    this.speedBtn.addEventListener('click', () => {
      const next = this.handlers.onToggleSpeed();
      this.speedBtn.textContent = `${next}x`;
      this.speedBtn.classList.toggle('is-active', next === 2);
    });

    const overviewBtn = document.createElement('button');
    overviewBtn.type = 'button';
    overviewBtn.className = 'hud-btn';
    overviewBtn.textContent = '全景';
    overviewBtn.addEventListener('click', () => this.handlers.onOverviewCamera());

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'hud-btn';
    resetBtn.textContent = '视角复位';
    resetBtn.addEventListener('click', () => this.handlers.onResetCamera());

    this.nextTurnBtn = document.createElement('button');
    this.nextTurnBtn.type = 'button';
    this.nextTurnBtn.className = 'hud-btn';
    this.nextTurnBtn.textContent = '下一位';
    this.nextTurnBtn.addEventListener('click', () => this.handlers.onNextTurn());

    this.hopBtn = document.createElement('button');
    this.hopBtn.type = 'button';
    this.hopBtn.className = 'hud-btn hud-btn-primary';
    this.hopBtn.textContent = '前进试跳';
    this.hopBtn.addEventListener('click', () => this.handlers.onHopActivePlayer());

    actionDock.append(this.speedBtn, overviewBtn, resetBtn, this.nextTurnBtn, this.hopBtn);
    this.root.appendChild(actionDock);

    // 5. Floating tile details card (opens on tile click)
    this.tileCardEl = document.createElement('div');
    this.tileCardEl.className = 'hud-card tile-inspector is-hidden';
    this.root.appendChild(this.tileCardEl);
  }

  public setBusy(busy: boolean): void {
    this.hopBtn.disabled = busy;
    this.nextTurnBtn.disabled = busy;
    this.hopBtn.textContent = busy ? '跳跃中…' : '前进试跳';
  }

  public updateRoster(players: PlayerHudSnapshot[]): void {
    this.rosterListEl.innerHTML = '';

    for (const item of players) {
      const tileName = BOARD_TILES[item.tileId]?.name ?? '起点';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `roster-item${item.isActive ? ' is-active' : ''}`;
      btn.innerHTML = `
        <span class="roster-swatch" style="background: ${item.preset.color}"></span>
        <span class="roster-info">
          <span class="roster-name">${item.preset.name}</span>
          <span class="roster-loc">${tileName}</span>
        </span>
        <span class="roster-turn-pill">${item.isActive ? '当前' : `#${item.tileId + 1}`}</span>
      `;
      btn.addEventListener('click', () => this.handlers.onSelectPlayer(item.preset.id));
      this.rosterListEl.appendChild(btn);
    }
  }

  public showToast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('is-hidden');

    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.add('is-hidden');
      this.toastTimer = null;
    }, 2600);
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
            <span class="tile-meta-value">¥${tile.price.toLocaleString('en-US')}</span>
          </div>
          <div class="tile-meta-item">
            <span class="tile-meta-label">建房升级</span>
            <span class="tile-meta-value">¥${(tile.buildCost ?? 0).toLocaleString('en-US')} / 级</span>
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
            <span class="tile-meta-value">¥${tile.price.toLocaleString('en-US')}</span>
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
