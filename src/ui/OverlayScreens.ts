import { AI_PERSONALITIES } from '../game/aiProfiles';
import { soundEffects } from '../game/soundEffects';
import type { SavedGameRecord } from '../game/storage';
import {
  CHARACTER_PRESETS,
  type GameConfig,
  type PlayerControlType
} from '../game/types';

export interface OverlayScreenHandlers {
  onStartNewGame: (config: GameConfig) => void;
  onContinueSavedGame: (saved: SavedGameRecord) => void;
}

interface DraftSlot {
  presetId: number;
  control: PlayerControlType;
}

export class OverlayScreens {
  private readonly container: HTMLDivElement;
  private readonly handlers: OverlayScreenHandlers;

  private playerCount = 4;
  private maxRounds = 20;
  private slots: DraftSlot[] = [
    { presetId: 0, control: 'human' },
    { presetId: 1, control: 'ai' },
    { presetId: 2, control: 'ai' },
    { presetId: 3, control: 'ai' }
  ];
  private savedRecord: SavedGameRecord | null = null;

  constructor(parent: HTMLElement, handlers: OverlayScreenHandlers) {
    this.handlers = handlers;
    this.container = document.createElement('div');
    this.container.className = 'overlay-screen-root is-hidden';
    parent.appendChild(this.container);
  }

  public showTitle(saved: SavedGameRecord | null): void {
    this.savedRecord = saved;
    this.container.classList.remove('is-hidden');

    const continueHtml = saved
      ? `
        <button type="button" class="hud-btn overlay-continue-btn" id="btn-continue-game">
          <span>继续上次对局</span>
          <small>第 ${saved.round}${saved.maxRounds > 0 ? ` / ${saved.maxRounds}` : ''} 回合 · ${saved.players.length} 位旅人</small>
        </button>
      `
      : '';

    this.container.innerHTML = `
      <div class="hud-card title-card">
        <div class="title-ornament-row">
          <span class="title-line"></span>
          <span class="title-seal">游</span>
          <span class="title-line"></span>
        </div>
        <h1 class="cover-title">中 国 之 旅</h1>
        <p class="cover-subtitle">3D 文创沙盘大富翁 · 本地热座与人机对战</p>

        <div class="cover-features">
          <div class="cover-feature">
            <strong>32 格名城沙盘</strong>
            <span>纵览雪山天坛与山河脉络</span>
          </div>
          <div class="cover-feature">
            <strong>1–4 人自由组局</strong>
            <span>支持热座与四套性格 AI</span>
          </div>
          <div class="cover-feature">
            <strong>3D 骰子与地标</strong>
            <span>直升三级酒店与国风奇遇</span>
          </div>
        </div>

        <div class="cover-actions">
          <button type="button" class="hud-btn hud-btn-primary cover-start-btn" id="btn-open-setup">
            开始游戏
          </button>
          ${continueHtml}
        </div>
      </div>
    `;

    this.container.querySelector('#btn-open-setup')?.addEventListener('click', () => {
      soundEffects.playClick();
      this.showSetup();
    });

    this.container.querySelector('#btn-continue-game')?.addEventListener('click', () => {
      soundEffects.playClick();
      if (this.savedRecord) {
        this.hide();
        this.handlers.onContinueSavedGame(this.savedRecord);
      }
    });
  }

  public showSetup(): void {
    this.container.classList.remove('is-hidden');
    this.renderSetupCard();
  }

  public hide(): void {
    this.container.classList.add('is-hidden');
    this.container.innerHTML = '';
  }

  private renderSetupCard(): void {
    const countButtons = [1, 2, 3, 4]
      .map(
        (n) =>
          `<button type="button" class="seg-btn${this.playerCount === n ? ' is-selected' : ''}" data-count="${n}">${n} 人</button>`
      )
      .join('');

    const roundOptions: Array<{ value: number; label: string }> = [
      { value: 10, label: '10 回合' },
      { value: 20, label: '20 回合' },
      { value: 30, label: '30 回合' },
      { value: 0, label: '淘汰制' }
    ];
    const roundButtons = roundOptions
      .map(
        (opt) =>
          `<button type="button" class="seg-btn${this.maxRounds === opt.value ? ' is-selected' : ''}" data-rounds="${opt.value}">${opt.label}</button>`
      )
      .join('');

    const rowsHtml = this.slots
      .slice(0, this.playerCount)
      .map((slot, idx) => {
        const preset = CHARACTER_PRESETS.find((c) => c.id === slot.presetId) ?? CHARACTER_PRESETS[idx];
        const aiTag = AI_PERSONALITIES[preset.kind].tag;
        const animalOptions = CHARACTER_PRESETS.map(
          (c) =>
            `<option value="${c.id}"${c.id === slot.presetId ? ' selected' : ''}>${c.name}</option>`
        ).join('');

        return `
          <div class="setup-slot-row">
            <span class="setup-slot-index">P${idx + 1}</span>
            <span class="roster-swatch" style="background: ${preset.color}"></span>
            <select class="setup-animal-select" data-slot="${idx}" aria-label="选择玩家 ${idx + 1} 棋子">
              ${animalOptions}
            </select>
            <div class="setup-role-toggle">
              <button type="button" class="role-pill${slot.control === 'human' ? ' is-selected' : ''}" data-slot="${idx}" data-role="human">人类</button>
              <button type="button" class="role-pill${slot.control === 'ai' ? ' is-selected' : ''}" data-slot="${idx}" data-role="ai">AI·${aiTag}</button>
            </div>
          </div>
        `;
      })
      .join('');

    this.container.innerHTML = `
      <div class="hud-card setup-card">
        <div class="setup-header">
          <div>
            <h2 class="setup-title">开局配置</h2>
            <p class="setup-desc">初始旅费 ¥15,000 · 所有存活旅人各行动一次计 1 完整回合</p>
          </div>
        </div>

        <div class="setup-section">
          <span class="setup-label">旅人数量</span>
          <div class="seg-group">${countButtons}</div>
        </div>

        <div class="setup-section">
          <span class="setup-label">角色与操控</span>
          <div class="setup-slots">${rowsHtml}</div>
        </div>

        <div class="setup-section">
          <span class="setup-label">对局时长</span>
          <div class="seg-group">${roundButtons}</div>
        </div>

        <div class="setup-footer">
          <button type="button" class="hud-btn" id="btn-setup-back">返回封面</button>
          <button type="button" class="hud-btn hud-btn-primary setup-go-btn" id="btn-setup-start">启程开玩</button>
        </div>
      </div>
    `;

    // Bind player count buttons
    this.container.querySelectorAll<HTMLButtonElement>('[data-count]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundEffects.playClick();
        this.playerCount = Number(btn.dataset.count);
        this.renderSetupCard();
      });
    });

    // Bind round limit buttons
    this.container.querySelectorAll<HTMLButtonElement>('[data-rounds]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundEffects.playClick();
        this.maxRounds = Number(btn.dataset.rounds);
        this.renderSetupCard();
      });
    });

    // Bind animal selects (auto-swap to guarantee unique animals across players)
    this.container.querySelectorAll<HTMLSelectElement>('.setup-animal-select').forEach((sel) => {
      sel.addEventListener('change', () => {
        soundEffects.playClick();
        const slotIdx = Number(sel.dataset.slot);
        const newPresetId = Number(sel.value);
        const oldPresetId = this.slots[slotIdx].presetId;
        const clashIdx = this.slots.findIndex((s, i) => i !== slotIdx && s.presetId === newPresetId);
        if (clashIdx !== -1) {
          this.slots[clashIdx].presetId = oldPresetId;
        }
        this.slots[slotIdx].presetId = newPresetId;
        this.renderSetupCard();
      });
    });

    // Bind human/AI role pills
    this.container.querySelectorAll<HTMLButtonElement>('.role-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundEffects.playClick();
        const slotIdx = Number(btn.dataset.slot);
        const role = btn.dataset.role as PlayerControlType;
        this.slots[slotIdx].control = role;
        this.renderSetupCard();
      });
    });

    // Back & Start actions
    this.container.querySelector('#btn-setup-back')?.addEventListener('click', () => {
      soundEffects.playClick();
      this.showTitle(this.savedRecord);
    });

    this.container.querySelector('#btn-setup-start')?.addEventListener('click', () => {
      soundEffects.playClick();
      const config: GameConfig = {
        players: this.slots.slice(0, this.playerCount).map((s) => ({
          presetId: s.presetId,
          control: s.control
        })),
        maxRounds: this.maxRounds,
        startingCash: 15000
      };
      this.hide();
      this.handlers.onStartNewGame(config);
    });
  }
}
