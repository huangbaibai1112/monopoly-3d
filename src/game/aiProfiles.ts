import { BOARD_TILES } from './boardData';
import type { AiPersonalityId, PlayerState, PropertyState, TileData } from './types';

export interface AiPersonalityProfile {
  id: AiPersonalityId;
  tag: string;
  summary: string;
  buyQuips: string[];
  skipQuips: string[];
  upgradeQuips: string[];
  hubQuips: string[];
}

/**
 * Pool of 8 distinct AI personalities.
 * At the start of each match, non-repeating personalities are randomly drawn from this array.
 */
export const AI_PERSONALITY_POOL: AiPersonalityProfile[] = [
  {
    id: 'steady_tycoon',
    tag: '稳健守财',
    summary: '重视现金安全垫，偏爱中高端稳健名城并稳步升级酒店。',
    buyQuips: ['稳扎稳打，这块地很合眼缘', '留足应急旅费，放心拿下'],
    skipQuips: ['先留点现金保底，不急这一步', '账面还不够宽裕，暂且观望'],
    upgradeQuips: ['把自家地盘升成大酒店，细水长流', '稳步扩建，静待客流'],
    hubQuips: ['交通顺畅也很重要，收入囊中']
  },
  {
    id: 'aggressive_raider',
    tag: '激进抢地',
    summary: '极低现金保留线，见地就抢、见房就盖，前期疯狂铺摊制造高压路段。',
    buyQuips: ['先抢下来再说，手慢无！', '好地段岂能拱手让人，买！'],
    skipQuips: ['难得手紧，这回暂且放过', '先缓一口气，下圈再抢'],
    upgradeQuips: ['继续加盖！路过请备好旅费', '趁热打铁再升一级'],
    hubQuips: ['枢纽我也一并包圆了！']
  },
  {
    id: 'hub_collector',
    tag: '枢纽精算',
    summary: '执着收集机场与高铁枢纽，并根据场上最高对手过路费动态控险。',
    buyQuips: ['算过收益与风险，这笔稳赚', '性价比达标，纳入版图'],
    skipQuips: ['场上高价地太多，先留现金避险', '风险偏高，这步选择保守'],
    upgradeQuips: ['精算回报率达标，批准升级', '黄金路段值得重点投入'],
    hubQuips: ['交通枢纽绝不放过，联营收益翻倍！', '又拿下一座核心枢纽！']
  },
  {
    id: 'luxury_mogul',
    tag: '地标大亨',
    summary: '偏爱一线与高价名城，常跳过小城攒钱直奔京沪广与三级酒店。',
    buyQuips: ['一线名城气派十足，豪横拿下！', '招财进宝，这种地标必买！'],
    skipQuips: ['小城暂且让贤，专攻一线大城！', '攒足资金直奔顶级地标'],
    upgradeQuips: ['冲刺顶级地标酒店！', '再升一级，坐等八方来财'],
    hubQuips: ['大亨出行怎能少了专属枢纽']
  },
  {
    id: 'builder_architect',
    tag: '基建狂魔',
    summary: '买地相对克制，但只要回到自有城市就狂热建房升级，追求单点致命过路费。',
    buyQuips: ['地皮不错，正好拿来大兴土木', '拿下！马上规划升级蓝图'],
    skipQuips: ['预算留着给自家老城盖酒店', '地不在多，建满三级才厉害'],
    upgradeQuips: ['搞基建我是专业的，继续加盖！', '一层不够高，直接往地标冲！'],
    hubQuips: ['交通配基建，收益更稳定']
  },
  {
    id: 'bargain_hunter',
    tag: '精明淘金',
    summary: '专攻 ¥2,200 以下高性价比中小城市，迅速铺网吃满前期稳定现金流。',
    buyQuips: ['这个价位太划算了，闭眼入！', '薄利多销，小城积少成多'],
    skipQuips: ['太贵了不划算，留给冤大头吧', '性价比一般，继续淘下一块'],
    upgradeQuips: ['小城升级成本低，回本极快！', '花小钱办大事，稳赚不赔'],
    hubQuips: ['枢纽性价比还行，顺手收了']
  },
  {
    id: 'gambler_sprinter',
    tag: '热血赌徒',
    summary: '前期大开大合随性出手，一旦进入残局冲刺阶段直接全仓搏杀。',
    buyQuips: ['搏一搏，单车变摩托！买！', '直觉告诉我这块地要发大财！'],
    skipQuips: ['今天手气一般，先忍一手', '留点筹码等会儿玩把大的'],
    upgradeQuips: ['梭哈加盖！谁踩中谁破产！', '气势不能输，直接升级！'],
    hubQuips: ['赌一把全枢纽联营！']
  },
  {
    id: 'miser_banker',
    tag: '现金掌柜',
    summary: '极度崇尚现金为王，常年囤积高额旅费避免破产，只挑稳妥良机出手。',
    buyQuips: ['钱袋子够鼓，勉为其难买一块', '价格公道，记在账本上了'],
    skipQuips: ['还是把现金揣兜里最踏实', '花钱如流水，这笔先省下'],
    upgradeQuips: ['账上余粮充足，小修一座房子', '稳妥增收，这笔投资划算'],
    hubQuips: ['稳赚的过路费生意可以做']
  }
];

const PERSONALITY_MAP = new Map<AiPersonalityId, AiPersonalityProfile>(
  AI_PERSONALITY_POOL.map((p) => [p.id, p])
);

export function getAiPersonalityById(id?: AiPersonalityId): AiPersonalityProfile {
  if (id && PERSONALITY_MAP.has(id)) {
    return PERSONALITY_MAP.get(id)!;
  }
  return AI_PERSONALITY_POOL[0];
}

/**
 * Randomly draws `count` unique, non-repeating AI personality IDs from AI_PERSONALITY_POOL
 * using Fisher-Yates shuffle.
 */
export function drawUniqueAiPersonalities(count: number): AiPersonalityId[] {
  const pool = AI_PERSONALITY_POOL.map((p) => p.id);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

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
  const profile = getAiPersonalityById(player.aiPersonalityId);

  if (remaining < 0) {
    return { accept: false, quip: pickQuip(profile.skipQuips) };
  }

  const ownedCount = Object.values(properties).filter((p) => p.ownerId === player.id).length;
  const maxEnemyToll = getMaxOpponentToll(player.id, properties, players);
  const endgameSprint = maxRounds > 0 && maxRounds - round <= 5;
  const buyQuip = tile.type === 'hub' ? pickQuip(profile.hubQuips) : pickQuip(profile.buyQuips);

  switch (profile.id) {
    case 'aggressive_raider': {
      const reserve = endgameSprint ? 200 : 500;
      const accept = remaining >= reserve;
      return { accept, quip: accept ? buyQuip : pickQuip(profile.skipQuips) };
    }

    case 'hub_collector': {
      if (tile.type === 'hub') {
        const accept = remaining >= 300;
        return { accept, quip: accept ? pickQuip(profile.hubQuips) : pickQuip(profile.skipQuips) };
      }
      const dynamicReserve = Math.max(1500, Math.round(maxEnemyToll * 0.95));
      const midTierBonus = price >= 1800 && price <= 3300 ? 400 : 0;
      const accept = remaining >= dynamicReserve - midTierBonus || (ownedCount === 0 && remaining >= 1000);
      return { accept, quip: accept ? buyQuip : pickQuip(profile.skipQuips) };
    }

    case 'luxury_mogul': {
      if (price >= 2800) {
        const accept = remaining >= 400;
        return { accept, quip: accept ? buyQuip : pickQuip(profile.skipQuips) };
      }
      if (tile.type === 'hub') {
        const accept = remaining >= 1600;
        return { accept, quip: accept ? pickQuip(profile.hubQuips) : pickQuip(profile.skipQuips) };
      }
      if (price <= 1700 && player.cash < 13500 && !endgameSprint) {
        const accept = Math.random() < 0.4 && remaining >= 2500;
        return { accept, quip: accept ? buyQuip : pickQuip(profile.skipQuips) };
      }
      const accept = remaining >= (endgameSprint ? 800 : 2000);
      return { accept, quip: accept ? buyQuip : pickQuip(profile.skipQuips) };
    }

    case 'builder_architect': {
      // Selective on land count so it keeps ample budget to push owned cities to Level 3
      const reserve = ownedCount >= 4 ? 3200 : 1400;
      const accept = tile.type === 'city' ? remaining >= reserve : remaining >= 2400;
      return { accept, quip: accept ? buyQuip : pickQuip(profile.skipQuips) };
    }

    case 'bargain_hunter': {
      if (price <= 2200) {
        const accept = remaining >= 600;
        return { accept, quip: accept ? buyQuip : pickQuip(profile.skipQuips) };
      }
      // Expensive tier-1 metropolises: only buy if flush with cash
      const accept = remaining >= Math.max(3600, maxEnemyToll);
      return { accept, quip: accept ? buyQuip : pickQuip(profile.skipQuips) };
    }

    case 'gambler_sprinter': {
      if (endgameSprint) {
        const accept = remaining >= 150;
        return { accept, quip: accept ? buyQuip : pickQuip(profile.skipQuips) };
      }
      const boldRoll = Math.random() < 0.72;
      const accept = boldRoll ? remaining >= 350 : remaining >= 2600;
      return { accept, quip: accept ? buyQuip : pickQuip(profile.skipQuips) };
    }

    case 'miser_banker': {
      const reserve = Math.max(4200, Math.round(maxEnemyToll * 1.15));
      const accept = remaining >= reserve || (ownedCount === 0 && price <= 1800 && remaining >= 2800);
      return { accept, quip: accept ? buyQuip : pickQuip(profile.skipQuips) };
    }

    case 'steady_tycoon':
    default: {
      const reserve = Math.max(2400, Math.round(maxEnemyToll * 0.8));
      const accept =
        (ownedCount < 2 && remaining >= 1500) ||
        (price >= 2200 && remaining >= reserve - 300) ||
        remaining >= reserve;
      return { accept, quip: accept ? buyQuip : pickQuip(profile.skipQuips) };
    }
  }
}

export function evaluateAiUpgrade(ctx: AiDecisionContext): AiDecisionResult {
  const { player, tile, properties, players, round, maxRounds } = ctx;
  const buildCost = tile.buildCost ?? 0;
  const remaining = player.cash - buildCost;
  const profile = getAiPersonalityById(player.aiPersonalityId);

  if (remaining < 0) {
    return { accept: false, quip: pickQuip(profile.skipQuips) };
  }

  const maxEnemyToll = getMaxOpponentToll(player.id, properties, players);
  const endgameSprint = maxRounds > 0 && maxRounds - round <= 5;

  switch (profile.id) {
    case 'aggressive_raider': {
      const accept = remaining >= (endgameSprint ? 300 : 900);
      return { accept, quip: accept ? pickQuip(profile.upgradeQuips) : pickQuip(profile.skipQuips) };
    }

    case 'hub_collector': {
      const safeLine = Math.max(1800, Math.round(maxEnemyToll * 0.9));
      const accept = remaining >= safeLine;
      return { accept, quip: accept ? pickQuip(profile.upgradeQuips) : pickQuip(profile.skipQuips) };
    }

    case 'luxury_mogul': {
      const highValue = (tile.price ?? 0) >= 2400;
      const reserve = highValue ? 800 : 2400;
      const accept = remaining >= (endgameSprint ? 500 : reserve);
      return { accept, quip: accept ? pickQuip(profile.upgradeQuips) : pickQuip(profile.skipQuips) };
    }

    case 'builder_architect': {
      // Fanatically upgrades owned cities with minimal cash floor
      const accept = remaining >= 350;
      return { accept, quip: accept ? pickQuip(profile.upgradeQuips) : pickQuip(profile.skipQuips) };
    }

    case 'bargain_hunter': {
      const cheapBuild = buildCost <= 1100;
      const accept = remaining >= (cheapBuild ? 900 : 2600);
      return { accept, quip: accept ? pickQuip(profile.upgradeQuips) : pickQuip(profile.skipQuips) };
    }

    case 'gambler_sprinter': {
      const accept = endgameSprint ? remaining >= 100 : remaining >= 600 && Math.random() < 0.78;
      return { accept, quip: accept ? pickQuip(profile.upgradeQuips) : pickQuip(profile.skipQuips) };
    }

    case 'miser_banker': {
      const accept = remaining >= Math.max(4000, Math.round(maxEnemyToll * 1.05));
      return { accept, quip: accept ? pickQuip(profile.upgradeQuips) : pickQuip(profile.skipQuips) };
    }

    case 'steady_tycoon':
    default: {
      const accept = remaining >= Math.max(1800, Math.round(maxEnemyToll * 0.65));
      return { accept, quip: accept ? pickQuip(profile.upgradeQuips) : pickQuip(profile.skipQuips) };
    }
  }
}
