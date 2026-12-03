export type TileType = 'start' | 'city' | 'hub' | 'chance' | 'fate' | 'rest';

export type BoardSide = 'south' | 'west' | 'north' | 'east';

export type HubIconKind = 'airport' | 'rail';

export interface TileData {
  id: number;
  name: string;
  subtitle: string;
  type: TileType;
  side: BoardSide;
  isCorner: boolean;
  /** Morandi / macaron accent color (hex string) */
  accentColor: string;
  /** Lighter tint for subtle badge/fill highlights */
  softColor: string;
  /** Region group ID for cities (e.g. 'northeast', 'jiangnan') */
  regionId?: string;
  regionName?: string;
  /** Purchase price in RMB (city / hub) */
  price?: number;
  /** Upgrade cost per building level (city) */
  buildCost?: number;
  /** Tolls for level 0 (land only), level 1, level 2, level 3 (landmark hotel) */
  tolls?: [number, number, number, number];
  /** Hub icon kind for transport hubs */
  hubIcon?: HubIconKind;
  /** Short flavor description shown in inspection card */
  description: string;
}

export type AnimalKind = 'bunny' | 'crocodile' | 'puppy' | 'tiger';

export type AiPersonalityId =
  | 'steady_tycoon'
  | 'aggressive_raider'
  | 'hub_collector'
  | 'luxury_mogul'
  | 'builder_architect'
  | 'bargain_hunter'
  | 'gambler_sprinter'
  | 'miser_banker';

export interface PlayerPalette {
  id: number;
  name: string;
  color: string;
  accent: string;
}

export interface CharacterPreset {
  id: number;
  kind: AnimalKind;
  name: string;
  title: string;
  color: string;
  accent: string;
  /** Path under public/models/ for external 3D .glb figurine */
  glbPath: string;
  /** Optional Y-axis rotation offset (radians) to align model front with +Z */
  modelYawOffset?: number;
}

export const PLAYER_PALETTES: PlayerPalette[] = [
  { id: 0, name: '蜜桃红', color: '#D87A74', accent: '#B85A54' },
  { id: 1, name: '青玉绿', color: '#67A688', accent: '#498468' },
  { id: 2, name: '晴空蓝', color: '#6D9EC0', accent: '#4C7C9E' },
  { id: 3, name: '琥珀金', color: '#D9A44E', accent: '#B37E2E' }
];

export const CHARACTER_PRESETS: CharacterPreset[] = [
  {
    id: 0,
    kind: 'bunny',
    name: '团子萌兔',
    title: '月宫旅人',
    color: '#D87A74',
    accent: '#B85A54',
    glbPath: '/models/bunny.glb',
    modelYawOffset: 0
  },
  {
    id: 1,
    kind: 'crocodile',
    name: '元气小鳄',
    title: '江河行者',
    color: '#67A688',
    accent: '#498468',
    glbPath: '/models/crocodile.glb',
    modelYawOffset: 0
  },
  {
    id: 2,
    kind: 'puppy',
    name: '福气萌犬',
    title: '招财旅伴',
    color: '#6D9EC0',
    accent: '#4C7C9E',
    glbPath: '/models/puppy.glb',
    modelYawOffset: 0
  },
  {
    id: 3,
    kind: 'tiger',
    name: '威风小虎',
    title: '山林大亨',
    color: '#D9A44E',
    accent: '#B37E2E',
    glbPath: '/models/tiger.glb',
    modelYawOffset: 0
  }
];

export type PlayerControlType = 'human' | 'ai';

export interface PlayerState {
  id: number;
  preset: CharacterPreset;
  control: PlayerControlType;
  /** Randomly drawn unique AI personality assigned per match for AI-controlled players */
  aiPersonalityId?: AiPersonalityId;
  cash: number;
  tileId: number;
  restTurns: number;
  bankrupt: boolean;
}

export interface PropertyState {
  tileId: number;
  ownerId: number | null;
  /** 0 = land only (with flag), 1 = cottage, 2 = villa, 3 = landmark hotel */
  level: 0 | 1 | 2 | 3;
}

export type EventCardEffect =
  | { kind: 'cash'; amount: number }
  | { kind: 'move_forward'; steps: number }
  | { kind: 'move_backward'; steps: number }
  | { kind: 'teleport'; targetTileId: number }
  | { kind: 'rest'; turns: number }
  | { kind: 'per_property_bonus'; amountPerProperty: number }
  | { kind: 'collect_from_others'; amountEach: number }
  | { kind: 'pay_each_other'; amountEach: number }
  | { kind: 'free_upgrade' };

export interface EventCard {
  id: string;
  deck: 'chance' | 'fate';
  title: string;
  description: string;
  /** Two-character Chinese postcard seal text (e.g. '疾驰', '文旅') */
  stamp: string;
  /** Crisp summary pill text shown on the postcard front (e.g. '+¥2,000', '免费升 1 级') */
  badgeText: string;
  effect: EventCardEffect;
}

export interface GameLogEntry {
  id: number;
  round: number;
  text: string;
  accentColor?: string;
}

export interface PlayerConfigInput {
  presetId: number;
  control: PlayerControlType;
}

export interface GameConfig {
  players: PlayerConfigInput[];
  maxRounds: number;
  startingCash: number;
}

export type TurnPhase =
  | 'waiting_roll'
  | 'rolling'
  | 'moving'
  | 'resolving'
  | 'awaiting_decision'
  | 'game_over';

export interface PendingDecision {
  kind: 'buy' | 'upgrade';
  playerId: number;
  tile: TileData;
  cost: number;
  nextLevel?: 1 | 2 | 3;
}

export interface PlayerRankingEntry {
  player: PlayerState;
  propertyCount: number;
  propertyValue: number;
  totalAssets: number;
  rank: number;
  /** Optional fun superlative award title earned in the match */
  awardTag?: string;
}

export interface GameSnapshot {
  round: number;
  maxRounds: number;
  activePlayerId: number;
  phase: TurnPhase;
  players: PlayerState[];
  properties: Record<number, PropertyState>;
  logs: GameLogEntry[];
  lastDice: number | null;
  rankings: PlayerRankingEntry[] | null;
}
