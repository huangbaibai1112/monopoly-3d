import { getAiPersonalityById } from '../game/aiProfiles';
import { BOARD_TILES } from '../game/boardData';
import { soundEffects } from '../game/soundEffects';
import type {
  EventCard,
  GameSnapshot,
  PendingDecision,
  PlayerRankingEntry,
  PlayerState,
  TileData,
  TileType
} from '../game/types';

export interface GameHudHandlers {
  onRollDice: () => void;
  onResetCamera: () => void;
  onOverviewCamera: () => void;
  onToggleSpeed: () => 1 | 2;
  onEndGameConfirmed: () => void;
  onPlayAgain: () => void;
  onFocusPlayer: (playerId: number) => void;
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

const LEVEL_LABELS = ['空地（已插旗）', '1 级小屋', '2 级洋房', '3 级地标酒店'];

export class GameHud {
  private readonly root: HTMLElement;
  private readonly handlers: GameHudHandlers;
  private readonly gameplayLayerEl: HTMLDivElement;

  private readonly roundTagEl: HTMLSpanElement;
  private readonly diceBadgeEl: HTMLSpanElement;
  private readonly toastEl: HTMLDivElement;
  private readonly rosterListEl: HTMLDivElement;
  private readonly logToggleBtn: HTMLButtonElement;
  private readonly logListEl: HTMLDivElement;
  private readonly rollBtn: HTMLButtonElement;
  private readonly speedBtn: HTMLButtonElement;
  private readonly muteBtn: HTMLButtonElement;
  private readonly tileCardEl: HTMLDivElement;
  private readonly modalBackdropEl: HTMLDivElement;
  private readonly floatingLayerEl: HTMLDivElement;

  private toastTimer: number | null = null;
  private latestSnapshot: GameSnapshot | null = null;
  private inspectedTile: TileData | null = null;
  private logsExpanded = false;
  private activeModalCancel: (() => void) | null = null;
  private activeModalConfirm: (() => void) | null = null;

  constructor(root: HTMLElement, handlers: GameHudHandlers) {
    this.root = root;
    this.handlers = handlers;
    this.root.innerHTML = '';

    this.gameplayLayerEl = document.createElement('div');
    this.gameplayLayerEl.className = 'hud-gameplay-layer is-hidden';
    this.root.appendChild(this.gameplayLayerEl);

    // 1. Top-left Brand & Round Badge
    const headerCard = document.createElement('div');
    headerCard.className = 'hud-card hud-brand';
    headerCard.innerHTML = `
      <div class="hud-brand-row">
        <span class="hud-brand-dot"></span>
        <h1 class="hud-title">中国之旅</h1>
        <span class="hud-stage-tag" id="hud-round-tag">第 1 / 20 回合</span>
        <span class="hud-dice-tag is-hidden" id="hud-dice-tag"></span>
      </div>
      <p class="hud-subtitle">点击任意格子查看归属与过路费 · 空格键掷骰 · 拖拽浏览沙盘</p>
    `;
    this.roundTagEl = headerCard.querySelector('#hud-round-tag') as HTMLSpanElement;
    this.diceBadgeEl = headerCard.querySelector('#hud-dice-tag') as HTMLSpanElement;
    this.gameplayLayerEl.appendChild(headerCard);

    // 2. Top-center lightweight Toast
    this.toastEl = document.createElement('div');
    this.toastEl.className = 'hud-toast is-hidden';
    this.gameplayLayerEl.appendChild(this.toastEl);

    // 2b. Floating 3D-projected cash delta layer
    this.floatingLayerEl = document.createElement('div');
    this.floatingLayerEl.className = 'hud-floating-layer';
    this.gameplayLayerEl.appendChild(this.floatingLayerEl);

    // 3. Right-side Sidebar (4-player assets + collapsible recent logs)
    const rightSidebar = document.createElement('aside');
    rightSidebar.className = 'hud-sidebar';

    const rosterCard = document.createElement('div');
    rosterCard.className = 'hud-card player-roster';
    rosterCard.innerHTML = `
      <div class="roster-header">
        <span class="roster-title">旅人资产</span>
        <span class="roster-hint">点击切视角</span>
      </div>
    `;
    this.rosterListEl = document.createElement('div');
    this.rosterListEl.className = 'roster-list';
    rosterCard.appendChild(this.rosterListEl);

    const logCard = document.createElement('div');
    logCard.className = 'hud-card log-panel';
    this.logToggleBtn = document.createElement('button');
    this.logToggleBtn.type = 'button';
    this.logToggleBtn.className = 'log-toggle-btn';
    this.logToggleBtn.innerHTML = `<span>最近记录</span><span class="log-caret">展开 ▾</span>`;
    this.logToggleBtn.addEventListener('click', () => {
      soundEffects.playClick();
      this.logsExpanded = !this.logsExpanded;
      this.logListEl.classList.toggle('is-collapsed', !this.logsExpanded);
      const caret = this.logToggleBtn.querySelector('.log-caret');
      if (caret) caret.textContent = this.logsExpanded ? '收起 ▴' : '展开 ▾';
    });

    this.logListEl = document.createElement('div');
    this.logListEl.className = 'log-list is-collapsed';
    logCard.append(this.logToggleBtn, this.logListEl);

    rightSidebar.append(rosterCard, logCard);
    this.gameplayLayerEl.appendChild(rightSidebar);

    // 4a. Compact Utility Toolbar (top-left under brand card on desktop, bottom-left on mobile)
    const utilityBar = document.createElement('div');
    utilityBar.className = 'hud-utility-bar';

    this.muteBtn = document.createElement('button');
    this.muteBtn.type = 'button';
    this.muteBtn.className = `hud-btn hud-btn-util${soundEffects.isMuted() ? ' is-active' : ''}`;
    this.muteBtn.textContent = soundEffects.isMuted() ? '静音' : '音效';
    this.muteBtn.title = '切换音效静音开关';
    this.muteBtn.addEventListener('click', () => {
      const muted = soundEffects.toggleMuted();
      this.muteBtn.textContent = muted ? '静音' : '音效';
      this.muteBtn.classList.toggle('is-active', muted);
      this.showToast(muted ? '已静音' : '已开启轻音效');
    });

    this.speedBtn = document.createElement('button');
    this.speedBtn.type = 'button';
    this.speedBtn.className = 'hud-btn hud-btn-util';
    this.speedBtn.textContent = '1x';
    this.speedBtn.addEventListener('click', () => {
      soundEffects.playClick();
      const next = this.handlers.onToggleSpeed();
      this.speedBtn.textContent = `${next}x`;
      this.speedBtn.classList.toggle('is-active', next === 2);
    });

    const overviewBtn = document.createElement('button');
    overviewBtn.type = 'button';
    overviewBtn.className = 'hud-btn hud-btn-util';
    overviewBtn.textContent = '全景';
    overviewBtn.addEventListener('click', () => {
      soundEffects.playClick();
      this.handlers.onOverviewCamera();
    });

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'hud-btn hud-btn-util';
    resetBtn.textContent = '复位';
    resetBtn.title = '回到当前玩家回合视角';
    resetBtn.addEventListener('click', () => {
      soundEffects.playClick();
      this.handlers.onResetCamera();
    });

    const endBtn = document.createElement('button');
    endBtn.type = 'button';
    endBtn.className = 'hud-btn hud-btn-util';
    endBtn.textContent = '结束';
    endBtn.title = '主动结束本局并清空本地存档';
    endBtn.addEventListener('click', () => {
      soundEffects.playClick();
      this.showEndGameConfirmModal();
    });

    utilityBar.append(this.muteBtn, this.speedBtn, overviewBtn, resetBtn, endBtn);
    this.gameplayLayerEl.appendChild(utilityBar);

    // 4b. Dedicated Bottom-right Hero Roll CTA (keeps Start/Harbin corner unobstructed)
    const actionDock = document.createElement('div');
    actionDock.className = 'hud-controls';

    this.rollBtn = document.createElement('button');
    this.rollBtn.type = 'button';
    this.rollBtn.className = 'hud-btn hud-btn-primary hud-roll-cta';
    this.rollBtn.textContent = '掷骰子';
    this.rollBtn.addEventListener('click', () => this.handlers.onRollDice());

    actionDock.append(this.rollBtn);
    this.gameplayLayerEl.appendChild(actionDock);

    // 5. Floating Tile Details Card
    this.tileCardEl = document.createElement('div');
    this.tileCardEl.className = 'hud-card tile-inspector is-hidden';
    this.gameplayLayerEl.appendChild(this.tileCardEl);

    // 6. Modal Backdrop for Buy/Upgrade, Event Card, Confirm End, and Rankings
    this.modalBackdropEl = document.createElement('div');
    this.modalBackdropEl.className = 'hud-modal-backdrop is-hidden';
    this.gameplayLayerEl.appendChild(this.modalBackdropEl);

    window.addEventListener('keydown', this.handleKeyDown);
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (this.gameplayLayerEl.classList.contains('is-hidden')) return;
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const modalOpen = !this.modalBackdropEl.classList.contains('is-hidden');
    if (modalOpen) {
      if (event.key === 'Enter' && this.activeModalConfirm) {
        event.preventDefault();
        this.activeModalConfirm();
      } else if (event.key === 'Escape' && this.activeModalCancel) {
        event.preventDefault();
        this.activeModalCancel();
      }
      return;
    }

    if ((event.code === 'Space' || event.key === 'Enter') && !this.rollBtn.disabled) {
      event.preventDefault();
      this.handlers.onRollDice();
    } else if (event.key === 'Escape' && this.inspectedTile) {
      this.inspectedTile = null;
      this.tileCardEl.classList.add('is-hidden');
      this.handlers.onCloseTileCard();
    }
  };

  public showFloatingDelta(
    screenX: number,
    screenY: number,
    text: string,
    tone: 'gain' | 'loss' | 'neutral'
  ): void {
    if (this.gameplayLayerEl.classList.contains('is-hidden')) return;

    const clampedX = Math.max(76, Math.min(window.innerWidth - 76, screenX));
    const clampedY = Math.max(72, Math.min(window.innerHeight - 96, screenY));

    const pill = document.createElement('div');
    pill.className = `hud-floating-delta is-${tone}`;
    pill.textContent = text;
    pill.style.left = `${clampedX}px`;
    pill.style.top = `${clampedY}px`;
    this.floatingLayerEl.appendChild(pill);

    window.setTimeout(() => {
      pill.remove();
    }, 1500);
  }

  public setGameplayVisible(visible: boolean): void {
    this.gameplayLayerEl.classList.toggle('is-hidden', !visible);
    if (!visible) {
      if (this.activeModalCancel) {
        const cancel = this.activeModalCancel;
        this.activeModalCancel = null;
        this.activeModalConfirm = null;
        cancel();
      }
      this.inspectedTile = null;
      this.tileCardEl.classList.add('is-hidden');
      this.modalBackdropEl.classList.add('is-hidden');
      this.modalBackdropEl.innerHTML = '';
      this.floatingLayerEl.innerHTML = '';
    }
  }

  private showEndGameConfirmModal(): void {
    this.modalBackdropEl.innerHTML = `
      <div class="hud-card modal-card">
        <div class="modal-banner" style="background: #9a5d47">
          <span>主动结束对局</span>
          <span>存档将清空</span>
        </div>
        <div class="modal-body">
          <h2 class="modal-title">确认结束当前《中国之旅》？</h2>
          <p class="modal-desc">结束后将立即清空浏览器中的本地自动存档记录，并返回游戏封面重新配置开局。</p>
          <div class="modal-actions">
            <button type="button" class="hud-btn" id="modal-end-cancel">继续游玩</button>
            <button type="button" class="hud-btn hud-btn-primary" id="modal-end-confirm">确认结束并清空</button>
          </div>
        </div>
      </div>
    `;

    const close = () => {
      this.activeModalCancel = null;
      this.activeModalConfirm = null;
      this.modalBackdropEl.classList.add('is-hidden');
      this.modalBackdropEl.innerHTML = '';
    };

    const confirm = () => {
      soundEffects.playClick();
      close();
      this.handlers.onEndGameConfirmed();
    };

    const cancel = () => {
      soundEffects.playClick();
      close();
    };

    this.activeModalCancel = cancel;
    this.activeModalConfirm = confirm;

    this.modalBackdropEl.querySelector('#modal-end-cancel')?.addEventListener('click', cancel);
    this.modalBackdropEl.querySelector('#modal-end-confirm')?.addEventListener('click', confirm);
    this.modalBackdropEl.classList.remove('is-hidden');
  }

  public updateState(snapshot: GameSnapshot): void {
    this.latestSnapshot = snapshot;

    // Update round pill (supports fixed rounds or unlimited elimination mode)
    this.roundTagEl.textContent =
      snapshot.maxRounds > 0
        ? `第 ${snapshot.round} / ${snapshot.maxRounds} 回合`
        : `第 ${snapshot.round} 回合 · 淘汰制`;

    // Update last dice badge (single die 1..6)
    if (snapshot.lastDice !== null) {
      this.diceBadgeEl.textContent = `点数 ${snapshot.lastDice}`;
      this.diceBadgeEl.classList.remove('is-hidden');
    } else {
      this.diceBadgeEl.classList.add('is-hidden');
    }

    // Update 4-player asset cards
    this.rosterListEl.innerHTML = '';
    for (const player of snapshot.players) {
      const isActive = player.id === snapshot.activePlayerId && snapshot.phase !== 'game_over';
      const propCount = Object.values(snapshot.properties).filter((p) => p.ownerId === player.id).length;
      const tileName = BOARD_TILES[player.tileId]?.name ?? '起点';

      let badgeText = `${propCount} 产`;
      let badgeClass = 'roster-turn-pill';
      if (player.bankrupt) {
        badgeText = '破产';
        badgeClass += ' is-bankrupt';
      } else if (player.restTurns > 0) {
        badgeText = `休整 ${player.restTurns}`;
        badgeClass += ' is-rest';
      } else if (isActive) {
        badgeText = '回合';
      }

      const aiProfile = getAiPersonalityById(player.aiPersonalityId);
      const roleLabel = player.control === 'human' ? '人类' : `AI·${aiProfile.tag}`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `roster-item${isActive ? ' is-active' : ''}${player.bankrupt ? ' is-bankrupt' : ''}`;
      if (player.control === 'ai') {
        btn.title = `${aiProfile.tag}：${aiProfile.summary}`;
      }
      btn.innerHTML = `
        <span class="roster-swatch" style="background: ${player.preset.color}"></span>
        <span class="roster-info">
          <span class="roster-name-row">
            <span class="roster-name">${player.preset.name}</span>
            <span class="roster-role-chip">${roleLabel}</span>
          </span>
          <span class="roster-meta-row">
            <strong class="roster-cash">¥${player.cash.toLocaleString('en-US')}</strong>
            <span class="roster-loc">${propCount} 产 · ${tileName}</span>
          </span>
        </span>
        <span class="${badgeClass}">${badgeText}</span>
      `;
      btn.addEventListener('click', () => this.handlers.onFocusPlayer(player.id));
      this.rosterListEl.appendChild(btn);
    }

    // Update collapsible recent logs
    this.logListEl.innerHTML = snapshot.logs
      .slice(0, 14)
      .map(
        (entry) => `
          <div class="log-entry">
            <span class="log-dot" style="background: ${entry.accentColor ?? '#c5a167'}"></span>
            <span class="log-text"><span class="log-round">R${entry.round}</span> ${entry.text}</span>
          </div>
        `
      )
      .join('');

    // Update Roll Dice main CTA button state
    const activePlayer = snapshot.players.find((p) => p.id === snapshot.activePlayerId);
    const isHumanWaiting =
      snapshot.phase === 'waiting_roll' && activePlayer?.control === 'human' && !activePlayer.bankrupt;

    this.rollBtn.disabled = !isHumanWaiting;
    if (snapshot.phase === 'game_over') {
      this.rollBtn.textContent = '已结算';
    } else if (isHumanWaiting) {
      this.rollBtn.textContent = '掷骰子';
    } else if (activePlayer?.control === 'ai') {
      this.rollBtn.textContent = 'AI 行动中…';
    } else if (snapshot.phase === 'rolling') {
      this.rollBtn.textContent = '掷骰中…';
    } else if (snapshot.phase === 'moving') {
      this.rollBtn.textContent = '移动中…';
    } else {
      this.rollBtn.textContent = '结算中…';
    }

    // Refresh open tile inspector if visible
    if (this.inspectedTile) {
      this.showTile(this.inspectedTile);
    }

    // Show Game Over ranking modal automatically when game ends
    if (snapshot.phase === 'game_over' && snapshot.rankings) {
      this.showRankingsModal(snapshot.rankings);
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
    }, 2800);
  }

  public showTile(tile: TileData | null): void {
    this.inspectedTile = tile;
    if (!tile) {
      this.tileCardEl.classList.add('is-hidden');
      return;
    }

    const typeLabel = TILE_TYPE_LABELS[tile.type];
    const regionPart = tile.regionName ? ` · ${tile.regionName}` : '';
    const prop = this.latestSnapshot?.properties[tile.id];
    const owner =
      prop && prop.ownerId !== null
        ? this.latestSnapshot?.players.find((p) => p.id === prop.ownerId)
        : undefined;

    let ownerBadgeHtml = '';
    if (tile.type === 'city' || tile.type === 'hub') {
      if (owner && prop) {
        const restNote = owner.restTurns > 0 ? '（休整免租）' : '';
        const lvText = tile.type === 'city' ? ` · ${LEVEL_LABELS[prop.level]}` : '';
        ownerBadgeHtml = `
          <div class="tile-owner-bar" style="border-color: ${owner.preset.color}">
            <span class="roster-swatch" style="background: ${owner.preset.color}"></span>
            <span>归属：${owner.preset.name}${lvText}${restNote}</span>
          </div>
        `;
      } else {
        ownerBadgeHtml = `
          <div class="tile-owner-bar">
            <span>归属状态：无主待购</span>
          </div>
        `;
      }
    }

    let detailsHtml = '';
    if (tile.type === 'city' && tile.price !== undefined && tile.tolls) {
      const currentLv = owner && prop ? prop.level : -1;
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
          ${tile.tolls
            .map((t, idx) => {
              const names = ['空地过路费', '1 级小屋', '2 级洋房', '3 级地标酒店'];
              const activeCls = idx === currentLv ? ' is-current-level' : '';
              return `<div class="tile-toll-row${activeCls}"><span>${names[idx]}</span><strong>¥${t.toLocaleString('en-US')}</strong></div>`;
            })
            .join('')}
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
            <span class="tile-meta-label">联营过路费</span>
            <span class="tile-meta-value">最高 ¥2,400</span>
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
        ${ownerBadgeHtml}
        <p class="tile-inspector-desc">${tile.description}</p>
        ${detailsHtml}
      </div>
    `;

    const closeBtn = this.tileCardEl.querySelector('.tile-close-btn');
    closeBtn?.addEventListener('click', () => {
      this.inspectedTile = null;
      this.tileCardEl.classList.add('is-hidden');
      this.handlers.onCloseTileCard();
    });

    this.tileCardEl.classList.remove('is-hidden');
  }

  public showDecisionModal(decision: PendingDecision): Promise<boolean> {
    return new Promise((resolve) => {
      const player = this.latestSnapshot?.players.find((p) => p.id === decision.playerId);
      const isBuy = decision.kind === 'buy';
      const title = isBuy ? `购买 ${decision.tile.name}` : `升级 ${decision.tile.name}`;
      const nextTierLabel =
        decision.nextLevel !== undefined ? LEVEL_LABELS[decision.nextLevel] : '';
      const actionLabel = isBuy
        ? `购入（¥${decision.cost.toLocaleString('en-US')}）`
        : `建起${nextTierLabel}（¥${decision.cost.toLocaleString('en-US')}）`;

      const currentCash = player?.cash ?? 0;
      const afterCash = Math.max(0, currentCash - decision.cost);

      let tollPreview = '';
      if (decision.tile.type === 'city' && decision.tile.tolls) {
        const targetLv = isBuy ? 0 : (decision.nextLevel ?? 1);
        tollPreview = `建成后每次收取过路费 ¥${decision.tile.tolls[targetLv].toLocaleString('en-US')}`;
      } else if (decision.tile.type === 'hub') {
        tollPreview = '集齐 1~4 座交通枢纽，过路费依次为 ¥300 / ¥600 / ¥1,200 / ¥2,400';
      }

      this.modalBackdropEl.innerHTML = `
        <div class="hud-card modal-card">
          <div class="modal-banner" style="background: ${decision.tile.accentColor}">
            <span>${isBuy ? '地产购置' : '建筑升级'} · ${player?.preset.name ?? ''}</span>
            <span>余额 ¥${currentCash.toLocaleString('en-US')} → ¥${afterCash.toLocaleString('en-US')}</span>
          </div>
          <div class="modal-body">
            <h2 class="modal-title">${title}</h2>
            <p class="modal-desc">${decision.tile.description}</p>
            <div class="modal-highlight">${tollPreview}</div>
            <div class="modal-actions">
              <button type="button" class="hud-btn" id="modal-cancel">暂不操作</button>
              <button type="button" class="hud-btn hud-btn-primary" id="modal-confirm">${actionLabel}</button>
            </div>
          </div>
        </div>
      `;

      let settled = false;
      const finish = (accepted: boolean) => {
        if (settled) return;
        settled = true;
        this.activeModalCancel = null;
        this.activeModalConfirm = null;
        this.modalBackdropEl.classList.add('is-hidden');
        this.modalBackdropEl.innerHTML = '';
        resolve(accepted);
      };

      this.activeModalCancel = () => finish(false);
      this.activeModalConfirm = () => finish(true);

      this.modalBackdropEl.querySelector('#modal-cancel')?.addEventListener('click', () => finish(false));
      this.modalBackdropEl.querySelector('#modal-confirm')?.addEventListener('click', () => finish(true));
      this.modalBackdropEl.classList.remove('is-hidden');
    });
  }

  public showEventCardModal(
    card: EventCard,
    player: PlayerState,
    autoCloseMs: number | null
  ): Promise<void> {
    return new Promise((resolve) => {
      const isChance = card.deck === 'chance';
      const bannerColor = isChance ? '#D48A5E' : '#9681BA';
      const deckName = isChance ? '机会奇遇卡' : '旅途命运卡';

      this.modalBackdropEl.innerHTML = `
        <div class="hud-card modal-card modal-event-card">
          <div class="modal-banner" style="background: ${bannerColor}">
            <span>${deckName}</span>
            <span>${player.preset.name}</span>
          </div>
          <div class="modal-body">
            <h2 class="modal-title">${card.title}</h2>
            <p class="modal-desc">${card.description}</p>
            <div class="modal-actions">
              <button type="button" class="hud-btn hud-btn-primary" id="modal-event-ok">
                ${autoCloseMs !== null ? 'AI 即将执行…' : '收下并继续'}
              </button>
            </div>
          </div>
        </div>
      `;

      let done = false;
      let timer: number | null = null;
      const finish = () => {
        if (done) return;
        done = true;
        if (timer !== null) window.clearTimeout(timer);
        this.activeModalCancel = null;
        this.activeModalConfirm = null;
        this.modalBackdropEl.classList.add('is-hidden');
        this.modalBackdropEl.innerHTML = '';
        resolve();
      };

      this.activeModalCancel = finish;
      this.activeModalConfirm = finish;

      this.modalBackdropEl.querySelector('#modal-event-ok')?.addEventListener('click', finish);
      this.modalBackdropEl.classList.remove('is-hidden');

      if (autoCloseMs !== null) {
        timer = window.setTimeout(finish, autoCloseMs);
      }
    });
  }

  private showRankingsModal(rankings: PlayerRankingEntry[]): void {
    const champ = rankings[0];
    const rowsHtml = rankings
      .map(
        (entry) => `
          <div class="ranking-row${entry.rank === 1 ? ' is-champion' : ''}">
            <span class="ranking-num">#${entry.rank}</span>
            <span class="roster-swatch" style="background: ${entry.player.preset.color}"></span>
            <span class="ranking-name">
              ${entry.player.preset.name}
              <small>${entry.player.bankrupt ? '已破产' : `${entry.propertyCount} 处地产 · 现金 ¥${entry.player.cash.toLocaleString('en-US')}`}</small>
            </span>
            <strong class="ranking-total">¥${entry.totalAssets.toLocaleString('en-US')}</strong>
          </div>
        `
      )
      .join('');

    this.modalBackdropEl.innerHTML = `
      <div class="hud-card modal-card modal-rankings">
        <div class="modal-banner" style="background: #7c5c40">
          <span>中国之旅 · 终局榜单</span>
          <span>冠军：${champ.player.preset.name}</span>
        </div>
        <div class="modal-body">
          <h2 class="modal-title">恭喜 ${champ.player.preset.name} 荣膺大富翁！</h2>
          <div class="ranking-list">${rowsHtml}</div>
          <div class="modal-actions">
            <button type="button" class="hud-btn hud-btn-primary" id="modal-play-again">再来一局</button>
          </div>
        </div>
      </div>
    `;

    this.modalBackdropEl.querySelector('#modal-play-again')?.addEventListener('click', () => {
      soundEffects.playClick();
      this.modalBackdropEl.classList.add('is-hidden');
      this.modalBackdropEl.innerHTML = '';
      this.handlers.onPlayAgain();
    });
    this.modalBackdropEl.classList.remove('is-hidden');
  }
}
