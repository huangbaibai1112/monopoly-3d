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

export type AnimalKind = 'panda' | 'fox' | 'rabbit' | 'shiba';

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
  /** Reserved path under public/models/ for optional external .glb replacement */
  glbPath: string;
}

export const PLAYER_PALETTES: PlayerPalette[] = [
  { id: 0, name: '蜜桃红', color: '#D87A74', accent: '#B85A54' },
  { id: 1, name: '晴空蓝', color: '#6D9EC0', accent: '#4C7C9E' },
  { id: 2, name: '抹茶绿', color: '#73A888', accent: '#528667' },
  { id: 3, name: '琥珀黄', color: '#D9AB5B', accent: '#B5873B' }
];

export const CHARACTER_PRESETS: CharacterPreset[] = [
  {
    id: 0,
    kind: 'panda',
    name: '滚滚熊猫',
    title: '国宝旅人',
    color: '#D87A74',
    accent: '#B85A54',
    glbPath: '/models/panda.glb'
  },
  {
    id: 1,
    kind: 'fox',
    name: '赤狐小侠',
    title: '轻功行者',
    color: '#6D9EC0',
    accent: '#4C7C9E',
    glbPath: '/models/fox.glb'
  },
  {
    id: 2,
    kind: 'rabbit',
    name: '玉兔团子',
    title: '月宫食客',
    color: '#73A888',
    accent: '#528667',
    glbPath: '/models/rabbit.glb'
  },
  {
    id: 3,
    kind: 'shiba',
    name: '福气金柴',
    title: '招财掌柜',
    color: '#D9AB5B',
    accent: '#B5873B',
    glbPath: '/models/shiba.glb'
  }
];
