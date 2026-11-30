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

export interface PlayerPalette {
  id: number;
  name: string;
  color: string;
  accent: string;
}

export const PLAYER_PALETTES: PlayerPalette[] = [
  { id: 0, name: '蜜桃红', color: '#E88B84', accent: '#C9665E' },
  { id: 1, name: '晴空蓝', color: '#7FB3D5', accent: '#558EB3' },
  { id: 2, name: '抹茶绿', color: '#8CC4A1', accent: '#609B76' },
  { id: 3, name: '奶油黄', color: '#E9C170', accent: '#C59A43' }
];
