// Google Maps Shared List sync helper (trip-agnostic)
// Provides:
// 1. Best-effort fetch & extraction for public maps.app.goo.gl shared lists
// 2. Stable parsers for Google Takeout GeoJSON (Saved Places.json), CSV, or plain text lines

function isWithinBounds(lat, lng, bounds) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  const b = bounds || { minLat: -90, maxLat: 90, minLng: -180, maxLng: 180 };
  return lat >= b.minLat && lat <= b.maxLat && lng >= b.minLng && lng <= b.maxLng;
}

export function parseTakeoutGeoJson(jsonObj) {
  const features = Array.isArray(jsonObj?.features) ? jsonObj.features : [];
  const results = [];
  for (const f of features) {
    const props = f.properties || {};
    const title = props.Title || props.title || props.name || props.Location?.['Business Name'] || '';
    const url = props['Google Maps URL'] || props.google_maps_url || props.url || '';
    const coords = f.geometry?.coordinates;
    const lng = Array.isArray(coords) ? Number(coords[0]) : undefined;
    const lat = Array.isArray(coords) ? Number(coords[1]) : undefined;
    const address = props.Location?.Address || props.address || '';
    if (!title) continue;
    results.push({
      name: String(title).trim(),
      mapsUrl: String(url || '').trim(),
      lat: Number.isFinite(lat) ? lat : undefined,
      lng: Number.isFinite(lng) ? lng : undefined,
      area: address ? String(address).slice(0, 24) : 'Maps 匯入',
      desc: address ? `地址：${address}` : '',
    });
  }
  return results;
}

export function parseCsvOrText(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return [];

  if (text.startsWith('{') || text.startsWith('[')) {
    try {
      const parsed = JSON.parse(text);
      if (parsed?.features) return parseTakeoutGeoJson(parsed);
      const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.pois) ? parsed.pois : []);
      return arr
        .map((item) => ({
          name: String(item.name || item.Title || item.title || '').trim(),
          mapsUrl: String(item.mapsUrl || item['Google Maps URL'] || item.url || '').trim(),
          lat: Number.isFinite(Number(item.lat)) ? Number(item.lat) : undefined,
          lng: Number.isFinite(Number(item.lng)) ? Number(item.lng) : undefined,
          area: item.area || '',
          category: item.category || '',
          desc: item.desc || item.note || '',
        }))
        .filter((x) => x.name);
    } catch {
      // fall through to line parser
    }
  }

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return [];

  const headerLower = lines[0].toLowerCase();
  if (headerLower.includes('title') && headerLower.includes('url') && lines[0].includes(',')) {
    const headers = splitCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
    const idxTitle = headers.findIndex((h) => h === 'title' || h === 'name');
    const idxUrl = headers.findIndex((h) => h === 'url' || h.includes('maps'));
    const idxNote = headers.findIndex((h) => h === 'note' || h === 'comment' || h === 'desc');
    return lines.slice(1).map((line) => {
      const cols = splitCsvLine(line);
      return {
        name: String(cols[idxTitle] || '').trim(),
        mapsUrl: idxUrl >= 0 ? String(cols[idxUrl] || '').trim() : '',
        desc: idxNote >= 0 ? String(cols[idxNote] || '').trim() : '',
      };
    }).filter((x) => x.name);
  }

  return lines.map((line) => {
    let name = line;
    let mapsUrl = '';
    let area = '';
    if (line.includes('|')) {
      const parts = line.split('|').map((s) => s.trim());
      name = parts[0] || '';
      if (parts[1] && /^https?:\/\//i.test(parts[1])) {
        mapsUrl = parts[1];
        area = parts[2] || '';
      } else {
        area = parts[1] || '';
        mapsUrl = parts[2] || '';
      }
    } else {
      const urlMatch = line.match(/https?:\/\/\S+/);
      if (urlMatch) {
        mapsUrl = urlMatch[0];
        name = line.replace(urlMatch[0], '').replace(/[,\-\s]+$/, '').trim();
      }
    }
    return { name, mapsUrl, area };
  }).filter((x) => x.name);
}

function splitCsvLine(line) {
  const result = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result;
}

export async function bestEffortFetchMapsList(listUrl, { validBounds = null, searchSuffix = '' } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const resp = await fetch(listUrl, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'zh-HK,zh-TW;q=0.9,ja;q=0.8,en;q=0.7',
      },
    });
    const finalUrl = resp.url || listUrl;
    const html = await resp.text();

    if (/sorry\/index|captcha|consent\.google/i.test(finalUrl) || /unusual traffic|captcha/i.test(html)) {
      return {
        ok: false,
        finalUrl,
        places: [],
        reason: 'Google 要求驗證／同意畫面，無法自動讀取。請改用「Takeout / CSV / 文字貼上」手動匯入。',
      };
    }

    const candidates = new Map();
    const coordPattern = /"([^"\\]{2,80})"(?:,[^[\]]{0,240}){0,6}\[null,null,(-?\d{1,3}\.\d{3,7}),(-?\d{1,3}\.\d{3,7})\]/g;
    let match;
    while ((match = coordPattern.exec(html)) !== null) {
      const name = match[1].replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).trim();
      const lat = Number(match[2]);
      const lng = Number(match[3]);
      if (isWithinBounds(lat, lng, validBounds) && name && !/^https?:\/\//i.test(name) && !candidates.has(name)) {
        const query = searchSuffix ? `${name} ${searchSuffix}` : name;
        candidates.set(name, {
          name,
          lat,
          lng,
          mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
        });
      }
    }

    if (candidates.size === 0) {
      const ogTitleMatch = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
      const ogDescMatch = html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
      return {
        ok: false,
        finalUrl,
        places: [],
        previewTitle: ogTitleMatch ? ogTitleMatch[1] : null,
        previewDesc: ogDescMatch ? ogDescMatch[1] : null,
        reason: '已成功打開清單網址，但 Google Maps 前端改為動態載入，未能直接解析地點明細。請用 Takeout JSON／CSV／貼上文字匯入。',
      };
    }

    return {
      ok: true,
      finalUrl,
      places: Array.from(candidates.values()),
      reason: null,
    };
  } catch (err) {
    return {
      ok: false,
      finalUrl: listUrl,
      places: [],
      reason: err?.name === 'AbortError'
        ? '連線逾時（12 秒），請稍後再試或改用手動匯入。'
        : `暫時未能連線到 Google Maps（${err?.message || '網路錯誤'}），請改用 Takeout JSON／CSV／貼上文字匯入。`,
    };
  } finally {
    clearTimeout(timeout);
  }
}
