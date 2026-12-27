export interface TeamColorOption {
  id: string;
  name: string;
  /** Primary vibrant hex for borders, swatches, and active accents */
  hex: string;
  /** Lighter accessible hex for labels/text on dark navy backgrounds */
  textHex: string;
}

export const TEAM_COLOR_PALETTE: TeamColorOption[] = [
  { id: 'green', name: 'Green', hex: '#22C55E', textHex: '#4ADE80' },
  { id: 'orange', name: 'Orange', hex: '#F97316', textHex: '#FB923C' },
  { id: 'blue', name: 'Blue', hex: '#3B82F6', textHex: '#60A5FA' },
  { id: 'red', name: 'Red', hex: '#EF4444', textHex: '#F87171' },
  { id: 'gold', name: 'Gold', hex: '#EAB308', textHex: '#FACC15' },
  { id: 'cyan', name: 'Cyan', hex: '#06B6D4', textHex: '#22D3EE' },
  { id: 'purple', name: 'Purple', hex: '#A855F7', textHex: '#C084FC' },
  { id: 'pink', name: 'Pink', hex: '#EC4899', textHex: '#F472B6' },
  { id: 'teal', name: 'Teal', hex: '#14B8A6', textHex: '#2DD4BF' },
  { id: 'lime', name: 'Lime', hex: '#84CC16', textHex: '#A3E635' },
];

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(34, 197, 94, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getTeamColorOption(hex?: string): TeamColorOption {
  if (!hex) return TEAM_COLOR_PALETTE[0];
  const lower = hex.toLowerCase();
  const found = TEAM_COLOR_PALETTE.find((c) => c.hex.toLowerCase() === lower);
  if (found) return found;
  return { id: 'custom', name: 'Custom', hex, textHex: hex };
}

/** Deterministic string hash so team names always map to a fresh, consistent color */
function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/** Pick a color from the palette that is NOT equal to excludeHex */
export function pickDistinctTeamColor(
  excludeHex?: string,
  seedText?: string
): string {
  const pool = excludeHex
    ? TEAM_COLOR_PALETTE.filter(
        (c) => c.hex.toLowerCase() !== excludeHex.toLowerCase()
      )
    : TEAM_COLOR_PALETTE;
  if (pool.length === 0) return TEAM_COLOR_PALETTE[0].hex;
  if (seedText && seedText.trim()) {
    const idx = hashString(seedText.trim().toLowerCase()) % pool.length;
    return pool[idx].hex;
  }
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx].hex;
}

/** Pick a fresh pair of distinct team colors for a new match */
export function pickMatchColorPair(matchCountSeed = 0): [string, string] {
  const len = TEAM_COLOR_PALETTE.length;
  const firstIdx = (matchCountSeed * 2) % len;
  const secondIdx = (firstIdx + 1 + (matchCountSeed % 3)) % len;
  const safeSecondIdx = secondIdx === firstIdx ? (firstIdx + 1) % len : secondIdx;
  return [TEAM_COLOR_PALETTE[firstIdx].hex, TEAM_COLOR_PALETTE[safeSecondIdx].hex];
}

/**
 * Guarantee both teams in a match ALWAYS have distinct color objects,
 * even for older saved matches created before team colors existed.
 */
export function resolveMatchTeamColors(match: {
  matchNumber?: number;
  teamA: { name: string; color?: string };
  teamB: { name: string; color?: string };
}): { teamA: TeamColorOption; teamB: TeamColorOption } {
  const colorA =
    match.teamA.color ||
    TEAM_COLOR_PALETTE[
      hashString(match.teamA.name || `A${match.matchNumber ?? 1}`) %
        TEAM_COLOR_PALETTE.length
    ].hex;

  let colorB =
    match.teamB.color ||
    pickDistinctTeamColor(colorA, match.teamB.name || `B${match.matchNumber ?? 1}`);

  if (colorA.toLowerCase() === colorB.toLowerCase()) {
    colorB = pickDistinctTeamColor(colorA, `${match.teamB.name}_alt`);
  }

  return {
    teamA: getTeamColorOption(colorA),
    teamB: getTeamColorOption(colorB),
  };
}

/**
 * Returns a clean 3-letter uppercase broadcast code for any team name:
 * - 3+ words: initials of the first 3 words (e.g. "Chennai Super Kings" -> "CSK")
 * - 1–2 words: first 3 letters of the team name (e.g. "CSK" -> "CSK", "Mumbai" -> "MUM", "Warriors" -> "WAR")
 */
export function getTeamShortCode(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, ''))
    .filter(Boolean);

  if (words.length === 0) return 'TM';
  if (words.length >= 3) {
    return (words[0][0] + words[1][0] + words[2][0]).toUpperCase();
  }
  const letters = words[0].slice(0, 3);
  if (letters.length < 3 && words.length === 2) {
    return (words[0] + words[1]).slice(0, 3).toUpperCase();
  }
  return letters.toUpperCase();
}
