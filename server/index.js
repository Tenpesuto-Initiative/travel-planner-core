import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTripPack } from './tripConfig.js';
import { createDatabase } from './db.js';
import {
  verifyPasscode,
  getSessionFromReq,
  buildSessionCookieHeader,
  buildClearSessionCookieHeader,
  verifyAiToken,
} from './auth.js';
import { bestEffortFetchMapsList, parseCsvOrText } from './mapsSync.js';
import { generatePrintableHtml, generateMarkdownArchive } from './exportHelpers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

// Minimal .env loader (no external dependency)
const envFile = path.join(ROOT_DIR, '.env');
if (fs.existsSync(envFile)) {
  const lines = fs.readFileSync(envFile, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!(key in process.env)) process.env[key] = val;
  }
}

const { tripDir, tripConfig, mapConfig, seedData, themesMap } = loadTripPack(ROOT_DIR);
const PORT = Number(process.env.PORT || 3000);
const DB_PATH = process.env.DB_PATH || path.join(ROOT_DIR, 'data', `${tripConfig.tripId}.db`);
const db = createDatabase(DB_PATH, { tripConfig, mapConfig, seedData, themesMap });

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('請求內容過大'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('JSON 格式無效'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function requireSession(req, res) {
  const session = getSessionFromReq(req, tripConfig.tripId);
  if (!session) {
    sendJson(res, 401, { error: '未登入或登入已過期，請重新輸入 Passcode。' });
    return null;
  }
  return session;
}

function requireSessionOrAi(req, res) {
  if (verifyAiToken(req)) return { isAi: true, buddy: 'AI' };
  const session = getSessionFromReq(req, tripConfig.tripId);
  if (session) return { isAi: false, buddy: session.buddy };
  sendJson(res, 401, { error: '需要登入 Cookie 或有效 AI_API_TOKEN。' });
  return null;
}

function requireAi(req, res) {
  if (!verifyAiToken(req)) {
    sendJson(res, 401, { error: 'AI_API_TOKEN 無效或未提供（請使用 Authorization: Bearer <token>）。' });
    return false;
  }
  return true;
}

function serveStatic(req, res, pathname) {
  const safePath = path.normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.(\/|\\|$))+/, '');
  let filePath = path.join(PUBLIC_DIR, safePath);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(PUBLIC_DIR, 'index.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(filePath).pipe(res);
}

async function handleApi(req, res, url) {
  const method = req.method || 'GET';
  const pathname = url.pathname;

  // --- Public Endpoints ---
  if (method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, service: 'travel-planner-core', tripId: tripConfig.tripId, time: new Date().toISOString() });
  }

  if (method === 'GET' && pathname === '/api/public/config') {
    return sendJson(res, 200, db.getPublicConfig());
  }

  if (method === 'POST' && pathname === '/api/auth/login') {
    const body = await readJsonBody(req);
    const { buddy, passcode } = body;
    if (!verifyPasscode(passcode)) {
      return sendJson(res, 401, { error: 'Passcode 唔啱，請再試一次。' });
    }
    const cfg = db.getPublicConfig();
    const validBuddy = cfg.buddies.find((b) => b.id === buddy);
    if (!validBuddy) {
      return sendJson(res, 400, { error: '請先選擇旅伴身分。' });
    }
    return sendJson(
      res,
      200,
      { ok: true, buddy: validBuddy.id, user: validBuddy },
      { 'Set-Cookie': buildSessionCookieHeader(req, validBuddy.id, tripConfig.tripId) }
    );
  }

  if (method === 'POST' && pathname === '/api/auth/logout') {
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': buildClearSessionCookieHeader(tripConfig.tripId) });
  }

  if (method === 'GET' && pathname === '/api/auth/me') {
    const session = getSessionFromReq(req, tripConfig.tripId);
    if (!session) return sendJson(res, 200, { authenticated: false, buddy: null });
    const cfg = db.getPublicConfig();
    const user = cfg.buddies.find((b) => b.id === session.buddy) || { id: session.buddy, name: session.buddy, color: '#3B6E8C' };
    return sendJson(res, 200, { authenticated: true, buddy: session.buddy, user });
  }

  // --- Dedicated AI Collaboration API (Protected by Bearer AI_API_TOKEN) ---
  if (method === 'GET' && pathname === '/api/export') {
    if (!requireAi(req, res)) return;
    return sendJson(res, 200, db.exportSnapshot());
  }

  if (method === 'POST' && pathname === '/api/import') {
    if (!requireAi(req, res)) return;
    const mode = url.searchParams.get('mode') || 'merge';
    const body = await readJsonBody(req, 5 * 1024 * 1024);
    const payload = body?.data && typeof body.data === 'object' ? body.data : body;
    if (mode === 'replace') {
      if (url.searchParams.get('confirm') !== 'true' && body?.confirm !== true) {
        return sendJson(res, 400, { error: 'replace 模式需要帶 confirm=true 防止誤覆蓋旅伴資料。' });
      }
      const snapshot = db.replaceAll(payload);
      db.addSyncLog({ source: 'ai_api_replace', status: 'ok', summary: 'AI API 已完整覆蓋更新資料', addedCount: snapshot.pois.length });
      return sendJson(res, 200, { ok: true, mode: 'replace', updatedAt: snapshot.updatedAt, counts: { pois: snapshot.pois.length } });
    }
    const result = db.mergeSnapshot(payload);
    db.addSyncLog({
      source: 'ai_api_merge',
      status: 'ok',
      summary: `AI API 合併更新：新增 ${result.addedPois} / 更新 ${result.updatedPois} 個 POI`,
      addedCount: result.addedPois,
    });
    return sendJson(res, 200, {
      ok: true,
      mode: 'merge',
      addedPois: result.addedPois,
      updatedPois: result.updatedPois,
      addedOthers: result.addedOthers,
      updatedAt: result.snapshot.updatedAt,
    });
  }

  if (method === 'POST' && pathname === '/api/ai/pois') {
    if (!requireAi(req, res)) return;
    const body = await readJsonBody(req);
    const poi = db.createPoi(body);
    return sendJson(res, 201, { ok: true, poi });
  }

  const aiPoiMatch = pathname.match(/^\/api\/ai\/pois\/([^/]+)$/);
  if (aiPoiMatch && method === 'PATCH') {
    if (!requireAi(req, res)) return;
    const id = decodeURIComponent(aiPoiMatch[1]);
    const body = await readJsonBody(req);
    const updated = db.updatePoi(id, body);
    if (!updated) return sendJson(res, 404, { error: '搵唔到該 POI' });
    return sendJson(res, 200, { ok: true, poi: updated });
  }

  // --- Shared Sync Endpoints (Session Cookie OR AI Bearer Token) ---
  if (method === 'GET' && pathname === '/api/sync/logs') {
    if (!requireSessionOrAi(req, res)) return;
    return sendJson(res, 200, { logs: db.getSyncLogs(25) });
  }

  if (method === 'POST' && pathname === '/api/sync/maps-list') {
    const actor = requireSessionOrAi(req, res);
    if (!actor) return;
    const body = await readJsonBody(req);
    const cfg = db.getPublicConfig();
    const listUrl = String(body.url || cfg.mapsListUrl).trim();
    const fetchResult = await bestEffortFetchMapsList(listUrl, {
      validBounds: tripConfig.validBounds,
      searchSuffix: tripConfig.searchSuffix,
    });
    if (!fetchResult.ok) {
      db.addSyncLog({
        source: actor.isAi ? 'maps_auto_ai' : 'maps_auto_ui',
        status: 'fallback_needed',
        summary: fetchResult.reason,
        addedCount: 0,
        details: { finalUrl: fetchResult.finalUrl, previewTitle: fetchResult.previewTitle || null },
      });
      return sendJson(res, 200, {
        ok: false,
        needsFallback: true,
        finalUrl: fetchResult.finalUrl,
        previewTitle: fetchResult.previewTitle || null,
        message: fetchResult.reason,
        logs: db.getSyncLogs(10),
      });
    }
    const importRes = db.importPlacesList(fetchResult.places, {
      source: actor.isAi ? 'maps_auto_ai' : 'maps_auto_ui',
      addToUnscheduled: body.addToUnscheduled !== false,
    });
    return sendJson(res, 200, {
      ok: true,
      ...importRes,
      finalUrl: fetchResult.finalUrl,
      logs: db.getSyncLogs(10),
    });
  }

  if (method === 'POST' && pathname === '/api/sync/import-places') {
    const actor = requireSessionOrAi(req, res);
    if (!actor) return;
    const body = await readJsonBody(req, 5 * 1024 * 1024);
    const raw = body.raw || '';
    const places = Array.isArray(body.places) ? body.places : parseCsvOrText(raw);
    if (!places.length) {
      return sendJson(res, 400, { error: '未能從輸入內容辨識到任何地點。支援 Takeout JSON、CSV 或每行一個地點。' });
    }
    const importRes = db.importPlacesList(places, {
      source: actor.isAi ? 'maps_manual_ai' : 'maps_manual_ui',
      addToUnscheduled: body.addToUnscheduled !== false,
    });
    return sendJson(res, 200, { ok: true, ...importRes, logs: db.getSyncLogs(10) });
  }

  // --- Session-protected UI Endpoints ---
  if (method === 'GET' && pathname === '/api/state') {
    const session = requireSession(req, res);
    if (!session) return;
    return sendJson(res, 200, {
      ...db.exportSnapshot(),
      config: db.getPublicConfig(),
      currentBuddy: session.buddy,
    });
  }

  if (method === 'PATCH' && pathname === '/api/meta') {
    if (!requireSession(req, res)) return;
    const body = await readJsonBody(req);
    const meta = db.updateMeta(body);
    return sendJson(res, 200, { ok: true, meta });
  }

  if (method === 'POST' && pathname === '/api/pois') {
    if (!requireSession(req, res)) return;
    const body = await readJsonBody(req);
    const poi = db.createPoi(body);
    return sendJson(res, 201, { ok: true, poi });
  }

  const poiVoteMatch = pathname.match(/^\/api\/pois\/([^/]+)\/vote$/);
  if (poiVoteMatch && method === 'POST') {
    const session = requireSession(req, res);
    if (!session) return;
    const body = await readJsonBody(req);
    const poi = db.togglePoiVote(decodeURIComponent(poiVoteMatch[1]), session.buddy, body.vote);
    if (!poi) return sendJson(res, 404, { error: '搵唔到該 POI' });
    return sendJson(res, 200, { ok: true, poi });
  }

  const poiCommentsMatch = pathname.match(/^\/api\/pois\/([^/]+)\/comments$/);
  if (poiCommentsMatch && method === 'POST') {
    const session = requireSession(req, res);
    if (!session) return;
    const body = await readJsonBody(req);
    const resObj = db.addPoiComment(decodeURIComponent(poiCommentsMatch[1]), session.buddy, body.text);
    if (!resObj) return sendJson(res, 404, { error: '搵唔到該 POI' });
    return sendJson(res, 201, { ok: true, ...resObj });
  }

  const poiCommentDelMatch = pathname.match(/^\/api\/pois\/([^/]+)\/comments\/([^/]+)$/);
  if (poiCommentDelMatch && method === 'DELETE') {
    const session = requireSession(req, res);
    if (!session) return;
    try {
      const poi = db.deletePoiComment(
        decodeURIComponent(poiCommentDelMatch[1]),
        decodeURIComponent(poiCommentDelMatch[2]),
        session.buddy
      );
      if (!poi) return sendJson(res, 404, { error: '搵唔到該 POI' });
      return sendJson(res, 200, { ok: true, poi });
    } catch (err) {
      return sendJson(res, 403, { error: err.message });
    }
  }

  const poiMatch = pathname.match(/^\/api\/pois\/([^/]+)$/);
  if (poiMatch) {
    if (!requireSession(req, res)) return;
    const id = decodeURIComponent(poiMatch[1]);
    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      const poi = db.updatePoi(id, body);
      if (!poi) return sendJson(res, 404, { error: '搵唔到該 POI' });
      return sendJson(res, 200, { ok: true, poi });
    }
    if (method === 'DELETE') {
      const ok = db.deletePoi(id);
      if (!ok) return sendJson(res, 404, { error: '搵唔到該 POI' });
      return sendJson(res, 200, { ok: true });
    }
  }

  if (method === 'PUT' && pathname === '/api/itinerary/assign') {
    if (!requireSession(req, res)) return;
    const body = await readJsonBody(req);
    const itinerary = db.assignPoiToSlot(String(body.poiId || ''), String(body.targetSlot || ''));
    return sendJson(res, 200, { ok: true, itinerary });
  }

  const genericMatch = pathname.match(/^\/api\/(events|posts|bookings|polls|todos)(?:\/([^/]+))?(?:\/(vote))?$/);
  if (genericMatch) {
    const session = requireSession(req, res);
    if (!session) return;
    const table = genericMatch[1];
    const id = genericMatch[2] ? decodeURIComponent(genericMatch[2]) : null;
    const action = genericMatch[3] || null;

    if (table === 'polls' && id && action === 'vote' && method === 'POST') {
      const body = await readJsonBody(req);
      const poll = db.togglePollVote(id, session.buddy, body.optionIdx);
      if (!poll) return sendJson(res, 404, { error: '搵唔到該問題' });
      return sendJson(res, 200, { ok: true, poll });
    }

    if (method === 'POST' && !id) {
      const body = await readJsonBody(req);
      const item = db.upsertGenericItem(table, body, { prepend: true });
      return sendJson(res, 201, { ok: true, item });
    }
    if (method === 'PATCH' && id) {
      const body = await readJsonBody(req);
      const item = db.upsertGenericItem(table, { ...body, id });
      return sendJson(res, 200, { ok: true, item });
    }
    if (method === 'DELETE' && id) {
      const ok = db.deleteRow(table, id);
      if (!ok) return sendJson(res, 404, { error: '搵唔到該項目' });
      return sendJson(res, 200, { ok: true });
    }
  }

  if (method === 'GET' && pathname === '/api/ui/export') {
    if (!requireSession(req, res)) return;
    return sendJson(res, 200, db.exportSnapshot());
  }

  if (method === 'GET' && pathname === '/api/ui/print-html') {
    if (!requireSession(req, res)) return;
    const lang = url.searchParams.get('lang') || 'zh-HK';
    const html = generatePrintableHtml(db.exportSnapshot(), db.getPublicConfig(), lang);
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(html);
    return;
  }

  if (method === 'GET' && pathname === '/api/ui/backup/json') {
    if (!requireSessionOrAi(req, res)) return;
    const dateStr = new Date().toISOString().slice(0, 10);
    const snapshot = db.exportSnapshot();
    const cfg = db.getPublicConfig();
    const archive = {
      backupVersion: 1,
      exportedAt: new Date().toISOString(),
      tripId: cfg.tripId,
      tripConfig: {
        tripId: cfg.tripId,
        tripTitle: cfg.tripTitle,
        tripSubtitle: cfg.tripSubtitle,
        heroEmoji: cfg.heroEmoji,
        badgeText: cfg.badgeText,
        searchSuffix: cfg.searchSuffix,
        mapsListUrl: cfg.mapsListUrl,
        mapsSync: cfg.mapsSync,
        days: cfg.days,
        regionLinks: cfg.regionLinks,
      },
      mapConfig,
      syncLogs: db.getSyncLogs(100),
      data: snapshot,
    };
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${cfg.tripId}-backup-${dateStr}.json"`,
      'Cache-Control': 'no-store',
    });
    res.end(JSON.stringify(archive, null, 2));
    return;
  }

  if (method === 'GET' && pathname === '/api/ui/backup/markdown') {
    if (!requireSessionOrAi(req, res)) return;
    const dateStr = new Date().toISOString().slice(0, 10);
    const cfg = db.getPublicConfig();
    const lang = url.searchParams.get('lang') || 'zh-HK';
    const md = generateMarkdownArchive(db.exportSnapshot(), cfg, lang);
    res.writeHead(200, {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="${cfg.tripId}-archive-${dateStr}.md"`,
      'Cache-Control': 'no-store',
    });
    res.end(md);
    return;
  }

  if (method === 'POST' && pathname === '/api/ui/import') {
    if (!requireSession(req, res)) return;
    const body = await readJsonBody(req, 5 * 1024 * 1024);
    const mode = body.mode === 'replace' ? 'replace' : 'merge';
    let payload = body.data || body;
    // Unwrap portable backup envelope ({ backupVersion, data: snapshot })
    if (payload && typeof payload === 'object' && payload.data && Array.isArray(payload.data.pois)) {
      payload = payload.data;
    }
    if (mode === 'replace') {
      const snapshot = db.replaceAll(payload);
      db.addSyncLog({ source: 'ui_replace', status: 'ok', summary: '手動匯入並覆蓋整份 JSON', addedCount: snapshot.pois.length });
      return sendJson(res, 200, { ok: true, snapshot });
    }
    const result = db.mergeSnapshot(payload);
    db.addSyncLog({ source: 'ui_merge', status: 'ok', summary: `手動合併 JSON：新增 ${result.addedPois} / 更新 ${result.updatedPois}`, addedCount: result.addedPois });
    return sendJson(res, 200, { ok: true, ...result });
  }

  if (method === 'POST' && pathname === '/api/ui/reset') {
    if (!requireSession(req, res)) return;
    const snapshot = db.resetToSeed();
    db.addSyncLog({ source: 'ui_reset', status: 'ok', summary: `已重設為預設種子資料（${tripConfig.tripId}）`, addedCount: snapshot.pois.length });
    return sendJson(res, 200, { ok: true, snapshot });
  }

  return sendJson(res, 404, { error: `API endpoint 不存在：${method} ${pathname}` });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
    }
    serveStatic(req, res, url.pathname);
  } catch (err) {
    const status = err?.statusCode || 500;
    console.error('[server error]', err);
    if (!res.headersSent) {
      sendJson(res, status, { error: err?.message || '伺服器內部錯誤' });
    } else {
      res.end();
    }
  }
});

async function runScheduledMapsSync() {
  const cfg = db.getPublicConfig();
  if (!cfg.mapsListUrl) return;
  try {
    const fetchResult = await bestEffortFetchMapsList(cfg.mapsListUrl, {
      validBounds: tripConfig.validBounds,
      searchSuffix: tripConfig.searchSuffix,
    });
    if (!fetchResult.ok) {
      db.addSyncLog({
        source: 'maps_server_script',
        status: 'fallback_needed',
        summary: fetchResult.reason,
        addedCount: 0,
        details: { finalUrl: fetchResult.finalUrl },
      });
      console.warn(`[maps-sync] fallback needed: ${fetchResult.reason}`);
      return;
    }
    const importRes = db.importPlacesList(fetchResult.places, {
      source: 'maps_server_script',
      addToUnscheduled: true,
    });
    console.log(`[maps-sync] ${importRes.summary}`);
  } catch (err) {
    console.error('[maps-sync] error:', err?.message || err);
  }
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`${tripConfig.heroEmoji} ${tripConfig.tripTitle} (${tripConfig.tripId}) running at http://localhost:${PORT}`);
  console.log(`📦 Trip Pack: ${tripDir}`);
  console.log(`🗄️  SQLite database: ${db.dbPath}`);
  const ms = tripConfig.mapsSync;
  if (ms.enabled && ms.method === 'server_script' && ms.intervalMinutes > 0) {
    console.log(`🧭 Maps Sync Scheduler: server_script every ${ms.intervalMinutes} min`);
    if (ms.runOnStartup) runScheduledMapsSync();
    const timer = setInterval(runScheduledMapsSync, ms.intervalMinutes * 60 * 1000);
    if (timer.unref) timer.unref();
  } else {
    console.log(`🧭 Maps Sync Mode: ${ms.method} (auto-scheduler ${ms.enabled ? 'on' : 'off'})`);
  }
});
