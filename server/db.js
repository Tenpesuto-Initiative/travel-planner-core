import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { resolveTheme } from './themeLoader.js';

function nowIso() {
  return new Date().toISOString();
}

function formatShortDate() {
  const d = new Date();
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function safeJsonParse(str, fallback) {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch {
    return fallback;
  }
}

export function guessCoordsByArea(area = '', tripConfig = {}) {
  const text = String(area || '');
  const table = Array.isArray(tripConfig.areaCoords) ? tripConfig.areaCoords : [];
  for (const entry of table) {
    const kws = Array.isArray(entry.keywords) ? entry.keywords : [];
    if (kws.some((kw) => kw && text.includes(kw))) {
      return { lat: Number(entry.lat), lng: Number(entry.lng) };
    }
  }
  const fallback = tripConfig.defaultCoords || { lat: 0, lng: 0 };
  return { lat: Number(fallback.lat), lng: Number(fallback.lng) };
}

export function createDatabase(dbPath, { tripConfig, mapConfig, seedData, themesMap = new Map() }) {
  const resolved = path.resolve(dbPath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  const db = new DatabaseSync(resolved);

  const dayKeys = (tripConfig.days || []).map((d) => d.key);

  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS pois (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS itinerary (
      day_key TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS polls (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS todos (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sync_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source TEXT NOT NULL,
      status TEXT NOT NULL,
      summary TEXT NOT NULL,
      added_count INTEGER NOT NULL DEFAULT 0,
      details TEXT,
      created_at TEXT NOT NULL
    );
  `);

  function setMeta(key, value) {
    db.prepare(`
      INSERT INTO meta (key, value, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
    `).run(key, JSON.stringify(value), nowIso());
  }

  function getMeta(key, fallback = null) {
    const row = db.prepare('SELECT value FROM meta WHERE key = ?').get(key);
    return row ? safeJsonParse(row.value, fallback) : fallback;
  }

  function touchUpdatedAt() {
    setMeta('updatedAt', nowIso());
  }

  function getPublicConfig() {
    const activeThemeId = getMeta('themeId', tripConfig.themeId);
    const activeTheme = resolveTheme(themesMap, activeThemeId);
    const availableThemes = Array.from(themesMap.values()).map((t) => ({
      id: t.id,
      name: t.name || t.id,
      description: t.description || '',
    }));
    return {
      tripId: tripConfig.tripId,
      themeId: activeTheme.id,
      theme: activeTheme,
      availableThemes,
      tripTitle: getMeta('tripTitle', tripConfig.tripTitle),
      tripSubtitle: getMeta('tripSubtitle', tripConfig.tripSubtitle),
      heroEmoji: tripConfig.heroEmoji,
      badgeText: tripConfig.badgeText,
      searchSuffix: tripConfig.searchSuffix,
      mapHeading: tripConfig.mapHeading,
      mapSubtitle: tripConfig.mapSubtitle,
      mapLegendNote: tripConfig.mapLegendNote,
      eventsHeading: tripConfig.eventsHeading,
      eventsSubtitle: tripConfig.eventsSubtitle,
      regionLinks: tripConfig.regionLinks,
      days: tripConfig.days,
      mapsListUrl: getMeta('mapsListUrl', tripConfig.mapsListUrl),
      mapsSync: tripConfig.mapsSync,
      buddies: getMeta('buddies', seedData.buddies),
      updatedAt: getMeta('updatedAt', nowIso()),
      mapConfig,
    };
  }

  function updateMeta(patch = {}) {
    if (typeof patch.tripTitle === 'string' && patch.tripTitle.trim()) {
      setMeta('tripTitle', patch.tripTitle.trim());
    }
    if (typeof patch.tripSubtitle === 'string') {
      setMeta('tripSubtitle', patch.tripSubtitle.trim());
    }
    if (typeof patch.themeId === 'string' && themesMap.has(patch.themeId.trim())) {
      setMeta('themeId', patch.themeId.trim());
    }
    if (typeof patch.mapsListUrl === 'string' && patch.mapsListUrl.trim()) {
      setMeta('mapsListUrl', patch.mapsListUrl.trim());
    }
    if (Array.isArray(patch.buddies) && patch.buddies.length > 0) {
      const cleaned = patch.buddies.map((b, idx) => ({
        id: String(b.id || ['A', 'B', 'C', 'D', 'E'][idx] || `B${idx + 1}`),
        name: String(b.name || b.id || `Buddy ${idx + 1}`).trim(),
        color: String(b.color || '#3B6E8C'),
      }));
      setMeta('buddies', cleaned);
    }
    touchUpdatedAt();
    return getPublicConfig();
  }

  function getAllRows(table) {
    return db
      .prepare(`SELECT id, data FROM ${table} ORDER BY sort_order ASC, rowid ASC`)
      .all()
      .map((r) => safeJsonParse(r.data, { id: r.id }));
  }

  function getItinerary() {
    const rows = db.prepare('SELECT day_key, data FROM itinerary').all();
    const map = {};
    for (const r of rows) {
      map[r.day_key] = safeJsonParse(r.data, null);
    }
    const result = {
      unscheduled: Array.isArray(map.unscheduled) ? map.unscheduled : [],
    };
    for (const d of dayKeys) {
      const val = map[d];
      if (Array.isArray(val)) {
        result[d] = {
          am: val[0] ? [val[0]] : [],
          pm: val[1] ? [val[1]] : [],
          nearby: val.slice(2),
        };
      } else {
        result[d] = {
          am: Array.isArray(val?.am) ? val.am : [],
          pm: Array.isArray(val?.pm) ? val.pm : [],
          nearby: Array.isArray(val?.nearby) ? val.nearby : [],
        };
      }
    }
    return result;
  }

  function saveItinerary(itin) {
    const upsert = db.prepare(`
      INSERT INTO itinerary (day_key, data, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(day_key) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at
    `);
    const ts = nowIso();
    upsert.run('unscheduled', JSON.stringify(Array.isArray(itin.unscheduled) ? itin.unscheduled : []), ts);
    for (const d of dayKeys) {
      const val = itin[d];
      const normalized = Array.isArray(val)
        ? { am: val[0] ? [val[0]] : [], pm: val[1] ? [val[1]] : [], nearby: val.slice(2) }
        : {
            am: Array.isArray(val?.am) ? val.am : [],
            pm: Array.isArray(val?.pm) ? val.pm : [],
            nearby: Array.isArray(val?.nearby) ? val.nearby : [],
          };
      upsert.run(d, JSON.stringify(normalized), ts);
    }
    touchUpdatedAt();
  }

  function getSyncLogs(limit = 20) {
    return db
      .prepare('SELECT id, source, status, summary, added_count, details, created_at FROM sync_logs ORDER BY id DESC LIMIT ?')
      .all(limit)
      .map((r) => ({
        id: r.id,
        source: r.source,
        status: r.status,
        summary: r.summary,
        addedCount: r.added_count,
        details: safeJsonParse(r.details, null),
        createdAt: r.created_at,
      }));
  }

  function addSyncLog({ source, status, summary, addedCount = 0, details = null }) {
    db.prepare(
      'INSERT INTO sync_logs (source, status, summary, added_count, details, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(source, status, summary, addedCount, details ? JSON.stringify(details) : null, nowIso());
  }

  function exportSnapshot() {
    const cfg = getPublicConfig();
    return {
      schemaVersion: 2,
      tripId: tripConfig.tripId,
      updatedAt: cfg.updatedAt,
      tripTitle: cfg.tripTitle,
      tripSubtitle: cfg.tripSubtitle,
      mapsListUrl: cfg.mapsListUrl,
      buddies: cfg.buddies,
      pois: getAllRows('pois'),
      itinerary: getItinerary(),
      events: getAllRows('events'),
      posts: getAllRows('posts'),
      bookings: getAllRows('bookings'),
      polls: getAllRows('polls'),
      todos: getAllRows('todos'),
    };
  }

  function upsertRow(table, id, data, sortOrder = 0) {
    db.prepare(`
      INSERT INTO ${table} (id, data, sort_order, updated_at) VALUES (?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET data = excluded.data, sort_order = excluded.sort_order, updated_at = excluded.updated_at
    `).run(id, JSON.stringify(data), sortOrder, nowIso());
  }

  function getRow(table, id) {
    const row = db.prepare(`SELECT data, sort_order FROM ${table} WHERE id = ?`).get(id);
    if (!row) return null;
    return { data: safeJsonParse(row.data, null), sortOrder: row.sort_order };
  }

  function deleteRow(table, id) {
    const info = db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
    if (info.changes > 0) touchUpdatedAt();
    return info.changes > 0;
  }

  function nextMinSortOrder(table) {
    const row = db.prepare(`SELECT MIN(sort_order) AS min_s FROM ${table}`).get();
    return row && typeof row.min_s === 'number' ? row.min_s - 1 : 0;
  }

  function normalizePoi(input, existing = null) {
    const area = String(input.area ?? existing?.area ?? '').trim() || tripConfig.tripTitle;
    const guessed = guessCoordsByArea(area, tripConfig);
    const lat = Number.isFinite(Number(input.lat)) ? Number(input.lat) : (existing?.lat ?? guessed.lat);
    const lng = Number.isFinite(Number(input.lng)) ? Number(input.lng) : (existing?.lng ?? guessed.lng);
    const comments = Array.isArray(input.comments)
      ? input.comments.map((c, i) => ({
          id: String(c.id || `cm_${Date.now()}_${i}`),
          buddy: String(c.buddy || 'A'),
          text: String(c.text || '').trim(),
          time: String(c.time || formatShortDate()),
        })).filter((c) => c.text)
      : (existing?.comments || []);

    return {
      id: String(input.id || existing?.id || `poi_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
      name: String(input.name ?? existing?.name ?? '').trim(),
      category: ['景點', '餐廳', '酒店'].includes(input.category) ? input.category : (existing?.category || '景點'),
      area,
      lat,
      lng,
      hours: String(input.hours ?? existing?.hours ?? '待補').trim(),
      closed: String(input.closed ?? existing?.closed ?? '待查').trim(),
      fromMaps: Boolean(input.fromMaps ?? existing?.fromMaps ?? false),
      mapsUrl: String(input.mapsUrl ?? existing?.mapsUrl ?? '').trim(),
      specialLinks: {
        ...(existing?.specialLinks || {}),
        ...(input.specialLinks && typeof input.specialLinks === 'object' ? input.specialLinks : {}),
      },
      desc: String(input.desc ?? existing?.desc ?? '').trim(),
      votes: input.votes && typeof input.votes === 'object'
        ? { ...(existing?.votes || {}), ...input.votes }
        : (existing?.votes || {}),
      comments,
    };
  }

  function createPoi(input, { prepend = true } = {}) {
    const poi = normalizePoi(input, null);
    if (!poi.name) throw new Error('POI 名稱不能為空');
    const sortOrder = prepend ? nextMinSortOrder('pois') : Date.now();
    upsertRow('pois', poi.id, poi, sortOrder);
    touchUpdatedAt();
    return poi;
  }

  function updatePoi(id, patch) {
    const found = getRow('pois', id);
    if (!found) return null;
    const updated = normalizePoi(
      {
        ...found.data,
        ...patch,
        id,
        votes: patch.votes !== undefined ? patch.votes : found.data.votes,
        comments: patch.comments !== undefined ? patch.comments : found.data.comments,
        specialLinks: patch.specialLinks !== undefined
          ? { ...(found.data.specialLinks || {}), ...patch.specialLinks }
          : found.data.specialLinks,
      },
      found.data
    );
    upsertRow('pois', id, updated, found.sortOrder);
    touchUpdatedAt();
    return updated;
  }

  function deletePoi(id) {
    const ok = deleteRow('pois', id);
    if (!ok) return false;
    const itin = getItinerary();
    itin.unscheduled = itin.unscheduled.filter((x) => x !== id);
    for (const d of dayKeys) {
      itin[d].am = itin[d].am.filter((x) => x !== id);
      itin[d].pm = itin[d].pm.filter((x) => x !== id);
      itin[d].nearby = itin[d].nearby.filter((x) => x !== id);
    }
    saveItinerary(itin);
    return true;
  }

  function togglePoiVote(id, buddyId, vote) {
    const found = getRow('pois', id);
    if (!found) return null;
    const poi = found.data;
    if (!poi.votes || typeof poi.votes !== 'object') poi.votes = {};
    if (!vote || poi.votes[buddyId] === vote) {
      delete poi.votes[buddyId];
    } else if (['love', 'ok', 'skip'].includes(vote)) {
      poi.votes[buddyId] = vote;
    }
    upsertRow('pois', id, poi, found.sortOrder);
    touchUpdatedAt();
    return poi;
  }

  function addPoiComment(id, buddyId, text) {
    const found = getRow('pois', id);
    if (!found) return null;
    const cleanText = String(text || '').trim();
    if (!cleanText) throw new Error('留言內容不能為空');
    const poi = found.data;
    if (!Array.isArray(poi.comments)) poi.comments = [];
    const comment = {
      id: `cm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      buddy: String(buddyId),
      text: cleanText,
      time: formatShortDate(),
    };
    poi.comments.push(comment);
    upsertRow('pois', id, poi, found.sortOrder);
    touchUpdatedAt();
    return { poi, comment };
  }

  function deletePoiComment(poiId, commentRef, buddyId) {
    const found = getRow('pois', poiId);
    if (!found) return null;
    const poi = found.data;
    if (!Array.isArray(poi.comments)) return poi;
    const idx = poi.comments.findIndex((c, i) => String(c.id) === String(commentRef) || String(i) === String(commentRef));
    if (idx === -1) return poi;
    if (poi.comments[idx].buddy !== buddyId) {
      throw new Error('只可以刪除自己嘅留言');
    }
    poi.comments.splice(idx, 1);
    upsertRow('pois', poiId, poi, found.sortOrder);
    touchUpdatedAt();
    return poi;
  }

  function assignPoiToSlot(poiId, targetSlot) {
    const itin = getItinerary();
    itin.unscheduled = itin.unscheduled.filter((id) => id !== poiId);
    for (const d of dayKeys) {
      itin[d].am = itin[d].am.filter((id) => id !== poiId);
      itin[d].pm = itin[d].pm.filter((id) => id !== poiId);
      itin[d].nearby = itin[d].nearby.filter((id) => id !== poiId);
    }
    if (targetSlot === 'unscheduled') {
      itin.unscheduled.push(poiId);
    } else if (typeof targetSlot === 'string' && targetSlot.includes(':')) {
      const [dKey, pKey] = targetSlot.split(':');
      if (dayKeys.includes(dKey) && ['am', 'pm', 'nearby'].includes(pKey)) {
        itin[dKey][pKey].push(poiId);
      }
    }
    saveItinerary(itin);
    return itin;
  }

  function upsertGenericItem(table, item, { prepend = true } = {}) {
    const id = String(item.id || `${table.slice(0, 2)}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`);
    const existing = getRow(table, id);
    const merged = { ...(existing?.data || {}), ...item, id };
    const sortOrder = existing ? existing.sortOrder : (prepend ? nextMinSortOrder(table) : Date.now());
    upsertRow(table, id, merged, sortOrder);
    touchUpdatedAt();
    return merged;
  }

  function togglePollVote(pollId, buddyId, optionIdx) {
    const found = getRow('polls', pollId);
    if (!found) return null;
    const poll = found.data;
    if (!poll.votes || typeof poll.votes !== 'object') poll.votes = {};
    const idx = Number(optionIdx);
    if (!Number.isInteger(idx) || idx < 0 || idx >= (poll.options || []).length) {
      throw new Error('無效選項');
    }
    if (poll.votes[buddyId] === idx) {
      delete poll.votes[buddyId];
    } else {
      poll.votes[buddyId] = idx;
    }
    upsertRow('polls', pollId, poll, found.sortOrder);
    touchUpdatedAt();
    return poll;
  }

  function replaceAll(payload) {
    const data = payload || seedData;
    db.exec('BEGIN IMMEDIATE;');
    try {
      db.exec('DELETE FROM pois; DELETE FROM itinerary; DELETE FROM events; DELETE FROM posts; DELETE FROM bookings; DELETE FROM polls; DELETE FROM todos;');
      setMeta('tripTitle', String(data.tripTitle || seedData.tripTitle));
      setMeta('tripSubtitle', String(data.tripSubtitle ?? seedData.tripSubtitle));
      setMeta('mapsListUrl', String(data.mapsListUrl || tripConfig.mapsListUrl));
      setMeta('buddies', Array.isArray(data.buddies) && data.buddies.length ? data.buddies : seedData.buddies);

      (Array.isArray(data.pois) ? data.pois : []).forEach((p, i) => {
        const normalized = normalizePoi(p, null);
        if (normalized.name) upsertRow('pois', normalized.id, normalized, i);
      });
      saveItinerary(data.itinerary || { unscheduled: [] });
      (Array.isArray(data.events) ? data.events : []).forEach((ev, i) => {
        const id = String(ev.id || `ev_${Date.now()}_${i}`);
        upsertRow('events', id, { ...ev, id }, i);
      });
      (Array.isArray(data.posts) ? data.posts : []).forEach((post, i) => {
        const id = String(post.id || `post_${Date.now()}_${i}`);
        upsertRow('posts', id, { ...post, id }, i);
      });
      (Array.isArray(data.bookings) ? data.bookings : []).forEach((bk, i) => {
        const id = String(bk.id || `bk_${Date.now()}_${i}`);
        upsertRow('bookings', id, { ...bk, id }, i);
      });
      (Array.isArray(data.polls) ? data.polls : []).forEach((q, i) => {
        const id = String(q.id || `poll_${Date.now()}_${i}`);
        upsertRow('polls', id, { ...q, id, votes: q.votes && typeof q.votes === 'object' ? q.votes : {} }, i);
      });
      (Array.isArray(data.todos) ? data.todos : []).forEach((td, i) => {
        const id = String(td.id || `td_${Date.now()}_${i}`);
        upsertRow('todos', id, { ...td, id, done: Boolean(td.done) }, i);
      });
      touchUpdatedAt();
      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
    return exportSnapshot();
  }

  function mergeSnapshot(payload) {
    if (!payload || typeof payload !== 'object') throw new Error('JSON 格式無效');
    let addedPois = 0;
    let updatedPois = 0;
    let addedOthers = 0;

    db.exec('BEGIN IMMEDIATE;');
    try {
      if (payload.tripTitle || payload.tripSubtitle || payload.mapsListUrl || Array.isArray(payload.buddies)) {
        updateMeta(payload);
      }

      if (Array.isArray(payload.pois)) {
        for (const incoming of payload.pois) {
          if (!incoming || typeof incoming !== 'object') continue;
          const existing = incoming.id ? getRow('pois', String(incoming.id)) : null;
          if (!existing && !incoming.name) continue;
          if (existing) {
            const mergedComments = Array.isArray(existing.data.comments) ? [...existing.data.comments] : [];
            if (Array.isArray(incoming.comments)) {
              const seen = new Set(mergedComments.map((c) => `${c.buddy}|${c.text}`));
              for (const c of incoming.comments) {
                const key = `${c.buddy}|${c.text}`;
                if (c.text && !seen.has(key)) {
                  mergedComments.push({
                    id: String(c.id || `cm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`),
                    buddy: String(c.buddy || 'A'),
                    text: String(c.text),
                    time: String(c.time || formatShortDate()),
                  });
                  seen.add(key);
                }
              }
            }
            const merged = normalizePoi(
              {
                ...existing.data,
                ...incoming,
                id: existing.data.id,
                votes: { ...(existing.data.votes || {}), ...(incoming.votes || {}) },
                comments: mergedComments,
                specialLinks: { ...(existing.data.specialLinks || {}), ...(incoming.specialLinks || {}) },
              },
              existing.data
            );
            upsertRow('pois', existing.data.id, merged, existing.sortOrder);
            updatedPois += 1;
          } else {
            const poi = normalizePoi(incoming, null);
            upsertRow('pois', poi.id, poi, nextMinSortOrder('pois'));
            addedPois += 1;
          }
        }
      }

      if (payload.itinerary && typeof payload.itinerary === 'object') {
        saveItinerary(payload.itinerary);
      }

      for (const table of ['events', 'posts', 'bookings', 'polls', 'todos']) {
        if (!Array.isArray(payload[table])) continue;
        for (const item of payload[table]) {
          if (!item) continue;
          const id = String(item.id || `${table.slice(0, 2)}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`);
          const existing = getRow(table, id);
          if (table === 'polls' && existing) {
            upsertRow(
              table,
              id,
              {
                ...existing.data,
                ...item,
                id,
                votes: { ...(existing.data.votes || {}), ...(item.votes || {}) },
              },
              existing.sortOrder
            );
          } else {
            upsertRow(table, id, { ...(existing?.data || {}), ...item, id }, existing ? existing.sortOrder : nextMinSortOrder(table));
            if (!existing) addedOthers += 1;
          }
        }
      }

      touchUpdatedAt();
      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }

    return {
      addedPois,
      updatedPois,
      addedOthers,
      snapshot: exportSnapshot(),
    };
  }

  function importPlacesList(places, { source = 'manual_import', addToUnscheduled = true } = {}) {
    const existingPois = getAllRows('pois');
    const norm = (s) => String(s || '').toLowerCase().replace(/[\s\-_・（）()｜|]/g, '');
    const seenNames = new Set(existingPois.map((p) => norm(p.name)));
    const defaultListUrl = getMeta('mapsListUrl', tripConfig.mapsListUrl);
    const seenUrls = new Set(
      existingPois
        .map((p) => String(p.mapsUrl || '').trim())
        .filter((u) => u && u !== defaultListUrl)
    );

    const added = [];
    const skipped = [];

    for (const item of places) {
      const name = String(item.name || '').trim();
      if (!name) continue;
      const nName = norm(name);
      const url = String(item.mapsUrl || '').trim();
      if (seenNames.has(nName) || (url && url !== defaultListUrl && seenUrls.has(url))) {
        skipped.push(name);
        continue;
      }

      const category = item.category && ['景點', '餐廳', '酒店'].includes(item.category)
        ? item.category
        : (/hotel|resort|villa|inn|酒店|民宿|飯店|ヴィラ|ホテル/i.test(name)
            ? '酒店'
            : (/cafe|coffee|ramen|sushi|yakiniku|burger|shrimp|restaurant|燒肉|餐廳|居酒屋|食堂|拉麵|壽司|カフェ|食堂|焼肉/i.test(name)
                ? '餐廳'
                : '景點'));

      const area = String(item.area || 'Maps 匯入').trim();
      const guessed = guessCoordsByArea(`${area} ${name}`, tripConfig);
      const lat = Number.isFinite(Number(item.lat)) ? Number(item.lat) : guessed.lat;
      const lng = Number.isFinite(Number(item.lng)) ? Number(item.lng) : guessed.lng;

      const created = createPoi({
        name,
        category,
        area,
        lat,
        lng,
        hours: item.hours || '待補',
        closed: item.closed || '待查',
        fromMaps: true,
        mapsUrl: url || defaultListUrl,
        desc: item.desc || '由 Google Maps Shared List 匯入（請喺詳情卡補充開放時間／定休日）。',
      });
      if (addToUnscheduled) {
        assignPoiToSlot(created.id, 'unscheduled');
      }
      seenNames.add(nName);
      if (url && url !== defaultListUrl) seenUrls.add(url);
      added.push(created);
    }

    const summary = added.length
      ? `成功新增 ${added.length} 個地點（略過重複 ${skipped.length} 個）`
      : `未有新增地點（略過重複 ${skipped.length} 個）`;
    addSyncLog({
      source,
      status: 'ok',
      summary,
      addedCount: added.length,
      details: { addedNames: added.map((a) => a.name), skippedCount: skipped.length },
    });

    return { added, skipped, summary };
  }

  const existingMeta = db.prepare("SELECT COUNT(*) AS cnt FROM meta WHERE key = 'tripTitle'").get();
  if (!existingMeta || existingMeta.cnt === 0) {
    replaceAll(seedData);
    addSyncLog({
      source: 'seed',
      status: 'ok',
      summary: `已建立初始資料庫（${tripConfig.tripId} · ${seedData.pois.length} 個地點）`,
      addedCount: seedData.pois.length,
    });
  }

  return {
    dbPath: resolved,
    getPublicConfig,
    updateMeta,
    exportSnapshot,
    createPoi,
    updatePoi,
    deletePoi,
    togglePoiVote,
    addPoiComment,
    deletePoiComment,
    assignPoiToSlot,
    getItinerary,
    upsertGenericItem,
    deleteRow,
    togglePollVote,
    replaceAll,
    mergeSnapshot,
    importPlacesList,
    getSyncLogs,
    addSyncLog,
    resetToSeed: () => replaceAll(seedData),
  };
}
