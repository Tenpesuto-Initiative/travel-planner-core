// Trip-agnostic export generators for offline PDF booklet (print-ready HTML)
// and permanent Markdown archive with 4-language support (zh-HK, zh-TW, en, ja).
// Zero external dependencies.

const EXPORT_I18N = {
  'zh-HK': {
    htmlLang: 'zh-HK',
    pdfTitleSuffix: '離線 PDF 手冊',
    toolbarHint: '📄 離線 PDF 手冊預覽（按「列印 / 儲存為 PDF」即可下載離線瀏覽）',
    printBtn: '🖨️ 列印 / 儲存為 PDF',
    closeBtn: '關閉',
    coverTag: '離線旅遊手帳',
    travelers: '旅伴：',
    mapHeading: '🗺️ 比例地圖',
    unscheduled: '待安排',
    candidate: '候選',
    itinHeading: '📅 行程總結',
    am: '🌅 上晝重點',
    pm: '☀️ 下晝／晚上重點',
    nearby: '🌿 附近順路參考',
    slotAm: '上晝',
    slotPm: '下晝',
    slotNearby: '附近參考',
    bookingsHeading: '🧾 團體訂單',
    noBookings: '未有訂單記錄',
    thType: '類型',
    thTitle: '項目',
    thDt: '日期/時間',
    thOwner: '負責',
    thStatus: '狀態',
    thRef: '確認號',
    thCost: '費用',
    poisHeading: '📍 景點・美食・酒店一覽',
    unknown: '未填寫',
    closedLabel: '定休：',
    eventsHeading: '🎉 特別活動',
    postsHeading: '🔖 收藏網站貼文',
    pollsHeading: '💬 待傾問題',
    todosHeading: '✅ 待辦事項',
  },
  'zh-TW': {
    htmlLang: 'zh-TW',
    pdfTitleSuffix: '離線 PDF 手冊',
    toolbarHint: '📄 離線 PDF 手冊預覽（按「列印 / 另存為 PDF」即可下載離線瀏覽）',
    printBtn: '🖨️ 列印 / 另存為 PDF',
    closeBtn: '關閉',
    coverTag: '離線旅遊手帳',
    travelers: '旅伴：',
    mapHeading: '🗺️ 比例地圖',
    unscheduled: '待安排',
    candidate: '候選',
    itinHeading: '📅 行程總覽',
    am: '🌅 上午重點',
    pm: '☀️ 下午／晚上重點',
    nearby: '🌿 附近順路參考',
    slotAm: '上午',
    slotPm: '下午',
    slotNearby: '附近參考',
    bookingsHeading: '🧾 團體訂單',
    noBookings: '目前沒有訂單記錄',
    thType: '類型',
    thTitle: '項目',
    thDt: '日期/時間',
    thOwner: '負責',
    thStatus: '狀態',
    thRef: '確認號',
    thCost: '費用',
    poisHeading: '📍 景點・美食・飯店一覽',
    unknown: '未填寫',
    closedLabel: '公休：',
    eventsHeading: '🎉 特別活動',
    postsHeading: '🔖 收藏網站貼文',
    pollsHeading: '💬 待討論問題',
    todosHeading: '✅ 待辦事項',
  },
  en: {
    htmlLang: 'en',
    pdfTitleSuffix: 'Offline PDF Booklet',
    toolbarHint: '📄 Offline PDF Booklet Preview (Click "Print / Save as PDF" to keep offline)',
    printBtn: '🖨️ Print / Save as PDF',
    closeBtn: 'Close',
    coverTag: 'Offline Travel Journal',
    travelers: 'Travelers: ',
    mapHeading: '🗺️ Proportional Map',
    unscheduled: 'Unscheduled',
    candidate: 'Candidate',
    itinHeading: '📅 Itinerary Summary',
    am: '🌅 Morning Highlight',
    pm: '☀️ Afternoon / Evening',
    nearby: '🌿 Nearby Ideas',
    slotAm: 'AM',
    slotPm: 'PM',
    slotNearby: 'Nearby',
    bookingsHeading: '🧾 Group Bookings',
    noBookings: 'No bookings recorded.',
    thType: 'Type',
    thTitle: 'Item',
    thDt: 'Date/Time',
    thOwner: 'Owner',
    thStatus: 'Status',
    thRef: 'Ref No.',
    thCost: 'Cost',
    poisHeading: '📍 Places, Dining & Hotels',
    unknown: 'TBD',
    closedLabel: 'Closed: ',
    eventsHeading: '🎉 Special Events',
    postsHeading: '🔖 Saved Posts & Links',
    pollsHeading: '💬 Group Polls',
    todosHeading: '✅ To-Do Checklist',
  },
  ja: {
    htmlLang: 'ja',
    pdfTitleSuffix: 'オフラインPDF冊子',
    toolbarHint: '📄 オフラインPDF冊子プレビュー（「印刷 / PDFとして保存」でオフライン閲覧可能）',
    printBtn: '🖨️ 印刷 / PDFとして保存',
    closeBtn: '閉じる',
    coverTag: 'オフライン旅ノート',
    travelers: 'メンバー：',
    mapHeading: '🗺️ マップ',
    unscheduled: '未定',
    candidate: '候補',
    itinHeading: '📅 日程まとめ',
    am: '🌅 午前メイン',
    pm: '☀️ 午後・夜メイン',
    nearby: '🌿 周辺候補',
    slotAm: '午前',
    slotPm: '午後',
    slotNearby: '周辺',
    bookingsHeading: '🧾 予約一覧',
    noBookings: '予約記録はまだありません。',
    thType: '種別',
    thTitle: '項目',
    thDt: '日時',
    thOwner: '担当',
    thStatus: '状態',
    thRef: '予約番号',
    thCost: '費用',
    poisHeading: '📍 スポット・グルメ・ホテル一覧',
    unknown: '未記入',
    closedLabel: '定休：',
    eventsHeading: '🎉 イベント',
    postsHeading: '🔖 参考記事・リンク',
    pollsHeading: '💬 グループ投票',
    todosHeading: '✅ やることリスト',
  },
};

function getExportStrings(lang) {
  return EXPORT_I18N[lang] || EXPORT_I18N['zh-HK'];
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(url) {
  const s = String(url || '').trim();
  return /^https?:\/\//i.test(s) ? s : '';
}

function getBuddy(buddies, id) {
  return (buddies || []).find((b) => b.id === id) || { id, name: id, color: '#3B6E8C' };
}

function getPoiSlotInfo(poiId, itinerary, days, L) {
  for (const d of days || []) {
    const obj = itinerary?.[d.key] || {};
    if ((obj.am || []).includes(poiId)) return { label: `${d.short} ${L.slotAm}`, color: d.accent };
    if ((obj.pm || []).includes(poiId)) return { label: `${d.short} ${L.slotPm}`, color: d.accent };
    if ((obj.nearby || []).includes(poiId)) return { label: `${d.short} ${L.slotNearby}`, color: d.accent };
  }
  if ((itinerary?.unscheduled || []).includes(poiId)) return { label: L.unscheduled, color: '#D69E2E' };
  return { label: L.candidate, color: '#8C928E' };
}

function buildMapSvg(pois, itinerary, publicConfig, L) {
  const mc = publicConfig.mapConfig || {};
  const vb = mc.viewBox || { width: 500, height: 600, padLeft: 45, padBottom: 25, scaleX: 425, scaleY: 540 };
  const b = mc.bounds || { minLat: -90, maxLat: 90, minLng: -180, maxLng: 180 };
  const days = publicConfig.days || [];

  const project = (lat, lng) => {
    const x = vb.padLeft + ((lng - b.minLng) / (b.maxLng - b.minLng)) * vb.scaleX;
    const y = (vb.height - vb.padBottom) - ((lat - b.minLat) / (b.maxLat - b.minLat)) * vb.scaleY;
    return { x: Math.max(20, Math.min(vb.width - 20, x)), y: Math.max(20, Math.min(vb.height - 20, y)) };
  };
  const polyPath = (coords, close = true) =>
    (coords || [])
      .map((c, i) => {
        const pt = project(c[0], c[1]);
        return `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      })
      .join(' ') + (close ? ' Z' : '');

  const tc = publicConfig.theme?.colors || {};
  const mapSea = tc.mapSea || '#E5F1F5';
  const mapLand = tc.mapLand || '#E1EED9';
  const mapIsland = tc.mapIsland || '#DCEAD5';
  const mapLandStroke = tc.mapLandStroke || '#5F8575';

  const mainPolys = (mc.mainPolygons || [])
    .map((p) => `<path d="${polyPath(p.coords)}" fill="${esc(mapLand)}" stroke="${esc(mapLandStroke)}" stroke-width="2" stroke-linejoin="round"/>`)
    .join('');
  const islands = (mc.islands || [])
    .map((p) => `<path d="${polyPath(p.coords)}" fill="${esc(mapIsland)}" stroke="${esc(mapLandStroke)}" stroke-width="1.3" stroke-linejoin="round"/>`)
    .join('');
  const roads = (mc.roads || [])
    .map((r) => `<path d="${polyPath(r.coords, false)}" fill="none" stroke="${esc(r.stroke || '#E0A96D')}" stroke-width="${Number(r.strokeWidth || 1.6)}" ${r.dashArray ? `stroke-dasharray="${esc(r.dashArray)}"` : ''} opacity="0.8"/>`)
    .join('');
  const landmarks = (mc.landmarks || [])
    .map((lm) => {
      const pt = project(lm.lat, lm.lng);
      return `<g transform="translate(${pt.x}, ${pt.y})"><circle r="2.2" fill="#3E4742"/><text x="6" y="4" font-size="11" fill="#3E4742" font-weight="600">${esc(lm.name)}</text></g>`;
    })
    .join('');
  const pins = (pois || [])
    .map((p) => {
      const pt = project(p.lat, p.lng);
      const slot = getPoiSlotInfo(p.id, itinerary, days, L);
      return `<g transform="translate(${pt.x}, ${pt.y})"><circle r="9" fill="${slot.color}" opacity="0.22"/><circle r="5.5" fill="${slot.color}" stroke="#FFFDF9" stroke-width="1.8"/></g>`;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${vb.width} ${vb.height}" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-height:420px;background:${esc(mapSea)};border-radius:14px;border:1px solid #D4E2E7;">
      <rect width="${vb.width}" height="${vb.height}" fill="${esc(mapSea)}"/>
      ${islands}
      ${mainPolys}
      ${roads}
      ${landmarks}
      ${pins}
    </svg>
  `;
}

export function generateMarkdownArchive(snapshot, publicConfig, lang = 'zh-HK') {
  const L = getExportStrings(lang);
  const days = publicConfig.days || [];
  const buddies = snapshot.buddies || [];
  const pois = snapshot.pois || [];
  const poiMap = new Map(pois.map((p) => [p.id, p]));
  const lines = [];

  lines.push(`# ${publicConfig.heroEmoji || '✈️'} ${snapshot.tripTitle}`);
  if (snapshot.tripSubtitle) lines.push(`> ${snapshot.tripSubtitle}`);
  lines.push('');
  lines.push(`- **Trip ID**: \`${snapshot.tripId || publicConfig.tripId}\``);
  lines.push(`- **Exported At**: ${new Date().toISOString()}`);
  lines.push(`- **${L.travelers.replace(/[：:]\s*$/, '')}**: ${buddies.map((b) => b.name).join(', ')}`);
  if (snapshot.mapsListUrl) lines.push(`- **Google Maps Shared List**: ${snapshot.mapsListUrl}`);
  lines.push('');

  lines.push(`## ${L.itinHeading}`);
  lines.push('');
  for (const d of days) {
    const obj = snapshot.itinerary?.[d.key] || { am: [], pm: [], nearby: [] };
    lines.push(`### ${d.title || d.short}`);
    for (const [label, arr] of [
      [L.am, obj.am || []],
      [L.pm, obj.pm || []],
      [L.nearby, obj.nearby || []],
    ]) {
      if (!arr.length) continue;
      lines.push(`- **${label}**`);
      for (const pid of arr) {
        const p = poiMap.get(pid);
        if (!p) continue;
        const warn = p.closed?.includes('⚠️') ? ` · ${p.closed}` : '';
        lines.push(`  - **${p.name}** (${p.area || ''}) — 🕒 ${p.hours || L.unknown}${warn}`);
      }
    }
    lines.push('');
  }
  const unsched = snapshot.itinerary?.unscheduled || [];
  if (unsched.length) {
    lines.push(`### 📌 ${L.unscheduled}`);
    for (const pid of unsched) {
      const p = poiMap.get(pid);
      if (p) lines.push(`- ${p.name} (${p.category} · ${p.area})`);
    }
    lines.push('');
  }

  lines.push(`## ${L.bookingsHeading}`);
  lines.push('');
  if ((snapshot.bookings || []).length) {
    lines.push(`| ${L.thType} | ${L.thTitle} | ${L.thDt} | ${L.thOwner} | ${L.thStatus} | ${L.thRef} | ${L.thCost} |`);
    lines.push('| --- | --- | --- | --- | --- | --- | --- |');
    for (const bk of snapshot.bookings) {
      lines.push(`| ${bk.type || ''} | ${bk.title || ''} | ${bk.datetime || ''} | ${bk.owner || ''} | ${bk.status || ''} | ${bk.ref || ''} | ${bk.cost || ''} |`);
    }
  } else {
    lines.push(`_${L.noBookings}_`);
  }
  lines.push('');

  lines.push(`## ${L.poisHeading}`);
  lines.push('');
  for (const p of pois) {
    lines.push(`### ${p.name}`);
    lines.push(`- ${p.category} · ${p.area}`);
    lines.push(`- 🕒 ${p.hours || L.unknown} | ${L.closedLabel}${p.closed || L.unknown}`);
    if (p.mapsUrl) lines.push(`- Maps: ${p.mapsUrl}`);
    if (p.desc) lines.push(`- ${p.desc}`);
    const loves = Object.entries(p.votes || {}).filter(([, v]) => v === 'love').map(([k]) => getBuddy(buddies, k).name);
    if (loves.length) lines.push(`- ❤️ ${loves.join(', ')}`);
    if (p.comments?.length) {
      for (const cm of p.comments) {
        lines.push(`  - 💬 ${getBuddy(buddies, cm.buddy).name}: ${cm.text} (${cm.time || ''})`);
      }
    }
    lines.push('');
  }

  if ((snapshot.events || []).length) {
    lines.push(`## ${L.eventsHeading}`);
    lines.push('');
    for (const ev of snapshot.events) {
      lines.push(`- **${ev.title}** (${ev.period || ''} · ${ev.area || ''}) — ${ev.desc || ''}`);
    }
    lines.push('');
  }

  if ((snapshot.posts || []).length) {
    lines.push(`## ${L.postsHeading}`);
    lines.push('');
    for (const post of snapshot.posts) {
      const tags = (post.tags || []).map((t) => `#${t}`).join(' ');
      lines.push(`- [${post.title}](${post.url || '#'}) ${tags}${post.note ? ` — ${post.note}` : ''}`);
    }
    lines.push('');
  }

  if ((snapshot.polls || []).length) {
    lines.push(`## ${L.pollsHeading}`);
    lines.push('');
    for (const q of snapshot.polls) {
      lines.push(`### ${q.title}`);
      (q.options || []).forEach((opt, idx) => {
        const voters = Object.entries(q.votes || {}).filter(([, v]) => v === idx).map(([k]) => getBuddy(buddies, k).name);
        lines.push(`- ${opt}${voters.length ? ` — **${voters.join(', ')}**` : ''}`);
      });
      lines.push('');
    }
  }

  if ((snapshot.todos || []).length) {
    lines.push(`## ${L.todosHeading}`);
    lines.push('');
    for (const td of snapshot.todos) {
      const box = td.done ? 'x' : ' ';
      const meta = [td.category, td.owner, td.due].filter(Boolean).join(' · ');
      lines.push(`- [${box}] ${td.title}${meta ? ` (${meta})` : ''}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

export function generatePrintableHtml(snapshot, publicConfig, lang = 'zh-HK') {
  const L = getExportStrings(lang);
  const days = publicConfig.days || [];
  const buddies = snapshot.buddies || [];
  const pois = snapshot.pois || [];
  const poiMap = new Map(pois.map((p) => [p.id, p]));
  const exportDate = new Date().toISOString().slice(0, 10);

  const dayCards = days
    .map((d) => {
      const obj = snapshot.itinerary?.[d.key] || { am: [], pm: [], nearby: [] };
      const sections = [
        { label: L.am, ids: obj.am || [] },
        { label: L.pm, ids: obj.pm || [] },
        { label: L.nearby, ids: obj.nearby || [] },
      ];
      return `
        <section class="card avoid-break" style="border-top:4px solid ${esc(d.accent)};">
          <h3 style="color:${esc(d.accent)};margin:0 0 8px 0;">${esc(d.title || d.short)}</h3>
          ${sections
            .map(
              (sec) => `
              <div style="margin-bottom:8px;">
                <div class="sec-label">${esc(sec.label)}</div>
                ${
                  sec.ids.length
                    ? sec.ids
                        .map((pid) => {
                          const p = poiMap.get(pid);
                          if (!p) return '';
                          const warn = p.closed?.includes('⚠️') ? `<span class="warn"> · ${esc(p.closed)}</span>` : '';
                          return `<div class="itin-item"><strong>${esc(p.name)}</strong><div class="meta">🕒 ${esc(p.hours || '—')}${warn}</div></div>`;
                        })
                        .join('')
                    : `<div class="empty">—</div>`
                }
              </div>
            `
            )
            .join('')}
        </section>
      `;
    })
    .join('');

  const poiCards = pois
    .map((p) => {
      const slot = getPoiSlotInfo(p.id, snapshot.itinerary, days, L);
      const loves = Object.entries(p.votes || {}).filter(([, v]) => v === 'love').map(([k]) => getBuddy(buddies, k).name);
      const mapsLink = safeUrl(p.mapsUrl) || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.name} ${publicConfig.searchSuffix || ''}`)}`;
      return `
        <div class="poi-card avoid-break">
          <div class="poi-head">
            <span class="tag">${esc(p.category)} · ${esc(p.area)}</span>
            <span class="pill" style="background:${slot.color}">${esc(slot.label)}</span>
          </div>
          <h4>${esc(p.name)}</h4>
          ${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ''}
          <div class="meta">🕒 ${esc(p.hours || L.unknown)}　|　<span class="${p.closed?.includes('⚠️') ? 'warn' : ''}">🗓️ ${esc(L.closedLabel)}${esc(p.closed || L.unknown)}</span></div>
          <div class="meta"><a href="${mapsLink}">📍 Google Maps ↗</a>${loves.length ? `　·　❤️ ${esc(loves.join(', '))}` : ''}</div>
          ${
            p.comments?.length
              ? `<div class="comments">${p.comments.map((cm) => `<div><strong>${esc(getBuddy(buddies, cm.buddy).name)}：</strong>${esc(cm.text)}</div>`).join('')}</div>`
              : ''
          }
        </div>
      `;
    })
    .join('');

  const bookingRows = (snapshot.bookings || [])
    .map(
      (bk) => `
      <tr>
        <td>${esc(bk.type)}</td>
        <td><strong>${esc(bk.title)}</strong>${bk.note ? `<div class="meta">${esc(bk.note)}</div>` : ''}</td>
        <td>${esc(bk.datetime || '—')}</td>
        <td>${esc(bk.owner || '—')}</td>
        <td>${esc(bk.status || '—')}</td>
        <td style="font-family:monospace;">${esc(bk.ref || '—')}</td>
        <td>${esc(bk.cost || '—')}</td>
      </tr>
    `
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="${L.htmlLang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(snapshot.tripTitle)}｜${esc(L.pdfTitleSuffix)}</title>
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "PingFang HK", "Noto Sans TC", "Hiragino Sans", sans-serif;
      background: #FAF6EE;
      color: #2C3333;
      margin: 0;
      padding: 20px;
      line-height: 1.45;
      font-size: 12px;
    }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 10;
      background: #FFFDF9;
      border: 1px solid #E2D9C8;
      border-radius: 14px;
      padding: 10px 14px;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .btn {
      background: #3B6E8C;
      color: #fff;
      border: none;
      border-radius: 10px;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-sec {
      background: #F3EDE0;
      color: #2C3333;
    }
    .page-wrap { max-width: 900px; margin: 0 auto; }
    .cover {
      background: #FFFDF9;
      border: 2px solid #E2D9C8;
      border-radius: 20px;
      padding: 20px 24px;
      margin-bottom: 16px;
    }
    h1 { margin: 0 0 6px 0; font-size: 22px; }
    h2 { font-size: 15px; border-bottom: 2px solid #E2D9C8; padding-bottom: 4px; margin: 20px 0 10px 0; }
    .grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
    .card, .poi-card {
      background: #FFFDF9;
      border: 1px solid #E2D9C8;
      border-radius: 14px;
      padding: 12px;
      margin-bottom: 10px;
    }
    .sec-label { font-weight: 700; font-size: 11px; color: #5C6460; margin-bottom: 4px; }
    .itin-item { padding: 4px 0; border-bottom: 1px dashed #EFE8DA; }
    .itin-item:last-child { border-bottom: none; }
    .meta { color: #6B726E; font-size: 10.5px; margin-top: 2px; }
    .warn { color: #C05246; font-weight: 700; }
    .empty { color: #9BA09B; font-size: 10.5px; }
    .poi-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
    .tag { background: #EBF1EC; color: #2F4D3F; padding: 2px 7px; border-radius: 6px; font-size: 10px; font-weight: 600; }
    .pill { color: #fff; padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 600; }
    h4 { margin: 4px 0; font-size: 13px; }
    .desc { margin: 4px 0; font-size: 11px; color: #4B524E; }
    .comments { background: #FAF6EE; border-radius: 8px; padding: 6px 8px; margin-top: 6px; font-size: 10.5px; }
    table { width: 100%; border-collapse: collapse; background: #FFFDF9; border: 1px solid #E2D9C8; font-size: 11px; }
    th, td { border: 1px solid #E2D9C8; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #F3EDE0; font-weight: 700; }
    a { color: #3B6E8C; text-decoration: none; }
    .avoid-break { break-inside: avoid; page-break-inside: avoid; }
    .page-break { break-before: page; page-break-before: always; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .cover, .card, .poi-card { box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="page-wrap">
    <div class="toolbar">
      <span><strong>${esc(L.toolbarHint)}</strong></span>
      <div style="display:flex;gap:8px;">
        <button class="btn" onclick="window.print()">${esc(L.printBtn)}</button>
        <button class="btn btn-sec" onclick="window.close()">${esc(L.closeBtn)}</button>
      </div>
    </div>

    <div class="cover">
      <div style="font-size:12px;color:#3E5F4E;font-weight:600;">${esc(publicConfig.heroEmoji || '✈️')} ${esc(L.coverTag)}｜Exported ${exportDate}</div>
      <h1>${esc(snapshot.tripTitle)}</h1>
      ${snapshot.tripSubtitle ? `<div style="color:#6B726E;font-size:12px;margin-bottom:8px;">${esc(snapshot.tripSubtitle)}</div>` : ''}
      <div class="meta">${esc(L.travelers)}${esc(buddies.map((b) => b.name).join('、'))}</div>
      ${snapshot.mapsListUrl ? `<div class="meta">Google Maps Shared List：<a href="${safeUrl(snapshot.mapsListUrl)}">${esc(snapshot.mapsListUrl)}</a></div>` : ''}
    </div>

    <h2>${esc(L.mapHeading)}</h2>
    <div class="card avoid-break" style="text-align:center;">
      ${buildMapSvg(pois, snapshot.itinerary, publicConfig, L)}
      <div class="meta" style="margin-top:8px;">
        ${days.map((d) => `<span style="margin-right:10px;"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${esc(d.accent)};margin-right:4px;"></span>${esc(d.short)}</span>`).join('')}
        <span style="margin-right:10px;"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#D69E2E;margin-right:4px;"></span>${esc(L.unscheduled)}</span>
        <span><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#8C928E;margin-right:4px;"></span>${esc(L.candidate)}</span>
      </div>
    </div>

    <h2 class="page-break">${esc(L.itinHeading)} (Day 1–${days.length})</h2>
    <div class="grid-2">${dayCards}</div>

    <h2>${esc(L.bookingsHeading)}</h2>
    ${
      bookingRows
        ? `<table><thead><tr><th>${esc(L.thType)}</th><th>${esc(L.thTitle)}</th><th>${esc(L.thDt)}</th><th>${esc(L.thOwner)}</th><th>${esc(L.thStatus)}</th><th>${esc(L.thRef)}</th><th>${esc(L.thCost)}</th></tr></thead><tbody>${bookingRows}</tbody></table>`
        : `<p class="empty">${esc(L.noBookings)}</p>`
    }

    <h2 class="page-break">${esc(L.poisHeading)} (${pois.length})</h2>
    <div class="grid-2">${poiCards}</div>

    ${
      (snapshot.events || []).length
        ? `<h2>${esc(L.eventsHeading)}</h2><div class="grid-2">${snapshot.events
            .map((ev) => `<div class="card avoid-break"><strong>${esc(ev.title)}</strong><div class="meta">${esc(ev.period)} · ${esc(ev.area)}</div><p class="desc">${esc(ev.desc)}</p></div>`)
            .join('')}</div>`
        : ''
    }

    ${
      (snapshot.posts || []).length
        ? `<h2>${esc(L.postsHeading)}</h2><ul>${snapshot.posts
            .map((post) => `<li><a href="${safeUrl(post.url)}"><strong>${esc(post.title)}</strong></a> <span class="meta">${esc((post.tags || []).map((t) => `#${t}`).join(' '))}</span>${post.note ? ` — ${esc(post.note)}` : ''}</li>`)
            .join('')}</ul>`
        : ''
    }
    ${
      (snapshot.todos || []).length
        ? `<h2>${esc(L.todosHeading)}</h2><div class="card avoid-break">${snapshot.todos
            .map((td) => `<div style="padding:4px 0;border-bottom:1px dashed #EFE8DA;">${td.done ? '☑️' : '☐'} <strong style="${td.done ? 'text-decoration:line-through;color:#8C928E;' : ''}">${esc(td.title)}</strong> <span class="meta">${esc([td.category, td.owner, td.due].filter(Boolean).join(' · '))}</span></div>`)
            .join('')}</div>`
        : ''
    }
  </div>
</body>
</html>`;
}
