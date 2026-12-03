import { drawUniqueAiPersonalities } from './aiProfiles';
import {
  CHARACTER_PRESETS,
  type GameLogEntry,
  type PlayerState,
  type PropertyState
} from './types';

const SAVE_STORAGE_KEY = 'monopoly3d_save_v1';

export interface SavedGameRecord {
  version: 1;
  savedAt: number;
  round: number;
  maxRounds: number;
  activePlayerId: number;
  actedThisRound: number[];
  players: PlayerState[];
  properties: Record<number, PropertyState>;
  logs: GameLogEntry[];
  lastDice: number | null;
}

export function saveGameRecord(record: SavedGameRecord): void {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage quota or private-browsing write failures
  }
}

export function loadGameRecord(): SavedGameRecord | null {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedGameRecord>;
    if (
      parsed.version !== 1 ||
      !Array.isArray(parsed.players) ||
      parsed.players.length === 0 ||
      typeof parsed.round !== 'number' ||
      typeof parsed.maxRounds !== 'number' ||
      typeof parsed.activePlayerId !== 'number' ||
      !parsed.properties
    ) {
      return null;
    }

    const validKinds = new Set(CHARACTER_PRESETS.map((c) => c.kind));
    const fallbackPersonalities = drawUniqueAiPersonalities(parsed.players.length);
    let aiIdx = 0;

    const normalizedPlayers: PlayerState[] = parsed.players.map((p, idx) => {
      const basePreset = validKinds.has(p.preset?.kind)
        ? CHARACTER_PRESETS.find((c) => c.kind === p.preset.kind) ?? CHARACTER_PRESETS[idx % 4]
        : CHARACTER_PRESETS[idx % 4];
      const aiPersonalityId =
        p.control === 'ai' ? (p.aiPersonalityId ?? fallbackPersonalities[aiIdx++]) : undefined;
      return {
        ...p,
        preset: { ...basePreset, id: p.id },
        aiPersonalityId
      };
    });

    const normalizedLastDice = typeof parsed.lastDice === 'number' ? parsed.lastDice : null;
    return {
      ...(parsed as SavedGameRecord),
      players: normalizedPlayers,
      lastDice: normalizedLastDice
    };
  } catch {
    return null;
  }
}

export function clearGameRecord(): void {
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
