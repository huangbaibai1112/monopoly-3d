import type { EventCard } from './types';

export const CHANCE_CARDS: EventCard[] = [
  {
    id: 'chance_hsr',
    deck: 'chance',
    title: '高铁提速',
    description: '搭乘复兴号一路疾驰，向前再前进 3 格！',
    effect: { kind: 'move_forward', steps: 3 }
  },
  {
    id: 'chance_subsidy',
    deck: 'chance',
    title: '文旅补贴',
    description: '特色城市推广获评优秀案例，领取文旅补贴 ¥1,500。',
    effect: { kind: 'cash', amount: 1500 }
  },
  {
    id: 'chance_merch',
    deck: 'chance',
    title: '文创联名大卖',
    description: '限定国风冰箱贴火出圈，净赚收益 ¥2,000！',
    effect: { kind: 'cash', amount: 2000 }
  },
  {
    id: 'chance_hangzhou',
    deck: 'chance',
    title: '直飞西湖赏景',
    description: '受邀参加江南茶会，专机直达杭州（直达传送不领起点薪资）。',
    effect: { kind: 'teleport', targetTileId: 11 }
  },
  {
    id: 'chance_chengdu',
    deck: 'chance',
    title: '锦官城寻味',
    description: '收到老友火锅邀约，直达成都（直达传送不领起点薪资）。',
    effect: { kind: 'teleport', targetTileId: 22 }
  },
  {
    id: 'chance_holiday_boom',
    deck: 'chance',
    title: '黄金周客流暴涨',
    description: '小长假一房难求，名下每处地产额外收获分红 ¥450！',
    effect: { kind: 'per_property_bonus', amountPerProperty: 450 }
  },
  {
    id: 'chance_red_packet',
    deck: 'chance',
    title: '旅途好运红包',
    description: '组队打卡满星好评，每位其他存活旅人各赠礼 ¥350。',
    effect: { kind: 'collect_from_others', amountEach: 350 }
  }
];

export const FATE_CARDS: EventCard[] = [
  {
    id: 'fate_1111',
    deck: 'fate',
    title: '双十一剁手',
    description: '特产购物车一键清空，忍痛支付消费账单 ¥1,200。',
    effect: { kind: 'cash', amount: -1200 }
  },
  {
    id: 'fate_traffic',
    deck: 'fate',
    title: '节假日高速堵车',
    description: '景区路段大排长龙，原地休整 1 回合（休整期间免收过路费）。',
    effect: { kind: 'rest', turns: 1 }
  },
  {
    id: 'fate_night_market',
    deck: 'fate',
    title: '夜市豪爽请客',
    description: '在特色夜市请大家品尝小吃，花费 ¥800。',
    effect: { kind: 'cash', amount: -800 }
  },
  {
    id: 'fate_backtrack',
    deck: 'fate',
    title: '忘带纪念章折返',
    description: '折返寻找遗落的盖章本，向后退 2 格（后退不领起点薪资）。',
    effect: { kind: 'move_backward', steps: 2 }
  },
  {
    id: 'fate_lhasa',
    deck: 'fate',
    title: '雪域高原之约',
    description: '偶遇自驾车队同行，直达拉萨（直达传送不领起点薪资）。',
    effect: { kind: 'teleport', targetTileId: 25 }
  },
  {
    id: 'fate_charity',
    deck: 'fate',
    title: '古建修缮捐赠',
    description: '慷慨支持地方非遗与古建筑修缮，捐出 ¥1,000。',
    effect: { kind: 'cash', amount: -1000 }
  },
  {
    id: 'fate_old_friend',
    deck: 'fate',
    title: '驿站偶遇故交',
    description: '获赠旅途攻略与合作分成，意外入账 ¥1,100！',
    effect: { kind: 'cash', amount: 1100 }
  }
];

export function drawEventCard(deck: 'chance' | 'fate'): EventCard {
  const pool = deck === 'chance' ? CHANCE_CARDS : FATE_CARDS;
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx];
}
