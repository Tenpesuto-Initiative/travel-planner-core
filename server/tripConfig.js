import fs from 'node:fs';
import path from 'node:path';
import { loadAvailableThemes, DEFAULT_THEME_ID } from './themeLoader.js';

function readJsonFile(filePath, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`找不到 ${label}：${filePath}`);
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function loadTripPack(rootDir) {
  const tripDirEnv = process.env.TRIP_DIR || './trips/demo-island';
  const tripDir = path.isAbsolute(tripDirEnv) ? tripDirEnv : path.resolve(rootDir, tripDirEnv);

  const tripConfig = readJsonFile(path.join(tripDir, 'trip.config.json'), 'trip.config.json');
  const mapConfig = readJsonFile(path.join(tripDir, 'map.config.json'), 'map.config.json');
  const seed = readJsonFile(path.join(tripDir, 'seed.json'), 'seed.json');

  const tripId = String(tripConfig.tripId || path.basename(tripDir)).replace(/[^a-zA-Z0-9_-]/g, '_');
  const days = Array.isArray(tripConfig.days) && tripConfig.days.length
    ? tripConfig.days
    : [
        { key: 'day1', short: 'Day 1', title: 'Day 1', accent: '#3B6E8C' },
        { key: 'day2', short: 'Day 2', title: 'Day 2', accent: '#5F8575' },
        { key: 'day3', short: 'Day 3', title: 'Day 3', accent: '#D4725B' },
      ];

  const rawMethod = String(process.env.MAPS_SYNC_METHOD || tripConfig.mapsSync?.method || 'manual').trim();
  const syncMethod = ['server_script', 'ai_agent', 'manual'].includes(rawMethod) ? rawMethod : 'manual';
  const rawInterval = process.env.MAPS_SYNC_INTERVAL_MINUTES ?? tripConfig.mapsSync?.intervalMinutes ?? 0;
  const intervalMinutes = Number.isFinite(Number(rawInterval)) ? Math.max(0, Math.floor(Number(rawInterval))) : 0;
  const syncEnabled = process.env.MAPS_SYNC_ENABLED !== undefined
    ? process.env.MAPS_SYNC_ENABLED === 'true'
    : Boolean(tripConfig.mapsSync?.enabled ?? (syncMethod === 'server_script' && intervalMinutes > 0));

  const themesMap = loadAvailableThemes(rootDir);
  const defaultThemeId = String(process.env.THEME_ID || tripConfig.theme || DEFAULT_THEME_ID);

  const normalizedConfig = {
    tripId,
    themeId: themesMap.has(defaultThemeId) ? defaultThemeId : DEFAULT_THEME_ID,
    tripTitle: String(tripConfig.tripTitle || '旅計画'),
    tripSubtitle: String(tripConfig.tripSubtitle || ''),
    heroEmoji: String(tripConfig.heroEmoji || '✈️'),
    badgeText: String(tripConfig.badgeText || tripId),
    searchSuffix: String(tripConfig.searchSuffix || ''),
    mapsListUrl: String(process.env.MAPS_LIST_URL || tripConfig.mapsListUrl || ''),
    mapsSync: {
      enabled: syncEnabled,
      method: syncMethod,
      intervalMinutes,
      runOnStartup: Boolean(tripConfig.mapsSync?.runOnStartup ?? false),
    },
    mapHeading: String(tripConfig.mapHeading || '🗺️ 比例地圖（點擊圓點睇詳情）'),
    mapSubtitle: String(tripConfig.mapSubtitle || '依經緯度比例標示已選與候選地點'),
    mapLegendNote: String(tripConfig.mapLegendNote || ''),
    eventsHeading: String(tripConfig.eventsHeading || '🎉 特別活動・展覽・季節情報'),
    eventsSubtitle: String(tripConfig.eventsSubtitle || '收集限定活動與節慶，可直接連去相關 POI 或加入行程。'),
    regionLinks: {
      restaurantSearchBase: tripConfig.regionLinks?.restaurantSearchBase || '',
      hotelAreaPrefix: tripConfig.regionLinks?.hotelAreaPrefix || '',
      jalanUrl: tripConfig.regionLinks?.jalanUrl || '',
    },
    days,
    defaultCoords: tripConfig.defaultCoords || { lat: 26.32, lng: 127.76 },
    areaCoords: Array.isArray(tripConfig.areaCoords) ? tripConfig.areaCoords : [],
    validBounds: tripConfig.validBounds || mapConfig.bounds || { minLat: -90, maxLat: 90, minLng: -180, maxLng: 180 },
  };

  const normalizedSeed = {
    schemaVersion: seed.schemaVersion || 2,
    tripTitle: normalizedConfig.tripTitle,
    tripSubtitle: normalizedConfig.tripSubtitle,
    mapsListUrl: normalizedConfig.mapsListUrl,
    buddies: Array.isArray(seed.buddies) && seed.buddies.length ? seed.buddies : [
      { id: 'A', name: 'Buddy A', color: '#3B6E8C' },
      { id: 'B', name: 'Buddy B', color: '#5F8575' },
    ],
    pois: Array.isArray(seed.pois) ? seed.pois : [],
    itinerary: seed.itinerary && typeof seed.itinerary === 'object' ? seed.itinerary : { unscheduled: [] },
    events: Array.isArray(seed.events) ? seed.events : [],
    posts: Array.isArray(seed.posts) ? seed.posts : [],
    bookings: Array.isArray(seed.bookings) ? seed.bookings : [],
    polls: Array.isArray(seed.polls) ? seed.polls : [],
    todos: Array.isArray(seed.todos) ? seed.todos : [],
  };

  return { tripDir, tripConfig: normalizedConfig, mapConfig, seedData: normalizedSeed, themesMap };
}
