import {
  drawUniqueAiPersonalities,
  evaluateAiBuy,
  evaluateAiUpgrade,
  getAiPersonalityById
} from './aiProfiles';
import { BOARD_TILES } from './boardData';
import { drawEventCard, resetEventDecks } from './eventCards';
import { soundEffects } from './soundEffects';
import { clearGameRecord, saveGameRecord, type SavedGameRecord } from './storage';
import {
  CHARACTER_PRESETS,
  type EventCard,
  type GameConfig,
  type GameLogEntry,
  type GameSnapshot,
  type PendingDecision,
  type PlayerRankingEntry,
  type PlayerState,
  type PropertyState,
  type TileData,
  type TurnPhase
} from './types';
import type { SceneManager } from '../scene/SceneManager';

const START_SALARY = 2000;
const HUB_TOLLS = [0, 300, 600, 1200, 2400] as const;

export interface GameEngineCallbacks {
  onStateChange: (snapshot: GameSnapshot) => void;
  onToast: (message: string) => void;
  onTurnBanner?: (round: number, player: PlayerState) => void;
  onSpeechBubble?: (playerId: number, quip: string) => void;
  onCashDelta?: (playerId: number, text: string, tone: 'gain' | 'loss' | 'neutral') => void;
  onRequestDecision: (decision: PendingDecision) => Promise<boolean>;
  onShowEventCard: (card: EventCard, player: PlayerState, autoCloseMs: number | null) => Promise<void>;
}

export class GameEngine {
  private readonly scene: SceneManager;
  private readonly callbacks: GameEngineCallbacks;

  private players: PlayerState[] = [];
  private properties: Record<number, PropertyState> = {};
  private logs: GameLogEntry[] = [];
  private nextLogId = 1;

  private round = 1;
  /** 0 means unlimited elimination mode (until 1 survivor remains) */
  private maxRounds = 20;
  private activePlayerId = 0;
  private phase: TurnPhase = 'waiting_roll';
  private lastDice: number | null = null;
  private rankings: PlayerRankingEntry[] | null = null;
  private actedThisRound = new Set<number>();

  private sessionVersion = 0;

  constructor(scene: SceneManager, callbacks: GameEngineCallbacks) {
    this.scene = scene;
    this.callbacks = callbacks;
  }

  public startNewGame(config: GameConfig): void {
    this.sessionVersion += 1;
    const version = this.sessionVersion;

    this.maxRounds = config.maxRounds;
    this.round = 1;
    this.lastDice = null;
    this.rankings = null;
    this.logs = [];
    this.nextLogId = 1;
    this.actedThisRound.clear();
    resetEventDecks();
    this.scene.setDestinationBeacon(null);

    // Draw unique non-repeating AI personalities from the 8-profile pool for all AI seats
    const aiCount = config.players.filter((p) => p.control === 'ai').length;
    const drawnPersonalities = drawUniqueAiPersonalities(aiCount);
    let aiCursor = 0;

    this.players = config.players.map((pCfg, idx) => {
      const basePreset = CHARACTER_PRESETS.find((c) => c.id === pCfg.presetId) ?? CHARACTER_PRESETS[idx % 4];
      const preset = { ...basePreset, id: idx };
      const aiPersonalityId = pCfg.control === 'ai' ? drawnPersonalities[aiCursor++] : undefined;
      return {
        id: idx,
        preset,
        control: pCfg.control,
        aiPersonalityId,
        cash: config.startingCash,
        tileId: 0,
        restTurns: 0,
        bankrupt: false
      };
    });

    this.properties = {};
    for (const tile of BOARD_TILES) {
      if (tile.type === 'city' || tile.type === 'hub') {
        this.properties[tile.id] = {
          tileId: tile.id,
          ownerId: null,
          level: 0
        };
      }
    }

    this.scene.resetPieces(this.players.map((p) => p.preset));

    this.activePlayerId = this.players[0]?.id ?? 0;
    this.phase = 'waiting_roll';
    this.scene.setActivePlayer(this.activePlayerId, true);

    const modeDesc = this.maxRounds > 0 ? `上限 ${this.maxRounds} 完整回合` : '淘汰制（决出最后胜者）';
    this.pushLog(`新局开启！共 ${this.players.length} 位旅人，${modeDesc}。`);
    const aiRoster = this.players
      .filter((p) => p.control === 'ai')
      .map((p) => `${p.preset.name}（${getAiPersonalityById(p.aiPersonalityId).tag}）`);
    if (aiRoster.length > 0) {
      this.pushLog(`本局随机 AI 流派：${aiRoster.join('、')}`);
    }
    this.persistProgress();
    this.emitState();

    void this.prepareTurnStart(version);
  }

  public restoreSavedGame(saved: SavedGameRecord): void {
    this.sessionVersion += 1;
    const version = this.sessionVersion;

    this.round = saved.round;
    this.maxRounds = saved.maxRounds;
    this.activePlayerId = saved.activePlayerId;
    this.actedThisRound = new Set(saved.actedThisRound ?? []);
    this.players = saved.players.map((p) => ({ ...p, preset: { ...p.preset } }));
    this.properties = Object.fromEntries(
      Object.entries(saved.properties).map(([k, v]) => [Number(k), { ...v }])
    );
    this.logs = [...(saved.logs ?? [])];
    this.nextLogId = this.logs.reduce((acc, item) => Math.max(acc, item.id + 1), 1);
    this.lastDice = typeof saved.lastDice === 'number' ? saved.lastDice : null;
    this.rankings = null;
    this.phase = 'waiting_roll';

    this.scene.restoreSavedVisuals(this.players, this.properties);
    this.scene.setActivePlayer(this.activePlayerId, true);

    this.pushLog(`已恢复上次存档，继续第 ${this.round} 回合对局。`);
    this.emitState();

    void this.prepareTurnStart(version);
  }

  /**
   * Creator-initiated early termination: cancels running turn tasks and clears localStorage save.
   */
  public abortGame(): void {
    this.sessionVersion += 1;
    this.phase = 'waiting_roll';
    this.scene.setDestinationBeacon(null);
    clearGameRecord();
    this.scene.resetPieces(CHARACTER_PRESETS);
    this.scene.enterShowcasePreview();
  }

  private persistProgress(): void {
    if (this.phase === 'game_over' || this.players.length === 0) return;
    saveGameRecord({
      version: 1,
      savedAt: Date.now(),
      round: this.round,
      maxRounds: this.maxRounds,
      activePlayerId: this.activePlayerId,
      actedThisRound: Array.from(this.actedThisRound),
      players: this.players.map((p) => ({ ...p, preset: { ...p.preset } })),
      properties: Object.fromEntries(
        Object.entries(this.properties).map(([k, v]) => [Number(k), { ...v }])
      ),
      logs: this.logs.slice(0, 30),
      lastDice: this.lastDice
    });
  }

  public getSnapshot(): GameSnapshot {
    return {
      round: this.round,
      maxRounds: this.maxRounds,
      activePlayerId: this.activePlayerId,
      phase: this.phase,
      players: this.players.map((p) => ({ ...p })),
      properties: Object.fromEntries(
        Object.entries(this.properties).map(([k, v]) => [Number(k), { ...v }])
      ),
      logs: [...this.logs],
      lastDice: this.lastDice,
      rankings: this.rankings ? [...this.rankings] : null
    };
  }

  public getPropertyState(tileId: number): PropertyState | undefined {
    return this.properties[tileId];
  }

  public getPlayerById(playerId: number): PlayerState | undefined {
    return this.players.find((p) => p.id === playerId);
  }

  /**
   * Called by the UI "掷骰子" button on a human player's turn.
   */
  public triggerHumanRoll(): void {
    if (this.phase !== 'waiting_roll') return;
    const active = this.getActivePlayer();
    if (!active || active.control !== 'human' || active.bankrupt) return;
    void this.executeTurnRoll(this.sessionVersion);
  }

  private getActivePlayer(): PlayerState | undefined {
    return this.players.find((p) => p.id === this.activePlayerId);
  }

  private delay(ms: number): Promise<void> {
    const scaled = Math.max(80, Math.round(ms / this.scene.getSpeedMultiplier()));
    return new Promise((resolve) => window.setTimeout(resolve, scaled));
  }

  private isStale(version: number): boolean {
    return version !== this.sessionVersion || this.phase === 'game_over';
  }

  private pushLog(text: string, accentColor?: string): void {
    this.logs.unshift({
      id: this.nextLogId++,
      round: this.round,
      text,
      accentColor
    });
    if (this.logs.length > 40) {
      this.logs.pop();
    }
  }

  private emitState(): void {
    this.callbacks.onStateChange(this.getSnapshot());
  }

  private async prepareTurnStart(version: number): Promise<void> {
    if (this.isStale(version)) return;

    const player = this.getActivePlayer();
    if (!player || player.bankrupt) {
      this.advanceToNextTurn(version);
      return;
    }

    this.scene.setActivePlayer(player.id, true);
    this.callbacks.onTurnBanner?.(this.round, player);

    // Handle Rest / Jail pause turns (skips action; properties remain toll-free)
    if (player.restTurns > 0) {
      this.phase = 'resolving';
      player.restTurns -= 1;
      const msg =
        player.restTurns > 0
          ? `${player.preset.name} 在休息驿站休整中，剩余 ${player.restTurns} 回合`
          : `${player.preset.name} 完成休整，下回合恢复行动`;
      this.pushLog(msg, player.preset.color);
      this.callbacks.onToast(msg);
      this.emitState();

      await this.delay(950);
      if (this.isStale(version)) return;
      this.advanceToNextTurn(version);
      return;
    }

    this.phase = 'waiting_roll';
    this.emitState();

    // AI automatically waits 0.8s (scaled by 1x/2x) then rolls dice
    if (player.control === 'ai') {
      await this.delay(800);
      if (this.isStale(version) || this.phase !== 'waiting_roll') return;
      void this.executeTurnRoll(version);
    }
  }

  private async executeTurnRoll(version: number): Promise<void> {
    const player = this.getActivePlayer();
    if (!player || player.bankrupt || this.isStale(version)) return;

    this.phase = 'rolling';
    const rollValue = Math.floor(Math.random() * 6) + 1;
    this.lastDice = rollValue;
    this.emitState();

    // Roll single 3D carved ivory die in the southern courtyard
    soundEffects.playDiceRoll();
    await this.scene.rollDice3D(rollValue);
    if (this.isStale(version)) return;

    const rollMsg = `${player.preset.name} 掷出 ${rollValue} 点`;
    this.callbacks.onToast(rollMsg);
    this.pushLog(rollMsg, player.preset.color);

    // Preview destination tile with a champagne-gold landing beacon
    const destTileId = (player.tileId + rollValue) % BOARD_TILES.length;
    this.scene.setDestinationBeacon(destTileId);

    // Move forward step-by-step (passing or landing on Start awards ¥2,000 salary)
    this.phase = 'moving';
    this.emitState();

    await this.movePlayerAndCheckSalary(player, rollValue, 1, true, version);
    this.scene.setDestinationBeacon(null);
    if (this.isStale(version)) return;

    // Resolve the landed tile
    this.phase = 'resolving';
    this.emitState();
    await this.resolveTileLanding(player, player.tileId, version, 0);
    if (this.isStale(version)) return;

    await this.delay(420);
    if (this.isStale(version)) return;
    this.advanceToNextTurn(version);
  }

  private async movePlayerAndCheckSalary(
    player: PlayerState,
    steps: number,
    direction: 1 | -1,
    awardStartSalary: boolean,
    version: number
  ): Promise<void> {
    const totalTiles = BOARD_TILES.length;

    for (let i = 0; i < steps; i++) {
      if (this.isStale(version)) return;
      const nextTileId = (player.tileId + direction + totalTiles) % totalTiles;
      soundEffects.playHop(i);
      await this.scene.movePlayerSteps(player.id, 1, direction);
      if (this.isStale(version)) return;

      player.tileId = nextTileId;

      // Only normal forward movement passing or landing on Start awards ¥2,000 salary
      if (awardStartSalary && direction === 1 && nextTileId === 0) {
        player.cash += START_SALARY;
        soundEffects.playSalary();
        this.scene.spawnGoldSparklesAtTile(0, 18);
        this.callbacks.onCashDelta?.(player.id, `+¥${START_SALARY.toLocaleString('en-US')}`, 'gain');
        const msg = `${player.preset.name} 经过起点，领取旅费薪资 +¥${START_SALARY.toLocaleString('en-US')}`;
        this.pushLog(msg, player.preset.color);
        this.callbacks.onToast(msg);
      }

      this.emitState();
    }
  }

  private async resolveTileLanding(
    player: PlayerState,
    tileId: number,
    version: number,
    chainDepth: number
  ): Promise<void> {
    if (this.isStale(version) || player.bankrupt) return;

    const tile = BOARD_TILES[tileId];
    if (!tile) return;

    // 1. Start tile (salary already credited on arrival if forward movement)
    if (tile.type === 'start') {
      this.callbacks.onToast(`${player.preset.name} 停留在起点`);
      return;
    }

    // 2. Rest / Jail tile (pause 2 turns; toll-free during rest)
    if (tile.type === 'rest') {
      player.restTurns = 2;
      this.callbacks.onCashDelta?.(player.id, '休整 2 回合', 'neutral');
      const msg = `${player.preset.name} 抵达休息驿站，休整 2 回合（期间名下房产免收过路费）`;
      this.pushLog(msg, player.preset.color);
      this.callbacks.onToast(msg);
      this.emitState();
      return;
    }

    // 3. Chance / Fate event card
    if (tile.type === 'chance' || tile.type === 'fate') {
      const card = drawEventCard(tile.type);
      soundEffects.playEventCard();
      const deckLabel = tile.type === 'chance' ? '机会卡' : '命运卡';
      this.pushLog(`${player.preset.name} 抽取${deckLabel}「${card.title}」`, player.preset.color);
      this.emitState();

      const autoCloseMs = player.control === 'ai' ? Math.round(1600 / this.scene.getSpeedMultiplier()) : null;
      await this.callbacks.onShowEventCard(card, player, autoCloseMs);
      if (this.isStale(version)) return;

      await this.applyEventCard(player, card, version, chainDepth);
      return;
    }

    // 4. City or Transport Hub tile
    if (tile.type === 'city' || tile.type === 'hub') {
      await this.resolvePropertyTile(player, tile, version);
    }
  }

  private async resolvePropertyTile(
    player: PlayerState,
    tile: TileData,
    version: number
  ): Promise<void> {
    const prop = this.properties[tile.id];
    if (!prop) return;

    // Case A: Unowned -> Offer Purchase
    if (prop.ownerId === null && tile.price !== undefined) {
      if (player.cash < tile.price) {
        const msg = `${player.preset.name} 资金不足，暂无法购买 ${tile.name}`;
        this.callbacks.onToast(msg);
        this.pushLog(msg, player.preset.color);
        return;
      }

      let wantsBuy = false;
      let aiQuip = '';
      if (player.control === 'human') {
        this.phase = 'awaiting_decision';
        this.emitState();
        wantsBuy = await this.callbacks.onRequestDecision({
          kind: 'buy',
          playerId: player.id,
          tile,
          cost: tile.price
        });
        if (this.isStale(version)) return;
        this.phase = 'resolving';
      } else {
        await this.delay(450);
        if (this.isStale(version)) return;
        const aiRes = evaluateAiBuy({
          player,
          tile,
          properties: this.properties,
          players: this.players,
          round: this.round,
          maxRounds: this.maxRounds || 20
        });
        wantsBuy = aiRes.accept;
        aiQuip = aiRes.quip;
        if (aiQuip) {
          this.callbacks.onSpeechBubble?.(player.id, aiQuip);
        }
      }

      if (wantsBuy && player.cash >= tile.price) {
        player.cash -= tile.price;
        prop.ownerId = player.id;
        prop.level = 0;
        soundEffects.playBuy();
        this.scene.setTilePropertyVisual(tile.id, player.preset.color, 0, true);
        this.callbacks.onCashDelta?.(player.id, `-¥${tile.price.toLocaleString('en-US')}`, 'loss');
        const quipSuffix = aiQuip ? `：「${aiQuip}」` : '';
        const msg = `${player.preset.name} 购入 ${tile.name}（-¥${tile.price.toLocaleString('en-US')}）${quipSuffix}`;
        this.pushLog(msg, player.preset.color);
        this.callbacks.onToast(msg);
        this.emitState();
      } else {
        const quipSuffix = aiQuip ? `：「${aiQuip}」` : '';
        const msg = `${player.preset.name} 放弃购买 ${tile.name}${quipSuffix}`;
        this.pushLog(msg, player.preset.color);
        this.callbacks.onToast(msg);
      }
      return;
    }

    // Case B: Owned by self -> Direct city upgrade (1..3 levels, no color-set monopoly required)
    if (prop.ownerId === player.id) {
      if (tile.type === 'city' && prop.level < 3 && tile.buildCost !== undefined) {
        const nextLevel = (prop.level + 1) as 1 | 2 | 3;
        if (player.cash < tile.buildCost) {
          this.callbacks.onToast(`回到自有城市 ${tile.name}，当前现金不足以建房升级`);
          return;
        }

        let wantsUpgrade = false;
        let aiQuip = '';
        if (player.control === 'human') {
          this.phase = 'awaiting_decision';
          this.emitState();
          wantsUpgrade = await this.callbacks.onRequestDecision({
            kind: 'upgrade',
            playerId: player.id,
            tile,
            cost: tile.buildCost,
            nextLevel
          });
          if (this.isStale(version)) return;
          this.phase = 'resolving';
        } else {
          await this.delay(450);
          if (this.isStale(version)) return;
          const aiRes = evaluateAiUpgrade({
            player,
            tile,
            properties: this.properties,
            players: this.players,
            round: this.round,
            maxRounds: this.maxRounds || 20
          });
          wantsUpgrade = aiRes.accept;
          aiQuip = aiRes.quip;
          if (aiQuip) {
            this.callbacks.onSpeechBubble?.(player.id, aiQuip);
          }
        }

        if (wantsUpgrade && player.cash >= tile.buildCost) {
          player.cash -= tile.buildCost;
          prop.level = nextLevel;
          soundEffects.playUpgrade();
          this.scene.setTilePropertyVisual(tile.id, player.preset.color, nextLevel, true);
          if (nextLevel === 3) {
            this.scene.spawnGoldSparklesAtTile(tile.id, 20);
          }
          this.callbacks.onCashDelta?.(player.id, `-¥${tile.buildCost.toLocaleString('en-US')}`, 'loss');
          const tierNames = ['', '1 级小屋', '2 级洋房', '3 级地标酒店'];
          const quipSuffix = aiQuip ? `：「${aiQuip}」` : '';
          const msg = `${player.preset.name} 在 ${tile.name} 建起${tierNames[nextLevel]}（-¥${tile.buildCost.toLocaleString('en-US')}）${quipSuffix}`;
          this.pushLog(msg, player.preset.color);
          this.callbacks.onToast(msg);
          this.emitState();
        } else if (player.control === 'ai' && aiQuip) {
          const msg = `${player.preset.name} 暂未升级 ${tile.name}：「${aiQuip}」`;
          this.pushLog(msg, player.preset.color);
          this.callbacks.onToast(msg);
        }
      } else {
        this.callbacks.onToast(`${player.preset.name} 回到自家地标 ${tile.name}`);
      }
      return;
    }

    // Case C: Owned by another player -> Check Rest/Jail toll waiver, else pay toll!
    const owner = this.players.find((p) => p.id === prop.ownerId);
    if (!owner || owner.bankrupt) return;

    if (owner.restTurns > 0) {
      this.callbacks.onCashDelta?.(player.id, '休整免租', 'neutral');
      const msg = `${owner.preset.name} 正在休息驿站休整，${player.preset.name} 途经 ${tile.name} 免收过路费！`;
      this.pushLog(msg, owner.preset.color);
      this.callbacks.onToast(msg);
      return;
    }

    const toll = this.calculateToll(tile, prop, owner.id);
    if (toll > 0) {
      soundEffects.playRent();
      const msg = `${player.preset.name} 停在 ${owner.preset.name} 的 ${tile.name}，需付过路费 ¥${toll.toLocaleString('en-US')}`;
      this.pushLog(msg, player.preset.color);
      this.callbacks.onToast(msg);
      this.chargePlayer(player, toll, owner);
      this.emitState();
    }
  }

  private calculateToll(tile: TileData, prop: PropertyState, ownerId: number): number {
    if (tile.type === 'city' && tile.tolls) {
      return tile.tolls[prop.level];
    }
    if (tile.type === 'hub') {
      const ownedHubs = BOARD_TILES.filter(
        (t) => t.type === 'hub' && this.properties[t.id]?.ownerId === ownerId
      ).length;
      return HUB_TOLLS[Math.min(4, Math.max(1, ownedHubs))];
    }
    return 0;
  }

  private async applyEventCard(
    player: PlayerState,
    card: EventCard,
    version: number,
    chainDepth: number
  ): Promise<void> {
    const eff = card.effect;

    if (eff.kind === 'cash') {
      if (eff.amount >= 0) {
        player.cash += eff.amount;
        this.callbacks.onCashDelta?.(player.id, `+¥${eff.amount.toLocaleString('en-US')}`, 'gain');
        const msg = `${player.preset.name} 因「${card.title}」获得 +¥${eff.amount.toLocaleString('en-US')}`;
        this.pushLog(msg, player.preset.color);
        this.callbacks.onToast(msg);
      } else {
        const fee = Math.abs(eff.amount);
        const msg = `${player.preset.name} 因「${card.title}」支出 ¥${fee.toLocaleString('en-US')}`;
        this.pushLog(msg, player.preset.color);
        this.callbacks.onToast(msg);
        this.chargePlayer(player, fee, null);
      }
      this.emitState();
      return;
    }

    if (eff.kind === 'rest') {
      player.restTurns += eff.turns;
      this.callbacks.onCashDelta?.(player.id, `休整 ${eff.turns} 回合`, 'neutral');
      const msg = `${player.preset.name} 触发「${card.title}」，休整 ${eff.turns} 回合`;
      this.pushLog(msg, player.preset.color);
      this.callbacks.onToast(msg);
      this.emitState();
      return;
    }

    if (eff.kind === 'per_property_bonus') {
      const count = Object.values(this.properties).filter((p) => p.ownerId === player.id).length;
      const bonus = count * eff.amountPerProperty;
      if (bonus > 0) {
        player.cash += bonus;
        this.callbacks.onCashDelta?.(player.id, `分红 +¥${bonus.toLocaleString('en-US')}`, 'gain');
        const msg = `${player.preset.name} 名下 ${count} 处地产分红 +¥${bonus.toLocaleString('en-US')}`;
        this.pushLog(msg, player.preset.color);
        this.callbacks.onToast(msg);
      } else {
        const msg = `${player.preset.name} 暂未拥有地产，错过本次黄金周分红`;
        this.pushLog(msg, player.preset.color);
        this.callbacks.onToast(msg);
      }
      this.emitState();
      return;
    }

    if (eff.kind === 'collect_from_others') {
      let totalReceived = 0;
      for (const other of this.players) {
        if (other.id !== player.id && !other.bankrupt) {
          const beforeCash = player.cash;
          this.chargePlayer(other, eff.amountEach, player, true);
          totalReceived += player.cash - beforeCash;
        }
      }
      if (totalReceived > 0) {
        this.callbacks.onCashDelta?.(player.id, `+¥${totalReceived.toLocaleString('en-US')}`, 'gain');
      }
      const msg = `${player.preset.name} 收到旅伴红包共 +¥${totalReceived.toLocaleString('en-US')}`;
      this.pushLog(msg, player.preset.color);
      this.callbacks.onToast(msg);
      this.emitState();
      return;
    }

    if (eff.kind === 'pay_each_other') {
      const others = this.players.filter((other) => other.id !== player.id && !other.bankrupt);
      for (const other of others) {
        if (player.bankrupt) break;
        this.chargePlayer(player, eff.amountEach, other);
      }
      const totalPaid = others.length * eff.amountEach;
      const msg = `${player.preset.name} 豪爽请客早茶局，向每位旅伴各赠 ¥${eff.amountEach}（共 ¥${totalPaid.toLocaleString('en-US')}）`;
      this.pushLog(msg, player.preset.color);
      this.callbacks.onToast(msg);
      this.emitState();
      return;
    }

    if (eff.kind === 'free_upgrade') {
      const candidates = Object.values(this.properties)
        .filter((p) => {
          const t = BOARD_TILES[p.tileId];
          return p.ownerId === player.id && t?.type === 'city' && p.level < 3;
        })
        .sort((a, b) => (BOARD_TILES[b.tileId]?.price ?? 0) - (BOARD_TILES[a.tileId]?.price ?? 0));

      if (candidates.length > 0) {
        const target = candidates[0];
        const nextLevel = (target.level + 1) as 1 | 2 | 3;
        target.level = nextLevel;
        const tile = BOARD_TILES[target.tileId];
        soundEffects.playUpgrade();
        this.scene.setTilePropertyVisual(tile.id, player.preset.color, nextLevel, true);
        this.scene.spawnGoldSparklesAtTile(tile.id, 18);
        this.callbacks.onCashDelta?.(player.id, `免费升 ${nextLevel} 级`, 'gain');
        const msg = `${player.preset.name} 获得「${card.title}」，${tile.name} 免费直升 ${nextLevel} 级！`;
        this.pushLog(msg, player.preset.color);
        this.callbacks.onToast(msg);
      } else {
        const fallbackBonus = 1000;
        player.cash += fallbackBonus;
        soundEffects.playSalary();
        this.callbacks.onCashDelta?.(player.id, `+¥${fallbackBonus.toLocaleString('en-US')}`, 'gain');
        const msg = `${player.preset.name} 暂无可升级城市，折算领取补贴 +¥${fallbackBonus.toLocaleString('en-US')}`;
        this.pushLog(msg, player.preset.color);
        this.callbacks.onToast(msg);
      }
      this.emitState();
      return;
    }

    if (eff.kind === 'move_forward') {
      // Normal forward card movement awards start salary if passing Start
      await this.movePlayerAndCheckSalary(player, eff.steps, 1, true, version);
      if (this.isStale(version)) return;
      if (chainDepth < 2) {
        await this.resolveTileLanding(player, player.tileId, version, chainDepth + 1);
      }
      return;
    }

    if (eff.kind === 'move_backward') {
      // Backward movement NEVER awards Start salary
      await this.movePlayerAndCheckSalary(player, eff.steps, -1, false, version);
      if (this.isStale(version)) return;
      if (chainDepth < 2) {
        await this.resolveTileLanding(player, player.tileId, version, chainDepth + 1);
      }
      return;
    }

    if (eff.kind === 'teleport') {
      // Direct teleport NEVER awards Start salary
      player.tileId = eff.targetTileId;
      await this.scene.teleportPlayer(player.id, eff.targetTileId);
      if (this.isStale(version)) return;
      const destName = BOARD_TILES[eff.targetTileId]?.name ?? '';
      this.callbacks.onToast(`${player.preset.name} 直达 ${destName}`);
      this.emitState();
      if (chainDepth < 2) {
        await this.resolveTileLanding(player, player.tileId, version, chainDepth + 1);
      }
    }
  }

  /**
   * Charges payer; automatically liquidates cheapest properties at 70% original total value if short.
   * Declares bankruptcy and returns remaining assets to bank if still unable to pay.
   */
  private chargePlayer(
    payer: PlayerState,
    amount: number,
    creditor: PlayerState | null,
    suppressCreditorDelta = false
  ): void {
    while (payer.cash < amount) {
      const owned = Object.values(this.properties)
        .filter((p) => p.ownerId === payer.id)
        .map((p) => {
          const tile = BOARD_TILES[p.tileId];
          const origVal = (tile.price ?? 0) + p.level * (tile.buildCost ?? 0);
          return { prop: p, tile, origVal };
        })
        .sort((a, b) => a.origVal - b.origVal);

      if (owned.length === 0) break;

      const cheapest = owned[0];
      const proceeds = Math.round(cheapest.origVal * 0.7);
      payer.cash += proceeds;
      cheapest.prop.ownerId = null;
      cheapest.prop.level = 0;
      this.scene.setTilePropertyVisual(cheapest.tile.id, null, 0, false);

      this.callbacks.onCashDelta?.(payer.id, `七折抵债 +¥${proceeds.toLocaleString('en-US')}`, 'neutral');
      const saleMsg = `${payer.preset.name} 现金不足，按七折变卖 ${cheapest.tile.name} 抵债 +¥${proceeds.toLocaleString('en-US')}`;
      this.pushLog(saleMsg, payer.preset.color);
      this.callbacks.onToast(saleMsg);
    }

    if (payer.cash >= amount) {
      payer.cash -= amount;
      this.callbacks.onCashDelta?.(payer.id, `-¥${amount.toLocaleString('en-US')}`, 'loss');
      if (creditor && !creditor.bankrupt) {
        creditor.cash += amount;
        if (!suppressCreditorDelta) {
          this.callbacks.onCashDelta?.(creditor.id, `+¥${amount.toLocaleString('en-US')}`, 'gain');
        }
      }
      return;
    }

    // Bankruptcy: transfer any remaining cash to creditor and forfeit all remaining properties
    if (creditor && !creditor.bankrupt && payer.cash > 0) {
      creditor.cash += payer.cash;
      if (!suppressCreditorDelta) {
        this.callbacks.onCashDelta?.(creditor.id, `+¥${payer.cash.toLocaleString('en-US')}`, 'gain');
      }
    }
    payer.cash = 0;
    payer.bankrupt = true;
    payer.restTurns = 0;

    for (const prop of Object.values(this.properties)) {
      if (prop.ownerId === payer.id) {
        prop.ownerId = null;
        prop.level = 0;
        this.scene.setTilePropertyVisual(prop.tileId, null, 0, false);
      }
    }
    this.scene.setPlayerBankruptVisual(payer.id, true);
    this.callbacks.onCashDelta?.(payer.id, '宣告破产', 'loss');

    const bankruptMsg = `${payer.preset.name} 资金耗尽宣告破产，退出本局比赛！`;
    this.pushLog(bankruptMsg, payer.preset.color);
    this.callbacks.onToast(bankruptMsg);
  }

  private advanceToNextTurn(version: number): void {
    if (this.isStale(version)) return;

    const survivors = this.players.filter((p) => !p.bankrupt);
    // Win condition 1: only 1 survivor left (in 2+ player match)
    if (this.players.length > 1 && survivors.length <= 1) {
      this.finishGame();
      return;
    }
    if (survivors.length === 0) {
      this.finishGame();
      return;
    }

    // Mark current player as having completed their turn in this full round
    this.actedThisRound.add(this.activePlayerId);

    // Check if all surviving players have acted -> Complete 1 full round!
    const allActed = survivors.every((p) => this.actedThisRound.has(p.id));
    if (allActed) {
      this.actedThisRound.clear();
      this.round += 1;

      // Win condition 2: reached configured round limit (0 = unlimited elimination mode)
      if (this.maxRounds > 0 && this.round > this.maxRounds) {
        this.round = this.maxRounds;
        this.finishGame();
        return;
      }
      const roundLabel =
        this.maxRounds > 0 ? `第 ${this.round} / ${this.maxRounds} 完整回合` : `第 ${this.round} 完整回合`;
      this.pushLog(`进入${roundLabel}`);
    }

    // Pick next surviving player clockwise
    const total = this.players.length;
    for (let step = 1; step <= total; step++) {
      const candidate = this.players[(this.activePlayerId + step) % total];
      if (!candidate.bankrupt) {
        this.activePlayerId = candidate.id;
        break;
      }
    }

    this.persistProgress();
    void this.prepareTurnStart(version);
  }

  private finishGame(): void {
    this.phase = 'game_over';
    this.scene.setDestinationBeacon(null);
    clearGameRecord();
    soundEffects.playVictory();

    const buildLevelTotals = new Map<number, number>();
    const hubTotals = new Map<number, number>();

    const rawRankings: PlayerRankingEntry[] = this.players.map((player) => {
      const owned = Object.values(this.properties).filter((p) => p.ownerId === player.id);
      let propValue = 0;
      let buildSum = 0;
      let hubSum = 0;
      for (const p of owned) {
        const tile = BOARD_TILES[p.tileId];
        propValue += (tile.price ?? 0) + p.level * (tile.buildCost ?? 0);
        buildSum += p.level;
        if (tile.type === 'hub') hubSum += 1;
      }
      buildLevelTotals.set(player.id, buildSum);
      hubTotals.set(player.id, hubSum);
      return {
        player: { ...player },
        propertyCount: owned.length,
        propertyValue: propValue,
        totalAssets: player.bankrupt ? 0 : player.cash + propValue,
        rank: 1
      };
    });

    rawRankings.sort((a, b) => {
      if (a.player.bankrupt !== b.player.bankrupt) return a.player.bankrupt ? 1 : -1;
      return b.totalAssets - a.totalAssets;
    });

    // Assign fun unique superlative medals to standout players
    const alive = rawRankings.filter((e) => !e.player.bankrupt);
    const assigned = new Set<number>();
    if (alive[0]) {
      alive[0].awardTag = '头号大富翁';
      assigned.add(alive[0].player.id);
    }

    const bestBuilder = [...alive]
      .filter((e) => !assigned.has(e.player.id) && (buildLevelTotals.get(e.player.id) ?? 0) >= 2)
      .sort((a, b) => (buildLevelTotals.get(b.player.id) ?? 0) - (buildLevelTotals.get(a.player.id) ?? 0))[0];
    if (bestBuilder) {
      bestBuilder.awardTag = '基建之王';
      assigned.add(bestBuilder.player.id);
    }

    const bestHub = [...alive]
      .filter((e) => !assigned.has(e.player.id) && (hubTotals.get(e.player.id) ?? 0) >= 2)
      .sort((a, b) => (hubTotals.get(b.player.id) ?? 0) - (hubTotals.get(a.player.id) ?? 0))[0];
    if (bestHub) {
      bestHub.awardTag = '交通霸主';
      assigned.add(bestHub.player.id);
    }

    const bestCash = [...alive]
      .filter((e) => !assigned.has(e.player.id))
      .sort((a, b) => b.player.cash - a.player.cash)[0];
    if (bestCash) {
      bestCash.awardTag = '现金掌柜';
      assigned.add(bestCash.player.id);
    }

    const bestEstate = [...alive]
      .filter((e) => !assigned.has(e.player.id) && e.propertyCount > 0)
      .sort((a, b) => b.propertyCount - a.propertyCount)[0];
    if (bestEstate) {
      bestEstate.awardTag = '文旅地主';
      assigned.add(bestEstate.player.id);
    }

    rawRankings.forEach((entry, i) => {
      entry.rank = i + 1;
    });

    this.rankings = rawRankings;
    const champ = rawRankings[0];
    this.pushLog(`本局结束！冠军是 ${champ.player.preset.name}，总资产 ¥${champ.totalAssets.toLocaleString('en-US')}`);
    this.scene.focusOverviewCamera();
    this.scene.setAutoRotate(true);
    this.emitState();
  }
}
