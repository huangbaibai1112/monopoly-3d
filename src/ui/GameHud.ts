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

const LEADER_CROWN_SVG = `<svg class="leader-crown-icon" viewBox="0 0 18 14" width="13" height="10" aria-label="总资产领先"><path d="M1.5 11.5L3 3.5L6.5 7L9 2L11.5 7L15 3.5L16.5 11.5H1.5Z" fill="#DFB562" stroke="#9E7432" stroke-width="1.2" stroke-linejoin="round"/></svg>`;

export class GameHud {
  private readonly root: HTMLElement;
  private readonly handlers: GameHudHandlers;
  private readonly gameplayLayerEl: HTMLDivElement;

  private readonly roundTagEl: HTMLSpanElement;
  private readonly diceBadgeEl: HTMLSpanElement;
  private readonly toastEl: HTMLDivElement;
  private readonly turnRibbonEl: HTMLDivElement;
  private readonly rosterListEl: HTMLDivElement;
  private readonly logToggleBtn: HTMLButtonElement;
  private readonly logListEl: HTMLDivElement;
  private readonly mobileLogBtn: HTMLButtonElement;
  private readonly mobileDrawerEl: HTMLDivElement;
  private readonly rollBtn: HTMLButtonElement;
  private readonly speedBtn: HTMLButtonElement;
  private readonly muteBtn: HTMLButtonElement;
  private readonly tileCardEl: HTMLDivElement;
  private readonly modalBackdropEl: HTMLDivElement;
  private readonly floatingLayerEl: HTMLDivElement;

  private toastTimer: number | null = null;
  private turnRibbonTimer: number | null = null;
  private latestSnapshot: GameSnapshot | null = null;
  private inspectedTile: TileData | null = null;
  private logsExpanded = false;
  private mobileDrawerOpen = false;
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

    // 1b. Mobile-only compact Battle Report & AI Roster toggle button (top-right on mobile)
    this.mobileLogBtn = document.createElement('button');
    this.mobileLogBtn.type = 'button';
    this.mobileLogBtn.className = 'hud-btn hud-mobile-log-btn';
    this.mobileLogBtn.textContent = '战报';
    this.mobileLogBtn.addEventListener('click', () => {
      soundEffects.playClick();
      this.toggleMobileDrawer(!this.mobileDrawerOpen);
    });
    this.gameplayLayerEl.appendChild(this.mobileLogBtn);

    // 2. Top-center lightweight Turn Ribbon & Toast
    this.turnRibbonEl = document.createElement('div');
    this.turnRibbonEl.className = 'hud-turn-ribbon is-hidden';
    this.gameplayLayerEl.appendChild(this.turnRibbonEl);

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'hud-toast is-hidden';
    this.gameplayLayerEl.appendChild(this.toastEl);

    // 2b. Floating 3D-projected cash delta & AI speech bubble layer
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

    // 4b. Dedicated Bottom-right Hero Roll CTA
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

    // 5b. Mobile Battle Report & AI Personalities Drawer
    this.mobileDrawerEl = document.createElement('div');
    this.mobileDrawerEl.className = 'hud-mobile-drawer-backdrop is-hidden';
    this.mobileDrawerEl.addEventListener('click', (ev) => {
      if (ev.target === this.mobileDrawerEl) {
        this.toggleMobileDrawer(false);
      }
    });
    this.gameplayLayerEl.appendChild(this.mobileDrawerEl);

    // 6. Modal Backdrop for Title Deed, 3D Flip Event Card, Confirm End, and Victory Rankings
    this.modalBackdropEl = document.createElement('div');
    this.modalBackdropEl.className = 'hud-modal-backdrop is-hidden';
    this.gameplayLayerEl.appendChild(this.modalBackdropEl);

    window.addEventListener('keydown', this.handleKeyDown);
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (this.gameplayLayerEl.classList.contains('is-hidden')) return;
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (this.mobileDrawerOpen && event.key === 'Escape') {
      this.toggleMobileDrawer(false);
      return;
    }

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

  private toggleMobileDrawer(open: boolean): void {
    this.mobileDrawerOpen = open;
    this.mobileLogBtn.classList.toggle('is-active', open);
    if (!open) {
      this.mobileDrawerEl.classList.add('is-hidden');
      this.mobileDrawerEl.innerHTML = '';
      return;
    }
    this.renderMobileDrawer();
    this.mobileDrawerEl.classList.remove('is-hidden');
  }

  private renderMobileDrawer(): void {
    const snap = this.latestSnapshot;
    if (!snap) return;

    const aiProfilesHtml = snap.players
      .map((p) => {
        const isAi = p.control === 'ai';
        const prof = isAi ? getAiPersonalityById(p.aiPersonalityId) : null;
        const propCount = Object.values(snap.properties).filter((pr) => pr.ownerId === p.id).length;
        return `
          <div class="drawer-player-row">
            <span class="roster-swatch" style="background: ${p.preset.color}"></span>
            <div class="drawer-player-info">
              <div class="drawer-player-top">
                <strong>${p.preset.name}</strong>
                <span class="roster-role-chip">${isAi && prof ? `AI·${prof.tag}` : '人类旅人'}</span>
                <span class="drawer-player-cash">¥${p.cash.toLocaleString('en-US')} · ${propCount} 产</span>
              </div>
              ${prof ? `<p class="drawer-player-desc">${prof.summary}</p>` : ''}
            </div>
          </div>
        `;
      })
      .join('');

    const logsHtml = snap.logs
      .slice(0, 16)
      .map(
        (entry) => `
          <div class="log-entry">
            <span class="log-dot" style="background: ${entry.accentColor ?? '#c5a167'}"></span>
            <span class="log-text"><span class="log-round">R${entry.round}</span> ${entry.text}</span>
          </div>
        `
      )
      .join('');

    this.mobileDrawerEl.innerHTML = `
      <div class="hud-card mobile-drawer-sheet">
        <div class="mobile-drawer-head">
          <h3>本局战报与 AI 流派</h3>
          <button type="button" class="tile-close-btn drawer-close-btn" aria-label="关闭战报">×</button>
        </div>
        <div class="mobile-drawer-section">
          <span class="drawer-section-label">旅人流派一览</span>
          <div class="drawer-player-list">${aiProfilesHtml}</div>
        </div>
        <div class="mobile-drawer-section">
          <span class="drawer-section-label">最近动态</span>
          <div class="drawer-log-list">${logsHtml || '<p class="drawer-empty">暂无记录</p>'}</div>
        </div>
      </div>
    `;

    this.mobileDrawerEl.querySelector('.drawer-close-btn')?.addEventListener('click', () => {
      soundEffects.playClick();
      this.toggleMobileDrawer(false);
    });
  }

  /**
   * Brief collector-style ribbon gliding in at top center when a player's turn starts.
   */
  public showTurnBanner(round: number, player: PlayerState, speedMultiplier = 1): void {
    if (this.gameplayLayerEl.classList.contains('is-hidden')) return;
    const roleTag =
      player.control === 'human'
        ? '你的回合'
        : `AI · ${getAiPersonalityById(player.aiPersonalityId).tag}`;

    this.turnRibbonEl.innerHTML = `
      <span class="turn-ribbon-dot" style="background: ${player.preset.color}"></span>
      <span class="turn-ribbon-round">第 ${round} 回合</span>
      <strong class="turn-ribbon-name">${player.preset.name}</strong>
      <span class="turn-ribbon-role">${roleTag}</span>
    `;
    this.turnRibbonEl.classList.remove('is-hidden');

    if (this.turnRibbonTimer !== null) {
      window.clearTimeout(this.turnRibbonTimer);
    }
    const showMs = Math.round(1150 / Math.max(1, speedMultiplier));
    this.turnRibbonTimer = window.setTimeout(() => {
      this.turnRibbonEl.classList.add('is-hidden');
      this.turnRibbonTimer = null;
    }, showMs);
  }

  /**
   * Comic-style cream speech bubble anchored above an AI figurine on the 3D board.
   */
  public showSpeechBubble(
    screenX: number,
    screenY: number,
    quip: string,
    speedMultiplier = 1
  ): void {
    if (this.gameplayLayerEl.classList.contains('is-hidden') || !quip) return;

    const clampedX = Math.max(118, Math.min(window.innerWidth - 118, screenX));
    const clampedY = Math.max(90, Math.min(window.innerHeight - 130, screenY - 26));

    const bubble = document.createElement('div');
    bubble.className = 'hud-speech-bubble';
    bubble.textContent = `「${quip}」`;
    bubble.style.left = `${clampedX}px`;
    bubble.style.top = `${clampedY}px`;
    this.floatingLayerEl.appendChild(bubble);

    const ttl = Math.round(2300 / Math.max(1, speedMultiplier * 0.85));
    window.setTimeout(() => {
      bubble.classList.add('is-fading');
      window.setTimeout(() => bubble.remove(), 260);
    }, ttl);
  }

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
      this.toggleMobileDrawer(false);
      this.inspectedTile = null;
      this.tileCardEl.classList.add('is-hidden');
      this.turnRibbonEl.classList.add('is-hidden');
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

    this.roundTagEl.textContent =
      snapshot.maxRounds > 0
        ? `第 ${snapshot.round} / ${snapshot.maxRounds} 回合`
        : `第 ${snapshot.round} 回合 · 淘汰制`;

    if (snapshot.lastDice !== null) {
      this.diceBadgeEl.textContent = `点数 ${snapshot.lastDice}`;
      this.diceBadgeEl.classList.remove('is-hidden');
    } else {
      this.diceBadgeEl.classList.add('is-hidden');
    }

    // Determine current net-worth leader (cash + property & build value) for golden crown badge
    let leaderId: number | null = null;
    let highestAssets = -1;
    let tieCount = 0;
    for (const p of snapshot.players) {
      if (p.bankrupt) continue;
      let propVal = 0;
      for (const prop of Object.values(snapshot.properties)) {
        if (prop.ownerId === p.id) {
          const t = BOARD_TILES[prop.tileId];
          propVal += (t?.price ?? 0) + prop.level * (t?.buildCost ?? 0);
        }
      }
      const total = p.cash + propVal;
      if (total > highestAssets) {
        highestAssets = total;
        leaderId = p.id;
        tieCount = 1;
      } else if (total === highestAssets) {
        tieCount += 1;
      }
    }
    if (tieCount > 1) {
      leaderId = null;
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
      const crownHtml = leaderId === player.id ? LEADER_CROWN_SVG : '';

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
            <span class="roster-name">${player.preset.name}${crownHtml}</span>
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

    if (this.mobileDrawerOpen) {
      this.renderMobileDrawer();
    }

    // Update Roll Dice main CTA button state
    const activePlayer = snapshot.players.find((p) => p.id === snapshot.activePlayerId);
    const isHumanWaiting =
      snapshot.phase === 'waiting_roll' && activePlayer?.control === 'human' && !activePlayer.bankrupt;

    this.rollBtn.disabled = !isHumanWaiting;
    this.rollBtn.classList.toggle('is-ready-pulse', isHumanWaiting);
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

    if (this.inspectedTile) {
      this.showTile(this.inspectedTile);
    }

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

    // Same-region city ownership overview strip for strategic awareness
    let regionStripHtml = '';
    if (tile.type === 'city' && tile.regionId) {
      const siblings = BOARD_TILES.filter((t) => t.regionId === tile.regionId);
      const chips = siblings
        .map((sib) => {
          const sibProp = this.latestSnapshot?.properties[sib.id];
          const sibOwner =
            sibProp && sibProp.ownerId !== null
              ? this.latestSnapshot?.players.find((p) => p.id === sibProp.ownerId)
              : undefined;
          const dotStyle = sibOwner
            ? `background: ${sibOwner.preset.color}; border-color: ${sibOwner.preset.color};`
            : `background: transparent; border-color: #bfa98b;`;
          const isCurrent = sib.id === tile.id ? ' is-self' : '';
          return `
            <span class="tile-region-chip${isCurrent}">
              <span class="tile-region-dot" style="${dotStyle}"></span>
              <span>${sib.name}</span>
            </span>
          `;
        })
        .join('');
      regionStripHtml = `
        <div class="tile-region-strip">
          <span class="tile-region-label">同区板块</span>
          <div class="tile-region-chips">${chips}</div>
        </div>
      `;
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
        ${regionStripHtml}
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

  /**
   * Physical collector Title Deed modal with gold inner border, full 4-tier toll ladder,
   * ROI payback hint, and before/after balance preview.
   */
  public showDecisionModal(decision: PendingDecision): Promise<boolean> {
    return new Promise((resolve) => {
      const player = this.latestSnapshot?.players.find((p) => p.id === decision.playerId);
      const isBuy = decision.kind === 'buy';
      const title = isBuy ? `购置地契 · ${decision.tile.name}` : `建筑升级 · ${decision.tile.name}`;
      const nextTierLabel =
        decision.nextLevel !== undefined ? LEVEL_LABELS[decision.nextLevel] : '';
      const actionLabel = isBuy
        ? `签约购入（¥${decision.cost.toLocaleString('en-US')}）`
        : `建起${nextTierLabel}（¥${decision.cost.toLocaleString('en-US')}）`;

      const currentCash = player?.cash ?? 0;
      const afterCash = Math.max(0, currentCash - decision.cost);
      const targetLv = isBuy ? 0 : (decision.nextLevel ?? 1);

      let deedLadderHtml = '';
      if (decision.tile.type === 'city' && decision.tile.tolls) {
        const targetToll = decision.tile.tolls[targetLv];
        const paybackTrips = targetToll > 0 ? Math.max(1, Math.ceil(decision.cost / targetToll)) : 1;
        const names = ['空地', '1级小屋', '2级洋房', '3级酒店'];
        const cells = decision.tile.tolls
          .map((t, idx) => {
            const cls = idx === targetLv ? ' is-target' : idx < targetLv ? ' is-passed' : '';
            return `
              <div class="deed-tier-cell${cls}">
                <span>${names[idx]}</span>
                <strong>¥${t.toLocaleString('en-US')}</strong>
              </div>
            `;
          })
          .join('');
        deedLadderHtml = `
          <div class="deed-ladder">${cells}</div>
          <div class="modal-highlight deed-roi-row">
            <span>本次生效过路费 <strong>¥${targetToll.toLocaleString('en-US')}</strong></span>
            <span class="deed-roi-chip">约 ${paybackTrips} 次过路费回本</span>
          </div>
        `;
      } else if (decision.tile.type === 'hub') {
        const ownedHubs = Object.values(this.latestSnapshot?.properties ?? {}).filter(
          (p) => p.ownerId === decision.playerId && BOARD_TILES[p.tileId]?.type === 'hub'
        ).length;
        const nextHubCount = Math.min(4, ownedHubs + 1);
        const hubTolls = [0, 300, 600, 1200, 2400];
        deedLadderHtml = `
          <div class="modal-highlight deed-roi-row">
            <span>购入后共持 ${nextHubCount} 座枢纽</span>
            <span class="deed-roi-chip">联营过路费 ¥${hubTolls[nextHubCount].toLocaleString('en-US')}</span>
          </div>
        `;
      }

      const sealText = decision.tile.regionName ? decision.tile.regionName.slice(0, 2) : '枢纽';

      this.modalBackdropEl.innerHTML = `
        <div class="hud-card modal-card modal-deed-card">
          <div class="modal-banner" style="background: ${decision.tile.accentColor}">
            <span>${isBuy ? '中国之旅地契' : '地标营建令'} · ${player?.preset.name ?? ''}</span>
            <span>余额 ¥${currentCash.toLocaleString('en-US')} → ¥${afterCash.toLocaleString('en-US')}</span>
          </div>
          <div class="modal-body deed-body">
            <div class="deed-title-row">
              <div>
                <h2 class="modal-title">${title}</h2>
                <p class="modal-desc">${decision.tile.description}</p>
              </div>
              <span class="deed-seal" style="border-color: ${decision.tile.accentColor}; color: ${decision.tile.accentColor}">${sealText}</span>
            </div>
            ${deedLadderHtml}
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

  /**
   * Collector Chinese travel postcard event modal with 3D Y-axis card flip from card-back,
   * postage stamp seal, and effect summary pill.
   */
  public showEventCardModal(
    card: EventCard,
    player: PlayerState,
    autoCloseMs: number | null
  ): Promise<void> {
    return new Promise((resolve) => {
      const isChance = card.deck === 'chance';
      const bannerColor = isChance ? '#D48A5E' : '#8A78B0';
      const deckName = isChance ? '机会奇遇明信片' : '旅途命运明信片';
      const backEmblem = isChance ? '机' : '命';

      this.modalBackdropEl.innerHTML = `
        <div class="event-flip-stage">
          <div class="event-flip-inner">
            <div class="event-card-face event-card-back" style="--deck-color: ${bannerColor}">
              <div class="card-back-frame">
                <span class="card-back-seal">${backEmblem}</span>
                <span class="card-back-caption">中国之旅 · ${isChance ? '奇遇' : '命运'}</span>
              </div>
            </div>
            <div class="hud-card modal-card modal-event-card event-card-face event-card-front">
              <div class="modal-banner" style="background: ${bannerColor}">
                <span>${deckName}</span>
                <span>${player.preset.name}</span>
              </div>
              <div class="modal-body postcard-body">
                <div class="postcard-head">
                  <div>
                    <span class="postcard-effect-pill" style="border-color: ${bannerColor}; color: ${bannerColor}">${card.badgeText}</span>
                    <h2 class="modal-title">${card.title}</h2>
                  </div>
                  <div class="postcard-stamp" style="border-color: ${bannerColor}; color: ${bannerColor}">
                    <span>${card.stamp}</span>
                  </div>
                </div>
                <p class="modal-desc">${card.description}</p>
                <div class="modal-actions">
                  <button type="button" class="hud-btn hud-btn-primary" id="modal-event-ok">
                    ${autoCloseMs !== null ? 'AI 即将执行…' : '收下并继续'}
                  </button>
                </div>
              </div>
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
              <span class="ranking-name-top">
                ${entry.player.preset.name}
                ${entry.awardTag ? `<span class="ranking-award-tag">${entry.awardTag}</span>` : ''}
              </span>
              <small>${entry.player.bankrupt ? '已破产' : `${entry.propertyCount} 处地产 · 现金 ¥${entry.player.cash.toLocaleString('en-US')}`}</small>
            </span>
            <strong class="ranking-total">¥${entry.totalAssets.toLocaleString('en-US')}</strong>
          </div>
        `
      )
      .join('');

    // Restrained warm cream, champagne-gold, coral, and celadon paper confetti strips
    const confettiColors = ['#DFB562', '#D87A74', '#67A688', '#76B2D1', '#F2D99B', '#E1876A'];
    const confettiHtml = Array.from({ length: 24 }, (_, idx) => {
      const left = ((idx * 4.3 + (idx % 3) * 1.9) % 96) + 2;
      const delay = ((idx % 8) * 0.28).toFixed(2);
      const dur = (2.8 + (idx % 5) * 0.45).toFixed(2);
      const color = confettiColors[idx % confettiColors.length];
      return `<span class="confetti-piece" style="left:${left}%;background:${color};animation-delay:${delay}s;animation-duration:${dur}s"></span>`;
    }).join('');

    this.modalBackdropEl.innerHTML = `
      <div class="modal-confetti-layer">${confettiHtml}</div>
      <div class="hud-card modal-card modal-rankings">
        <div class="modal-banner" style="background: #7c5c40">
          <span>中国之旅 · 终局荣誉榜</span>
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
