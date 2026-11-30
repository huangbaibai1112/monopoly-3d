import { BOARD_TILES } from './boardData';
import type { AnimalKind, PlayerState, PropertyState, TileData } from './types';

export type AiArchetype = 'steady_tycoon' | 'aggressive_raider' | 'hub_collector' | 'luxury_mogul';

export interface AiPersonalityProfile {
  archetype: AiArchetype;
  tag: string;
  summary: string;
  buyQuips: string[];
  skipQuips: string[];
  upgradeQuips: string[];
  hubQuips: string[];
}

export const AI_PERSONALITIES: Record<AnimalKind, AiPersonalityProfile> = {
  panda: {
    archetype: 'steady_tycoon',
    tag: '稳健守财',
    summary: '重视现金安全垫，偏爱高回报名城并稳步升级酒店。',
    buyQuips: ['稳扎稳打，这块地很合眼缘', '留足买竹子的钱，放心拿下'],
    skipQuips: ['先留点应急现金，不急这一步', '账面还不够宽裕，暂且观望'],
    upgradeQuips: ['把老地盘升级成大酒店，细水长流', '稳步扩建，静待客流'],
    hubQuips: ['交通顺畅也很重要，收入囊中']
  },
  fox: {
    archetype: 'aggressive_raider',
    tag: '激进抢地',
    summary: '极低现金保留线，前期疯狂圈地建房制造高压路段。',
    buyQuips: ['先抢下来再说，手慢无！', '好地段岂能拱手让人，买！'],
    skipQuips: ['难得手紧，这回暂且放过', '先缓一口气，下圈再抢'],
    upgradeQuips: ['继续加盖！路过请备好旅费', '趁热打铁再升一级'],
    hubQuips: ['枢纽我也一并包圆了！']
  },
  rabbit: {
    archetype: 'hub_collector',
    tag: '枢纽精算',
    summary: '执着收集机场与高铁枢纽，并根据场上最高过路费动态控险。',
    buyQuips: ['算过收益与风险，这笔稳赚', '性价比不错，纳入旅途版图'],
    skipQuips: ['场上高价地产太多，先留现金避险', '风险偏高，这步选择保守'],
    upgradeQuips: ['精算回报率达标，批准升级', '黄金路段值得重点投入'],
    hubQuips: ['交通枢纽绝不放过，联营收益翻倍！', '又拿下一座核心枢纽！']
  },
  shiba: {
    archetype: 'luxury_mogul',
    tag: '地标大亨',
    summary: '偏爱一线与高价名城，常跳过小城攒钱直奔京沪广与三级酒店。',
    buyQuips: ['一线名城气派十足，豪横拿下！', '招财进宝，这种地标必买！'],
    skipQuips: ['小城暂且让贤，本掌柜专攻大城！', '攒足资金直奔一线地标'],
    upgradeQuips: ['旺财招福，冲刺地标大酒店！', '再升一级，坐等八方来财'],
    hubQuips: ['大掌柜出行怎能少了专属枢纽']
  }
};

export interface AiDecisionContext {
  player: PlayerState;
  tile: TileData;
  properties: Record<number, PropertyState>;
  players: PlayerState[];
  round: number;
  maxRounds: number;
}

export interface AiDecisionResult {
  accept: boolean;
  quip: string;
}

function pickQuip(list: string[]): string {
  return list[Math.floor(Math.random() * list.length)] ?? '';
}

/**
 * Estimates the highest single toll currently active on the board owned by opponents.
 */
function getMaxOpponentToll(
  playerId: number,
  properties: Record<number, PropertyState>,
  players: PlayerState[]
): number {
  let maxToll = 0;

  for (const prop of Object.values(properties)) {
    if (prop.ownerId === null || prop.ownerId === playerId) continue;
    const owner = players.find((p) => p.id === prop.ownerId);
    if (!owner || owner.bankrupt || owner.restTurns > 0) continue;

    const tile = BOARD_TILES[prop.tileId];
    if (tile.type === 'city' && tile.tolls) {
      maxToll = Math.max(maxToll, tile.tolls[prop.level]);
    } else if (tile.type === 'hub') {
      const hubCount = BOARD_TILES.filter(
        (t) => t.type === 'hub' && properties[t.id]?.ownerId === owner.id
      ).length;
      const hubTolls = [0, 300, 600, 1200, 2400];
      maxToll = Math.max(maxToll, hubTolls[Math.min(4, hubCount)]);
    }
  }

  return maxToll;
}

export function evaluateAiBuy(ctx: AiDecisionContext): AiDecisionResult {
  const { player, tile, properties, players, round, maxRounds } = ctx;
  const price = tile.price ?? 0;
  const remaining = player.cash - price;
  const profile = AI_PERSONALITIES[player.preset.kind];

  if (remaining < 0) {
    return { accept: false, quip: pickQuip(profile.skipQuips) };
  }

  const ownedCount = Object.values(properties).filter((p) => p.ownerId === player.id).length;
  const maxEnemyToll = getMaxOpponentToll(player.id, properties, players);
  const endgameSprint = maxRounds - round <= 4;

  // 1. Aggressive Raider (Fox): low reserve, buys almost everything aggressively
  if (profile.archetype === 'aggressive_raider') {
    const reserve = endgameSprint ? 200 : 500;
    const accept = remaining >= reserve;
    const quip = accept
      ? tile.type === 'hub'
        ? pickQuip(profile.hubQuips)
        : pickQuip(profile.buyQuips)
      : pickQuip(profile.skipQuips);
    return { accept, quip };
  }

  // 2. Hub Collector & Risk Calculator (Rabbit): obsessed with hubs, risk-aware on cities
  if (profile.archetype === 'hub_collector') {
    if (tile.type === 'hub') {
      const accept = remaining >= 300;
      return {
        accept,
        quip: accept ? pickQuip(profile.hubQuips) : pickQuip(profile.skipQuips)
      };
    }
    const dynamicReserve = Math.max(1500, Math.round(maxEnemyToll * 0.95));
    const midTierBonus = price >= 1800 && price <= 3300 ? 400 : 0;
    const accept = remaining >= dynamicReserve - midTierBonus || (ownedCount === 0 && remaining >= 1000);
    return {
      accept,
      quip: accept ? pickQuip(profile.buyQuips) : pickQuip(profile.skipQuips)
    };
  }

  // 3. Luxury Mogul (Shiba): skips cheap towns sometimes, goes all-in on high-value metropolises
  if (profile.archetype === 'luxury_mogul') {
    if (price >= 2800) {
      const accept = remaining >= 400;
      return {
        accept,
        quip: accept ? pickQuip(profile.buyQuips) : pickQuip(profile.skipQuips)
      };
    }
    if (tile.type === 'hub') {
      const accept = remaining >= 1600;
      return {
        accept,
        quip: accept ? pickQuip(profile.hubQuips) : pickQuip(profile.skipQuips)
      };
    }
    // Cheap early cities: frequently passes to save cash for Tier-1 cities unless loaded with cash
    if (price <= 1700 && player.cash < 13500 && !endgameSprint) {
      const accept = Math.random() < 0.45 && remaining >= 2500;
      return {
        accept,
        quip: accept ? pickQuip(profile.buyQuips) : pickQuip(profile.skipQuips)
      };
    }
    const accept = remaining >= (endgameSprint ? 800 : 2000);
    return {
      accept,
      quip: accept ? pickQuip(profile.buyQuips) : pickQuip(profile.skipQuips)
    };
  }

  // 4. Steady Tycoon (Panda): high cash cushion, favors quality cities
  const reserve = Math.max(2400, Math.round(maxEnemyToll * 0.8));
  const accept =
    (ownedCount < 2 && remaining >= 1500) ||
    (price >= 2200 && remaining >= reserve - 300) ||
    remaining >= reserve;
  return {
    accept,
    quip: accept
      ? tile.type === 'hub'
        ? pickQuip(profile.hubQuips)
        : pickQuip(profile.buyQuips)
      : pickQuip(profile.skipQuips)
  };
}

export function evaluateAiUpgrade(ctx: AiDecisionContext): AiDecisionResult {
  const { player, tile, properties, players, round, maxRounds } = ctx;
  const buildCost = tile.buildCost ?? 0;
  const remaining = player.cash - buildCost;
  const profile = AI_PERSONALITIES[player.preset.kind];

  if (remaining < 0) {
    return { accept: false, quip: pickQuip(profile.skipQuips) };
  }

  const maxEnemyToll = getMaxOpponentToll(player.id, properties, players);
  const endgameSprint = maxRounds - round <= 4;

  if (profile.archetype === 'aggressive_raider') {
    const accept = remaining >= (endgameSprint ? 300 : 900);
    return { accept, quip: accept ? pickQuip(profile.upgradeQuips) : pickQuip(profile.skipQuips) };
  }

  if (profile.archetype === 'hub_collector') {
    const safeLine = Math.max(1800, Math.round(maxEnemyToll * 0.9));
    const accept = remaining >= safeLine;
    return { accept, quip: accept ? pickQuip(profile.upgradeQuips) : pickQuip(profile.skipQuips) };
  }

  if (profile.archetype === 'luxury_mogul') {
    // Aggressively pushes high-value cities toward Level 3 Landmark Hotels
    const highValue = (tile.price ?? 0) >= 2400;
    const reserve = highValue ? 800 : 2400;
    const accept = remaining >= (endgameSprint ? 500 : reserve);
    return { accept, quip: accept ? pickQuip(profile.upgradeQuips) : pickQuip(profile.skipQuips) };
  }

  // Steady Tycoon (Panda): focused builder once comfortable
  const accept = remaining >= Math.max(1800, Math.round(maxEnemyToll * 0.65));
  return { accept, quip: accept ? pickQuip(profile.upgradeQuips) : pickQuip(profile.skipQuips) };
}
