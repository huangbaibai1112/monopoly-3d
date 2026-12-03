import type { EventCard } from './types';

export const CHANCE_CARDS: EventCard[] = [
  {
    id: 'chance_hsr',
    deck: 'chance',
    title: '复兴号高铁提速',
    description: '搭乘黄金时段复兴号一路疾驰，向前再前进 3 格！',
    stamp: '疾驰',
    badgeText: '前进 3 格',
    effect: { kind: 'move_forward', steps: 3 }
  },
  {
    id: 'chance_subsidy',
    deck: 'chance',
    title: '城市文旅补贴',
    description: '特色线路获评年度精品文旅案例，领取官方补贴 ¥1,500。',
    stamp: '文旅',
    badgeText: '+¥1,500',
    effect: { kind: 'cash', amount: 1500 }
  },
  {
    id: 'chance_merch',
    deck: 'chance',
    title: '文创冰箱贴大卖',
    description: '限定国风地标冰箱贴爆火出圈，净赚联名收益 ¥2,000！',
    stamp: '文创',
    badgeText: '+¥2,000',
    effect: { kind: 'cash', amount: 2000 }
  },
  {
    id: 'chance_hangzhou',
    deck: 'chance',
    title: '直飞西湖茶会',
    description: '受邀赴江南品龙井赏荷风，专机直达杭州（直达不领起点薪资）。',
    stamp: '江南',
    badgeText: '直达杭州',
    effect: { kind: 'teleport', targetTileId: 11 }
  },
  {
    id: 'chance_chengdu',
    deck: 'chance',
    title: '锦官城火锅邀约',
    description: '收到老友九宫格火锅局邀请，直达成都（直达不领起点薪资）。',
    stamp: '巴蜀',
    badgeText: '直达成都',
    effect: { kind: 'teleport', targetTileId: 22 }
  },
  {
    id: 'chance_holiday_boom',
    deck: 'chance',
    title: '黄金周客流暴涨',
    description: '小长假一房难求，名下每处地产额外收获文旅分红 ¥450！',
    stamp: '旺季',
    badgeText: '每产 +¥450',
    effect: { kind: 'per_property_bonus', amountPerProperty: 450 }
  },
  {
    id: 'chance_red_packet',
    deck: 'chance',
    title: '旅途打卡满星红包',
    description: '全网攻略获赞无数，每位其他存活旅人各赠礼 ¥350。',
    stamp: '红包',
    badgeText: '每人收 ¥350',
    effect: { kind: 'collect_from_others', amountEach: 350 }
  },
  {
    id: 'chance_free_upgrade',
    deck: 'chance',
    title: '非遗匠人免费翻新',
    description: '古建大师团队义务助力，免费将名下价值最高的可升级城市直升 1 级（无合适城市则获 ¥1,000 补贴）！',
    stamp: '匠心',
    badgeText: '免费升 1 级',
    effect: { kind: 'free_upgrade' }
  },
  {
    id: 'chance_porcelain',
    deck: 'chance',
    title: '景德镇青花雅拍',
    description: '旅途中淘到的手绘青花茶盏在藏家会拍出高价，喜提 ¥1,800！',
    stamp: '青花',
    badgeText: '+¥1,800',
    effect: { kind: 'cash', amount: 1800 }
  },
  {
    id: 'chance_dunhuang',
    deck: 'chance',
    title: '敦煌壁画特展受邀',
    description: '受聘担任丝路文化推广大使，获得策展礼金 ¥1,200 并顺风前行 2 格。',
    stamp: '飞天',
    badgeText: '前进 2 格',
    effect: { kind: 'move_forward', steps: 2 }
  },
  {
    id: 'chance_xiamen',
    deck: 'chance',
    title: '鼓浪屿海风音乐节',
    description: '抽中海岛音乐节贵宾席，直达浪漫海滨城市厦门（直达不领起点薪资）。',
    stamp: '暖风',
    badgeText: '直达厦门',
    effect: { kind: 'teleport', targetTileId: 14 }
  },
  {
    id: 'chance_design_award',
    deck: 'chance',
    title: '最美民宿评选夺魁',
    description: '名下旅舍口碑爆棚，再获免费建筑升级 1 级（无合适城市则获 ¥1,000 奖金）！',
    stamp: '金奖',
    badgeText: '免费升 1 级',
    effect: { kind: 'free_upgrade' }
  }
];

export const FATE_CARDS: EventCard[] = [
  {
    id: 'fate_1111',
    deck: 'fate',
    title: '双十一特产剁手',
    description: '各地伴手礼购物车一键清空，忍痛支付消费账单 ¥1,200。',
    stamp: '狂欢',
    badgeText: '-¥1,200',
    effect: { kind: 'cash', amount: -1200 }
  },
  {
    id: 'fate_traffic',
    deck: 'fate',
    title: '黄金周高速缓行',
    description: '景区高速大排长龙，原地休整 1 回合（休整期间名下地产免收过路费）。',
    stamp: '缓行',
    badgeText: '休整 1 回合',
    effect: { kind: 'rest', turns: 1 }
  },
  {
    id: 'fate_night_market',
    deck: 'fate',
    title: '夜市豪爽请客',
    description: '在特色夜市承包整条街的烧烤与冰粉，花费 ¥800。',
    stamp: '夜市',
    badgeText: '-¥800',
    effect: { kind: 'cash', amount: -800 }
  },
  {
    id: 'fate_backtrack',
    deck: 'fate',
    title: '忘带盖章本折返',
    description: '折返寻找遗落的景区纪念章本，向后退 2 格（后退不领起点薪资）。',
    stamp: '折返',
    badgeText: '后退 2 格',
    effect: { kind: 'move_backward', steps: 2 }
  },
  {
    id: 'fate_lhasa',
    deck: 'fate',
    title: '雪域高原之约',
    description: '偶遇川藏自驾车队同行，直达拉萨（直达不领起点薪资）。',
    stamp: '雪域',
    badgeText: '直达拉萨',
    effect: { kind: 'teleport', targetTileId: 25 }
  },
  {
    id: 'fate_charity',
    deck: 'fate',
    title: '古建修缮公益捐助',
    description: '慷慨支持地方非遗与古建筑修缮，捐出 ¥1,000。',
    stamp: '古建',
    badgeText: '-¥1,000',
    effect: { kind: 'cash', amount: -1000 }
  },
  {
    id: 'fate_old_friend',
    deck: 'fate',
    title: '驿站偶遇故交',
    description: '老同学分享珍藏旅途攻略并结清旧账，意外入账 ¥1,100！',
    stamp: '故交',
    badgeText: '+¥1,100',
    effect: { kind: 'cash', amount: 1100 }
  },
  {
    id: 'fate_treat_all',
    deck: 'fate',
    title: '全员团建早茶局',
    description: '难得全国旅伴齐聚一堂，给每位其他存活旅人各发茶歇礼金 ¥300。',
    stamp: '早茶',
    badgeText: '每人付 ¥300',
    effect: { kind: 'pay_each_other', amountEach: 300 }
  },
  {
    id: 'fate_rain_delay',
    deck: 'fate',
    title: '江南梅雨改签',
    description: '突遇阵雨改签高铁并入住茶室避雨，支出 ¥650。',
    stamp: '烟雨',
    badgeText: '-¥650',
    effect: { kind: 'cash', amount: -650 }
  },
  {
    id: 'fate_xian',
    deck: 'fate',
    title: '长安夜游迷路',
    description: '沉浸在大唐不夜城流连忘返，直接传送至古都西安（直达不领起点薪资）。',
    stamp: '长安',
    badgeText: '直达西安',
    effect: { kind: 'teleport', targetTileId: 19 }
  },
  {
    id: 'fate_camera_back',
    deck: 'fate',
    title: '补拍日落晚霞',
    description: '为了不错过绝美夕阳回头取景，向后退 3 格（后退不领起点薪资）。',
    stamp: '晚霞',
    badgeText: '后退 3 格',
    effect: { kind: 'move_backward', steps: 3 }
  },
  {
    id: 'fate_tea_windfall',
    deck: 'fate',
    title: '旅途集章抽中锦鲤',
    description: '集齐五城文旅印章触发隐藏锦鲤礼遇，收获惊喜现金 ¥1,400！',
    stamp: '锦鲤',
    badgeText: '+¥1,400',
    effect: { kind: 'cash', amount: 1400 }
  }
];

let chanceBag: EventCard[] = [];
let fateBag: EventCard[] = [];

function shuffleCards(cards: EventCard[]): EventCard[] {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function resetEventDecks(): void {
  chanceBag = shuffleCards(CHANCE_CARDS);
  fateBag = shuffleCards(FATE_CARDS);
}

/**
 * Draws the next card from a bag-shuffled 12-card deck so players never see
 * back-to-back duplicate event cards within a cycle.
 */
export function drawEventCard(deck: 'chance' | 'fate'): EventCard {
  if (deck === 'chance') {
    if (chanceBag.length === 0) chanceBag = shuffleCards(CHANCE_CARDS);
    return chanceBag.pop()!;
  }
  if (fateBag.length === 0) fateBag = shuffleCards(FATE_CARDS);
  return fateBag.pop()!;
}
