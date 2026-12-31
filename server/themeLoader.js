import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_THEME_ID = 'techo-cream';

export function loadAvailableThemes(rootDir) {
  const themesDir = path.join(rootDir, 'themes');
  const map = new Map();

  if (fs.existsSync(themesDir)) {
    for (const entry of fs.readdirSync(themesDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const themeFile = path.join(themesDir, entry.name, 'theme.json');
      if (!fs.existsSync(themeFile)) continue;
      try {
        const parsed = JSON.parse(fs.readFileSync(themeFile, 'utf8'));
        const id = String(parsed.id || entry.name);
        map.set(id, { ...parsed, id });
      } catch (err) {
        console.warn(`[theme] failed to parse ${themeFile}:`, err.message);
      }
    }
  }

  // Optional custom theme JSON outside themes/
  if (process.env.THEME_PATH) {
    const customPath = path.isAbsolute(process.env.THEME_PATH)
      ? process.env.THEME_PATH
      : path.resolve(rootDir, process.env.THEME_PATH);
    if (fs.existsSync(customPath)) {
      const parsed = JSON.parse(fs.readFileSync(customPath, 'utf8'));
      const id = String(parsed.id || 'custom');
      map.set(id, { ...parsed, id });
    }
  }

  return map;
}

export function resolveTheme(themesMap, preferredId) {
  if (preferredId && themesMap.has(preferredId)) return themesMap.get(preferredId);
  if (themesMap.has(DEFAULT_THEME_ID)) return themesMap.get(DEFAULT_THEME_ID);
  const first = themesMap.values().next().value;
  return first || { id: 'fallback', name: 'Default', colors: {} };
}
