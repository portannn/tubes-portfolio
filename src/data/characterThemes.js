/**
 * Per-character color themes managed locally in code.
 * Any color fields returned by the API are ignored in favor of the palettes defined here,
 * so changing a member's theme only requires editing this file.
 */

export const DEFAULT_CHARACTER_THEME = {
  accentHex: '#e60012',
  secondaryHex: '#7a0009',
  accentRgb: '230, 0, 18',
  theme: {
    accent: '#e60012',
    deep: '#7a0009',
    bright: '#ff2b3b',
    text: '#ff5c68',
    onAccent: '#f5f5f5',
    onAccentShadow: '#0f0f0f',
    onPaper: '#d00010',
    titleShadow: '#e60012',
    rgb: '230, 0, 18',
    hatch: 'rgba(230, 0, 18, 0.30)',
  },
}

export const CHARACTER_THEMES = {
  dio: {
    accentHex: '#e60012',
    secondaryHex: '#7a0009',
    accentRgb: '230, 0, 18',
    theme: {
      accent: '#e60012',
      deep: '#7a0009',
      bright: '#ff2b3b',
      text: '#ff5c68',
      onAccent: '#f5f5f5',
      onAccentShadow: '#0f0f0f',
      onPaper: '#d00010',
      titleShadow: '#e60012',
      rgb: '230, 0, 18',
      hatch: 'rgba(230, 0, 18, 0.30)',
    },
  },
  fahmi: {
    accentHex: '#facc15',
    secondaryHex: '#854d0e',
    accentRgb: '250, 204, 21',
    theme: {
      accent: '#facc15',
      deep: '#854d0e',
      bright: '#fef08a',
      text: '#fde047',
      onAccent: '#0f0f0f',
      onAccentShadow: '#f5f5f5',
      onPaper: '#a16207',
      titleShadow: '#b88600',
      rgb: '250, 204, 21',
      hatch: 'rgba(250, 204, 21, 0.24)',
    },
  },
  triztan: {
    accentHex: '#88205c',
    secondaryHex: '#4c1034',
    accentRgb: '136, 32, 92',
    theme: {
      accent: '#88205c',
      deep: '#4c1034',
      bright: '#b53880',
      text: '#df7ab3',
      onAccent: '#f5f5f5',
      onAccentShadow: '#0f0f0f',
      onPaper: '#75184d',
      titleShadow: '#88205c',
      rgb: '136, 32, 92',
      hatch: 'rgba(176, 48, 122, 0.34)',
    },
  },
  seto: {
    accentHex: '#38bdf8',
    secondaryHex: '#0c4a6e',
    accentRgb: '56, 189, 248',
    theme: {
      accent: '#38bdf8',
      deep: '#0c4a6e',
      bright: '#7dd3fc',
      text: '#7dd3fc',
      onAccent: '#0f0f0f',
      onAccentShadow: '#f5f5f5',
      onPaper: '#0369a1',
      titleShadow: '#0284c7',
      rgb: '56, 189, 248',
      hatch: 'rgba(56, 189, 248, 0.28)',
    },
  },
}

/** Replaces any theme fields from the API with the local palette for that character. */
export function applyCharacterTheme(character) {
  const palette = CHARACTER_THEMES[character?.id] ?? DEFAULT_CHARACTER_THEME
  return {
    ...character,
    accentHex: palette.accentHex,
    secondaryHex: palette.secondaryHex,
    accentRgb: palette.accentRgb,
    theme: { ...palette.theme },
  }
}
