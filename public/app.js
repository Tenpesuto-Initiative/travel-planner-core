(() => {
  const UI_PREF_KEY = 'planner_ui_prefs_v1';
  const I18N = window.PLANNER_I18N;
  const { t, tVal, getLang, setLang, applyStaticI18n, SUPPORTED_LANGS } = I18N;

  const ui = {
    authenticated: false,
    selectedLoginBuddy: 'A',
    activeTab: 'map',
    mapFilter: 'all',
    poiFilter: '全部',
    poiSearch: '',
    postTagFilter: '全部',
    todoFilter: '全部',
    editingTodoId: null,
    openPoiId: null,
    pollTimer: null,
  };

  try {
    const saved = JSON.parse(localStorage.getItem(UI_PREF_KEY) || '{}');
    if (saved.activeTab) ui.activeTab = saved.activeTab;
    if (saved.mapFilter) ui.mapFilter = saved.mapFilter;
    if (saved.poiFilter) ui.poiFilter = saved.poiFilter;
    if (saved.postTagFilter) ui.postTagFilter = saved.postTagFilter;
  } catch {}

  function saveUiPrefs() {
    try {
      localStorage.setItem(
        UI_PREF_KEY,
        JSON.stringify({
          activeTab: ui.activeTab,
          mapFilter: ui.mapFilter,
          poiFilter: ui.poiFilter,
          postTagFilter: ui.postTagFilter,
        })
      );
    } catch {}
  }

  let publicConfig = {
    tripId: 'default',
    tripTitle: '旅計画',
    tripSubtitle: '',
    heroEmoji: '✈️',
    badgeText: 'Travel Planner',
    searchSuffix: '',
    mapHeading: '',
    mapSubtitle: '',
    mapLegendNote: '',
    eventsHeading: '',
    eventsSubtitle: '',
    regionLinks: { restaurantSearchBase: '', hotelAreaPrefix: '', jalanUrl: '' },
    days: [
      { key: 'day1', short: 'Day 1', title: 'Day 1', accent: '#3B6E8C' },
      { key: 'day2', short: 'Day 2', title: 'Day 2', accent: '#5F8575' },
      { key: 'day3', short: 'Day 3', title: 'Day 3', accent: '#D4725B' },
    ],
    mapsListUrl: '',
    buddies: [],
    mapConfig: null,
  };

  let state = null;
  let toastTimer = null;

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
    if (!s) return '#';
    if (/^https?:\/\//i.test(s)) return s;
    return '#';
  }

  function showToast(msg, isError = false) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = `toast-banner px-4 py-2.5 rounded-2xl text-xs shadow-lg ${
      isError ? 'bg-[#C05246] text-white' : 'bg-[#2C3333] text-[#FFFDF9]'
    }`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, 2600);
  }

  function setSyncBadge(text, isError = false) {
    const badge = document.getElementById('syncStatusBadge');
    if (!badge) return;
    badge.textContent = text;
    badge.className = `text-[11px] px-2 py-0.5 rounded-full border ${
      isError
        ? 'bg-[#FEE2E2] border-[#F5B7B1] text-[#C05246]'
        : 'bg-[#FAF6EE] border-[#E2D9C8] text-[#6B726E]'
    }`;
  }

  function syncExportLinks() {
    const langParam = encodeURIComponent(getLang());
    const pdf1 = document.getElementById('offlinePdfHeaderLink');
    const pdf2 = document.getElementById('backupPdfLink');
    const md = document.getElementById('backupMdLink');
    if (pdf1) pdf1.href = `/api/ui/print-html?lang=${langParam}`;
    if (pdf2) pdf2.href = `/api/ui/print-html?lang=${langParam}`;
    if (md) md.href = `/api/ui/backup/markdown?lang=${langParam}`;
  }

  function initLangSelectors() {
    const optionsHtml = SUPPORTED_LANGS.map((l) => `<option value="${esc(l.code)}">${esc(l.label)}</option>`).join('');
    ['gateLangSelect', 'appLangSelect'].forEach((id) => {
      const sel = document.getElementById(id);
      if (!sel) return;
      sel.innerHTML = optionsHtml;
      sel.value = getLang();
      sel.onchange = () => {
        setLang(sel.value);
        ['gateLangSelect', 'appLangSelect'].forEach((otherId) => {
          const other = document.getElementById(otherId);
          if (other) other.value = getLang();
        });
        applyStaticI18n();
        syncExportLinks();
        if (ui.authenticated && state) {
          setSyncBadge(formatTimeLabel(state.updatedAt));
          renderApp();
          if (ui.openPoiId && !document.getElementById('poiModal').classList.contains('hidden')) {
            openPoiModal(ui.openPoiId);
          }
        } else {
          renderGate();
        }
      };
    });
  }

  function applyTheme() {
    const th = publicConfig.theme;
    const c = th?.colors || {};
    const root = document.documentElement.style;
    const mapping = {
      '--bg': c.bg,
      '--bg-dot': c.bgDot,
      '--bg-dot-size': c.bgDotSize,
      '--surface': c.surface,
      '--surface-soft': c.surfaceSoft,
      '--surface-muted': c.surfaceMuted,
      '--border': c.border,
      '--border-strong': c.borderStrong,
      '--text': c.text,
      '--text-muted': c.textMuted,
      '--text-subtle': c.textSubtle,
      '--primary': c.primary,
      '--secondary': c.secondary,
      '--accent': c.accent,
      '--danger': c.danger,
      '--badge-bg': c.badgeBg,
      '--badge-text': c.badgeText,
      '--font-family': th?.fontFamily,
    };
    for (const [k, v] of Object.entries(mapping)) {
      if (v) root.setProperty(k, v);
    }
  }

  function applyBranding() {
    applyTheme();
    applyStaticI18n();
    syncExportLinks();
    document.title = publicConfig.tripTitle;
    const loader = document.getElementById('bootLoaderText');
    if (loader) loader.textContent = `${publicConfig.heroEmoji} ${t('loadingTrip', { title: publicConfig.tripTitle })}`;
    const badge = document.getElementById('gateBadgeText');
    if (badge) badge.textContent = publicConfig.badgeText;
    const hero = document.getElementById('heroEmojiDisplay');
    if (hero) hero.textContent = publicConfig.heroEmoji;
  }

  async function api(path, options = {}) {
    const resp = await fetch(path, {
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
    const data = await resp.json().catch(() => ({}));
    if (resp.status === 401 && path !== '/api/auth/login') {
      ui.authenticated = false;
      state = null;
      stopPolling();
      renderGate();
      throw new Error(data.error || 'Unauthorized');
    }
    if (!resp.ok) {
      throw new Error(data.error || `Request failed (${resp.status})`);
    }
    return data;
  }

  function getDays() {
    return Array.isArray(publicConfig.days) && publicConfig.days.length ? publicConfig.days : [];
  }

  function getBuddy(id) {
    const list = state?.buddies || publicConfig.buddies || [];
    return list.find((b) => b.id === id) || { id, name: id, color: '#3B6E8C' };
  }

  function getPoi(id) {
    return (state?.pois || []).find((p) => p.id === id);
  }

  function getGoogleMapsLink(poi) {
    if (poi.mapsUrl && poi.mapsUrl.trim()) return safeUrl(poi.mapsUrl.trim());
    const suffix = publicConfig.searchSuffix ? ` ${publicConfig.searchSuffix}` : '';
    const q = encodeURIComponent(`${poi.name}${suffix}`);
    return `https://www.google.com/maps/search/?api=1&query=${q}`;
  }

  function getAutoSpecialLinks(poi) {
    const cleanName = String(poi.name || '').replace(/（.*?）/g, '').trim();
    const q = encodeURIComponent(cleanName);
    const rl = publicConfig.regionLinks || {};
    const links = [];

    if (poi.category === '餐廳') {
      const base = rl.restaurantSearchBase || 'https://www.google.com/search?q=';
      links.push({
        label: base.includes('tabelog.com') ? '食べログ Tabelog' : t('linkRestaurantSearch'),
        url: poi.specialLinks?.tabelog ? safeUrl(poi.specialLinks.tabelog) : `${base}${q}`,
        manual: Boolean(poi.specialLinks?.tabelog),
      });
    } else if (poi.category === '酒店') {
      const prefix = rl.hotelAreaPrefix || '';
      const areaQuery = encodeURIComponent(`${prefix}${poi.area || cleanName}`);
      links.push({
        label: 'Booking.com',
        url: poi.specialLinks?.booking
          ? safeUrl(poi.specialLinks.booking)
          : `https://www.booking.com/searchresults.html?ss=${areaQuery}`,
        manual: Boolean(poi.specialLinks?.booking),
      });
      if (rl.jalanUrl || poi.specialLinks?.jalan) {
        links.push({
          label: 'Jalan じゃらん',
          url: poi.specialLinks?.jalan ? safeUrl(poi.specialLinks.jalan) : safeUrl(rl.jalanUrl),
          manual: Boolean(poi.specialLinks?.jalan),
        });
      }
      links.push({
        label: 'Agoda',
        url: poi.specialLinks?.agoda
          ? safeUrl(poi.specialLinks.agoda)
          : `https://www.agoda.com/search?textToSearch=${areaQuery}`,
        manual: Boolean(poi.specialLinks?.agoda),
      });
    }
    if (poi.specialLinks?.official) {
      links.push({ label: t('linkOfficial'), url: safeUrl(poi.specialLinks.official), manual: true });
    }
    return links;
  }

  function getPoiScheduleSlot(poiId) {
    const days = getDays();
    const itin = state?.itinerary || {};
    for (const d of days) {
      const obj = itin[d.key] || {};
      if ((obj.am || []).includes(poiId)) return { key: `${d.key}:am`, dayKey: d.key, partKey: 'am', label: t('slotLabelAm', { day: d.short }), color: d.accent };
      if ((obj.pm || []).includes(poiId)) return { key: `${d.key}:pm`, dayKey: d.key, partKey: 'pm', label: t('slotLabelPm', { day: d.short }), color: d.accent };
      if ((obj.nearby || []).includes(poiId)) return { key: `${d.key}:nearby`, dayKey: d.key, partKey: 'nearby', label: t('slotLabelNearby', { day: d.short }), color: d.accent };
    }
    if ((itin.unscheduled || []).includes(poiId)) {
      return { key: 'unscheduled', dayKey: 'unscheduled', partKey: '', label: t('legendUnscheduled'), color: '#D69E2E' };
    }
    return { key: 'candidate', dayKey: 'candidate', partKey: '', label: t('legendCandidate'), color: '#8C928E' };
  }

  function projectCoord(lat, lng) {
    const mc = publicConfig.mapConfig || {};
    const b = mc.bounds || { minLat: 26.05, maxLat: 26.9, minLng: 127.52, maxLng: 128.36 };
    const vb = mc.viewBox || { width: 500, height: 600, padLeft: 45, padBottom: 25, scaleX: 425, scaleY: 540 };
    const x = vb.padLeft + ((lng - b.minLng) / (b.maxLng - b.minLng)) * vb.scaleX;
    const y = (vb.height - vb.padBottom) - ((lat - b.minLat) / (b.maxLat - b.minLat)) * vb.scaleY;
    return {
      x: Math.max(20, Math.min(vb.width - 20, x)),
      y: Math.max(20, Math.min(vb.height - 20, y)),
    };
  }

  function polyToSvgPath(coords, close = true) {
    return (
      (coords || [])
        .map((c, i) => {
          const p = projectCoord(c[0], c[1]);
          return `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
        })
        .join(' ') + (close ? ' Z' : '')
    );
  }

  function formatTimeLabel(iso) {
    if (!iso) return t('synced');
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return t('synced');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return t('syncedAt', { time: `${hh}:${mm}` });
  }

  async function refreshState({ silent = false } = {}) {
    try {
      const data = await api('/api/state');
      state = data;
      if (data.config) {
        publicConfig = { ...publicConfig, ...data.config };
      } else {
        publicConfig.tripTitle = data.tripTitle;
        publicConfig.tripSubtitle = data.tripSubtitle;
        publicConfig.mapsListUrl = data.mapsListUrl;
        publicConfig.buddies = data.buddies;
      }
      applyBranding();
      setSyncBadge(formatTimeLabel(data.updatedAt));
      if (!silent) renderApp();
      return true;
    } catch {
      if (!silent) setSyncBadge(t('syncFailed'), true);
      return false;
    }
  }

  function startPolling() {
    stopPolling();
    ui.pollTimer = setInterval(async () => {
      if (!ui.authenticated || document.hidden) return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
      const prevUpdated = state?.updatedAt;
      const ok = await refreshState({ silent: true });
      if (ok && state?.updatedAt !== prevUpdated) {
        renderApp();
        if (ui.openPoiId && !document.getElementById('poiModal').classList.contains('hidden')) {
          const form = document.getElementById('editPoiMetaForm');
          if (form && form.classList.contains('hidden')) {
            openPoiModal(ui.openPoiId);
          }
        }
      }
    }, 15000);
  }

  function stopPolling() {
    if (ui.pollTimer) {
      clearInterval(ui.pollTimer);
      ui.pollTimer = null;
    }
  }

  function renderGate() {
    document.getElementById('bootLoader').classList.add('hidden');
    applyBranding();
    document.getElementById('gateTitle').textContent = publicConfig.tripTitle;
    const picker = document.getElementById('gateBuddyPicker');
    if (picker) {
      if (!publicConfig.buddies.some((b) => b.id === ui.selectedLoginBuddy) && publicConfig.buddies.length) {
        ui.selectedLoginBuddy = publicConfig.buddies[0].id;
      }
      picker.innerHTML = publicConfig.buddies
        .map((b) => {
          const active = ui.selectedLoginBuddy === b.id;
          return `
            <button type="button" data-gbuddy="${esc(b.id)}"
              class="px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer"
              style="${
                active
                  ? `background:${esc(b.color)};color:#fff;border-color:${esc(b.color)};`
                  : 'background:#FAF6EE;color:#2C3333;border-color:#D8CFC0;'
              }">
              ${esc(b.name)}
            </button>
          `;
        })
        .join('');
      picker.querySelectorAll('button').forEach((btn) => {
        btn.onclick = () => {
          ui.selectedLoginBuddy = btn.dataset.gbuddy;
          renderGate();
        };
      });
    }

    if (ui.authenticated && state) {
      document.getElementById('gate').classList.add('hidden');
      document.getElementById('app').classList.remove('hidden');
      renderApp();
    } else {
      document.getElementById('gate').classList.remove('hidden');
      document.getElementById('app').classList.add('hidden');
    }
  }

  function renderBuddyBar() {
    const bar = document.getElementById('buddyBar');
    const b = getBuddy(state.currentBuddy);
    bar.innerHTML = `
      <span class="px-3 py-1 rounded-full text-xs font-semibold text-white inline-flex items-center gap-1.5" style="background:${esc(b.color)}">
        <span>👤 ${esc(b.name)}</span>
      </span>
    `;
  }

  function renderTabBadges() {
    const polls = state?.polls || [];
    const totalPolls = polls.length;
    const unvotedPolls = polls.filter((q) => (q.votes || {})[state.currentBuddy] === undefined).length;
    const pollsBadge = document.getElementById('badgePolls');
    if (pollsBadge) {
      const btn = pollsBadge.closest('button');
      if (totalPolls === 0) {
        pollsBadge.textContent = '0';
        pollsBadge.className = 'tab-badge tab-badge-muted';
        if (btn) btn.title = t('tipNoPolls');
      } else if (unvotedPolls > 0) {
        pollsBadge.textContent = t('badgeUnvoted', { n: unvotedPolls });
        pollsBadge.className = 'tab-badge tab-badge-alert';
        if (btn) btn.title = t('tipUnvotedPolls', { total: totalPolls, n: unvotedPolls });
      } else {
        pollsBadge.textContent = t('badgeDoneCount', { n: totalPolls });
        pollsBadge.className = 'tab-badge tab-badge-done';
        if (btn) btn.title = t('tipAllVotedPolls', { total: totalPolls });
      }
    }

    const todos = state?.todos || [];
    const totalTodos = todos.length;
    const pendingTodos = todos.filter((x) => !x.done).length;
    const todosBadge = document.getElementById('badgeTodos');
    if (todosBadge) {
      const btn = todosBadge.closest('button');
      if (totalTodos === 0) {
        todosBadge.textContent = '0';
        todosBadge.className = 'tab-badge tab-badge-muted';
        if (btn) btn.title = t('tipNoTodos');
      } else if (pendingTodos > 0) {
        todosBadge.textContent = t('badgePending', { n: pendingTodos });
        todosBadge.className = 'tab-badge tab-badge-alert';
        if (btn) btn.title = t('tipPendingTodos', { n: pendingTodos, total: totalTodos });
      } else {
        todosBadge.textContent = t('badgeAllDone');
        todosBadge.className = 'tab-badge tab-badge-done';
        if (btn) btn.title = t('tipAllDoneTodos', { total: totalTodos });
      }
    }
  }

  function renderTabs() {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const active = ui.activeTab === btn.dataset.tab;
      const isAction = btn.dataset.tabRow === 'action';
      btn.className = `tab-btn ${isAction ? 'tab-btn-action' : ''} ${active ? 'tab-btn-active' : ''} px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer transition ${
        active
          ? 'bg-[#3B6E8C] text-white border-[#3B6E8C] shadow-xs'
          : 'bg-[#FFFDF9] text-[#4B524E] border-[#E2D9C8] hover:bg-[#F3EDE0]'
      }`;
      btn.onclick = () => {
        ui.activeTab = btn.dataset.tab;
        saveUiPrefs();
        renderApp();
      };
    });
    renderTabBadges();
  }

  function buildProportionalSvg(visiblePois) {
    const mc = publicConfig.mapConfig || {};
    const vb = mc.viewBox || { width: 500, height: 600 };
    const mainPolys = Array.isArray(mc.mainPolygons) ? mc.mainPolygons : [];
    const islands = Array.isArray(mc.islands) ? mc.islands : [];
    const shadingEllipses = Array.isArray(mc.shadingEllipses) ? mc.shadingEllipses : [];
    const roads = Array.isArray(mc.roads) ? mc.roads : [];
    const decorations = Array.isArray(mc.decorations) ? mc.decorations : [];
    const landmarks = Array.isArray(mc.landmarks) ? mc.landmarks : [];
    const compass = mc.compass;

    const tc = publicConfig.theme?.colors || {};
    const mapSea = tc.mapSea || '#E5F1F5';
    const mapWave = tc.mapWave || '#CCE0E8';
    const mapReef = tc.mapReef || '#CBE6EA';
    const mapLand = tc.mapLand || '#E1EED9';
    const mapIsland = tc.mapIsland || '#DCEAD5';
    const mapLandStroke = tc.mapLandStroke || '#5F8575';

    return `
      <svg viewBox="0 0 ${vb.width} ${vb.height}" preserveAspectRatio="xMidYMid meet" style="width: 100%; height: 100%; display: block;" class="select-none">
        <defs>
          <pattern id="seaWaves" width="64" height="32" patternUnits="userSpaceOnUse">
            <path d="M0 16 Q 16 11 32 16 T 64 16" fill="none" stroke="${esc(mapWave)}" stroke-width="1.2"/>
          </pattern>
        </defs>
        <rect width="${vb.width}" height="${vb.height}" fill="${esc(mapSea)}"/>
        <rect width="${vb.width}" height="${vb.height}" fill="url(#seaWaves)" opacity="0.75"/>

        ${mainPolys
          .filter((p) => p.reefStrokeWidth)
          .map((p) => `<path d="${polyToSvgPath(p.coords)}" fill="${esc(mapReef)}" stroke="${esc(mapReef)}" stroke-width="${Number(p.reefStrokeWidth)}" stroke-linejoin="round"/>`)
          .join('')}
        ${islands
          .filter((p) => p.reefStrokeWidth)
          .map((p) => `<path d="${polyToSvgPath(p.coords)}" fill="${esc(mapReef)}" stroke="${esc(mapReef)}" stroke-width="${Number(p.reefStrokeWidth)}" stroke-linejoin="round"/>`)
          .join('')}

        ${
          compass
            ? `
          <g transform="translate(${Number(compass.x)}, ${Number(compass.y)})" opacity="0.85">
            <circle cx="0" cy="0" r="20" fill="${esc(tc.surface || '#FFFDF9')}" stroke="#8FB0BE" stroke-width="1.3"/>
            <text x="0" y="-6" text-anchor="middle" font-size="11" font-weight="bold" fill="${esc(tc.primary || '#3B6E8C')}">N</text>
            <path d="M0 -3 L4 8 L0 5 L-4 8 Z" fill="${esc(tc.accent || '#D4725B')}"/>
          </g>
        `
            : ''
        }

        ${islands
          .map((p) => `<path d="${polyToSvgPath(p.coords)}" fill="${esc(mapIsland)}" stroke="${esc(mapLandStroke)}" stroke-width="1.4" stroke-linejoin="round"/>`)
          .join('')}
        ${mainPolys
          .map((p) => `<path d="${polyToSvgPath(p.coords)}" fill="${esc(mapLand)}" stroke="${esc(mapLandStroke)}" stroke-width="2.2" stroke-linejoin="round"/>`)
          .join('')}

        ${shadingEllipses
          .map(
            (e) =>
              `<ellipse cx="${Number(e.cx)}" cy="${Number(e.cy)}" rx="${Number(e.rx)}" ry="${Number(e.ry)}" transform="rotate(${Number(e.rotate || 0)} ${Number(e.cx)} ${Number(e.cy)})" fill="${esc(e.fill || '#C6DEC0')}" opacity="${Number(e.opacity ?? 0.55)}"/>`
          )
          .join('')}

        ${roads
          .map(
            (r) =>
              `<path d="${polyToSvgPath(r.coords, false)}" fill="none" stroke="${esc(r.stroke || '#E0A96D')}" stroke-width="${Number(r.strokeWidth || 1.6)}" ${r.dashArray ? `stroke-dasharray="${esc(r.dashArray)}"` : ''} opacity="${Number(r.opacity ?? 0.8)}"/>`
          )
          .join('')}

        <g opacity="0.9">
          ${decorations
            .map((d) => {
              if (d.type === 'path') {
                return `<path d="${esc(d.d)}" fill="none" stroke="${esc(d.stroke || '#3B6E8C')}" stroke-width="${Number(d.strokeWidth || 1.2)}" ${d.dashArray ? `stroke-dasharray="${esc(d.dashArray)}"` : ''}/>`;
              }
              return `<text x="${Number(d.x)}" y="${Number(d.y)}" font-size="${Number(d.fontSize || 14)}" ${d.fill ? `fill="${esc(d.fill)}"` : ''} ${d.fontWeight ? `font-weight="${esc(d.fontWeight)}"` : ''}>${esc(d.content)}</text>`;
            })
            .join('')}
        </g>

        ${landmarks
          .map((lm) => {
            const pt = projectCoord(lm.lat, lm.lng);
            return `
            <g transform="translate(${pt.x}, ${pt.y})" opacity="0.78">
              <circle r="2.3" fill="#3E4742"/>
              <text x="6" y="4" font-size="11" fill="#3E4742" font-weight="600">${esc(lm.name)}</text>
            </g>
          `;
          })
          .join('')}

        ${visiblePois
          .map((p) => {
            const pt = projectCoord(p.lat, p.lng);
            const slot = getPoiScheduleSlot(p.id);
            return `
            <g class="map-pin cursor-pointer" data-poi="${esc(p.id)}" transform="translate(${pt.x}, ${pt.y})">
              <circle r="11" fill="${slot.color}" opacity="0.24"/>
              <circle r="6.5" fill="${slot.color}" stroke="#FFFDF9" stroke-width="2"/>
              <title>${esc(p.name)}（${esc(slot.label)}）</title>
            </g>
          `;
          })
          .join('')}
      </svg>
    `;
  }

  function renderMapHome() {
    const container = document.getElementById('tabContent');
    const days = getDays();
    const mc = publicConfig.mapConfig || {};
    const filters = [
      { key: 'all', label: t('mapFilterAll') },
      { key: 'scheduled', label: t('mapFilterScheduled', { n: days.length }) },
      { key: 'maps', label: t('mapFilterMaps') },
      { key: '餐廳', label: t('mapFilterFood') },
      { key: '酒店', label: t('mapFilterHotel') },
    ];

    const visiblePois = state.pois.filter((p) => {
      if (ui.mapFilter === 'all') return true;
      if (ui.mapFilter === 'scheduled') return getPoiScheduleSlot(p.id).key.startsWith('day');
      if (ui.mapFilter === 'maps') return p.fromMaps;
      return p.category === ui.mapFilter;
    });

    container.innerHTML = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section class="lg:col-span-8 bg-[#FFFDF9] border border-[#E2D9C8] rounded-3xl p-4 space-y-3 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-sm sm:text-base font-bold text-[#2C3333]">${esc(publicConfig.mapHeading || t('tabMap'))}</h2>
              <p class="text-xs text-[#6B726E]">${esc(publicConfig.mapSubtitle || t('headerTip'))}</p>
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${filters
                .map(
                  (f) => `
                <button type="button" data-mf="${f.key}"
                  class="mf-btn px-2.5 py-1 rounded-full text-xs border cursor-pointer transition ${
                    ui.mapFilter === f.key
                      ? 'bg-[#EBF1EC] border-[#5F8575] text-[#2F4D3F] font-semibold'
                      : 'bg-[#FAF6EE] border-[#D8CFC0] text-[#6B726E]'
                  }">${esc(f.label)}</button>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="w-full rounded-2xl border border-[#D4E2E7] bg-[#E5F1F5] overflow-hidden relative" style="aspect-ratio: ${esc(mc.aspectRatio || '5 / 6')}; min-height: 360px; max-height: 580px;">
            ${buildProportionalSvg(visiblePois)}
          </div>

          <div class="flex flex-wrap items-center gap-3 text-xs text-[#5C6460] pt-1">
            ${days.map((d) => `<span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full" style="background:${esc(d.accent)}"></span>${esc(d.short)}</span>`).join('')}
            <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-[#D69E2E]"></span>${esc(t('legendUnscheduled'))}</span>
            <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-[#8C928E]"></span>${esc(t('legendCandidate'))}</span>
            ${publicConfig.mapLegendNote ? `<span class="ml-auto text-[#8C928E]">${esc(publicConfig.mapLegendNote)}</span>` : ''}
          </div>
        </section>

        <aside class="lg:col-span-4 bg-[#FFFDF9] border border-[#E2D9C8] rounded-3xl p-4 space-y-3 shadow-sm flex flex-col lg:max-h-[620px]">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold">${esc(t('mapSideHeading', { n: visiblePois.length }))}</h3>
            <button type="button" id="quickAddPoiFromMap" class="text-xs px-2.5 py-1 rounded-lg bg-[#EBF1EC] text-[#3E5F4E] font-semibold cursor-pointer">
              ${esc(t('addPoiBtn'))}
            </button>
          </div>
          <div class="space-y-2 overflow-y-auto pr-1 flex-1">
            ${visiblePois
              .map((p) => {
                const slot = getPoiScheduleSlot(p.id);
                const loveCount = Object.values(p.votes || {}).filter((v) => v === 'love').length;
                return `
                <button type="button" data-poi="${esc(p.id)}" class="map-list-item w-full text-left p-2.5 rounded-2xl bg-[#FAF6EE] border border-[#E7DEC9] hover:border-[#3B6E8C] transition cursor-pointer space-y-1">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-semibold text-[#2C3333] truncate">${esc(p.name)}</span>
                    <span class="shrink-0 text-xs px-2 py-0.5 rounded-full text-white" style="background:${slot.color}">${esc(slot.label)}</span>
                  </div>
                  <div class="flex items-center justify-between text-xs text-[#6B726E]">
                    <span>${esc(p.area)} · ${esc(tVal(p.category))}${p.fromMaps ? ' · 📍Maps' : ''}</span>
                    <span>${loveCount ? `❤️ ${loveCount}` : ''} ${p.comments?.length ? `💬 ${p.comments.length}` : ''}</span>
                  </div>
                </button>
              `;
              })
              .join('')}
          </div>
        </aside>
      </div>
    `;

    container.querySelectorAll('.mf-btn').forEach((b) => {
      b.onclick = () => {
        ui.mapFilter = b.dataset.mf;
        saveUiPrefs();
        renderMapHome();
      };
    });
    container.querySelectorAll('.map-pin, .map-list-item').forEach((el) => {
      el.onclick = () => openPoiModal(el.dataset.poi);
    });
    document.getElementById('quickAddPoiFromMap').onclick = () => {
      ui.activeTab = 'pois';
      saveUiPrefs();
      renderApp();
      setTimeout(() => document.getElementById('toggleAddPoiBtn')?.click(), 50);
    };
  }

  function renderItinerary() {
    const days = getDays();
    const cols = [
      { key: 'unscheduled', short: t('slotUnscheduledShort'), title: t('slotUnscheduledTitle'), accent: '#D69E2E', isUnscheduled: true },
      ...days,
    ];

    const slotOptions = [
      { val: 'unscheduled', label: t('slotUnscheduledShort') },
      ...days.flatMap((d) => [
        { val: `${d.key}:am`, label: t('slotOptAm', { day: d.short }) },
        { val: `${d.key}:pm`, label: t('slotOptPm', { day: d.short }) },
        { val: `${d.key}:nearby`, label: t('slotOptNearby', { day: d.short }) },
      ]),
      { val: 'candidate', label: t('slotOptCandidate') },
    ];

    function renderItinCard(pid, currentSlotVal) {
      const p = getPoi(pid);
      if (!p) return '';
      const isClosedWarn = p.closed && p.closed.includes('⚠️');
      return `
        <div class="bg-[#FFFDF9] border border-[#E2D9C8] rounded-xl p-2.5 space-y-1.5 shadow-xs">
          <button type="button" data-poi="${esc(p.id)}" class="itin-open text-left text-xs font-bold text-[#2C3333] hover:text-[#3B6E8C] cursor-pointer block w-full">${esc(p.name)}</button>
          <div class="text-xs text-[#6B726E] space-y-0.5">
            <div>🕒 ${esc(p.hours || '—')}</div>
            ${isClosedWarn ? `<div class="text-[#C05246] font-medium">${esc(p.closed)}</div>` : ''}
          </div>
          <div class="pt-1 border-t border-[#F1EAE0]">
            <select data-pid="${esc(p.id)}" class="move-slot w-full text-xs px-2 py-1 rounded-lg bg-[#FAF6EE] border border-[#D8CFC0] cursor-pointer">
              ${slotOptions.map((opt) => `<option value="${opt.val}" ${opt.val === currentSlotVal ? 'selected' : ''}>${esc(opt.label)}</option>`).join('')}
            </select>
          </div>
        </div>
      `;
    }

    const container = document.getElementById('tabContent');
    container.innerHTML = `
      <div class="bg-[#FFFDF9] border border-[#E2D9C8] rounded-3xl p-4 space-y-3 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-sm sm:text-base font-bold">${esc(t('itinHeading'))}</h2>
            <p class="text-xs text-[#6B726E]">${esc(t('itinSubtitle'))}</p>
          </div>
        </div>

        <div class="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1">
          <span class="text-xs text-[#6B726E] shrink-0">${esc(t('quickJump'))}</span>
          ${cols
            .map((c) => {
              const count = c.isUnscheduled
                ? (state.itinerary.unscheduled || []).length
                : (state.itinerary[c.key]?.am?.length || 0) +
                  (state.itinerary[c.key]?.pm?.length || 0) +
                  (state.itinerary[c.key]?.nearby?.length || 0);
              return `
              <button type="button" data-jump="itin-col-${esc(c.key)}"
                class="jump-day-btn px-2.5 py-1 rounded-full text-xs font-medium border border-[#D8CFC0] bg-[#FAF6EE] hover:bg-[#EBF1EC] cursor-pointer transition shrink-0"
                style="color:${esc(c.accent)}">
                ${esc(c.short)} (${count})
              </button>
            `;
            })
            .join('')}
        </div>

        <div class="flex flex-col md:flex-row gap-3 md:overflow-x-auto pb-2">
          ${cols
            .map((c) => {
              if (c.isUnscheduled) {
                const ids = state.itinerary.unscheduled || [];
                return `
                <div id="itin-col-unscheduled" class="w-full md:w-72 md:shrink-0 bg-[#FAF6EE] border border-[#E2D9C8] rounded-2xl p-3 flex flex-col gap-2.5 scroll-mt-4">
                  <div class="flex items-center justify-between pb-2 border-b border-[#E2D9C8]">
                    <span class="text-xs font-bold" style="color:${esc(c.accent)}">${esc(c.title)}</span>
                    <span class="text-xs px-2 py-0.5 rounded-full bg-[#FFFDF9] border border-[#E2D9C8] text-[#6B726E]">${ids.length}</span>
                  </div>
                  <div class="space-y-2">
                    ${ids.length ? ids.map((pid) => renderItinCard(pid, 'unscheduled')).join('') : `<p class="text-xs text-[#8C928E] py-4 text-center">${esc(t('slotUnscheduledEmpty'))}</p>`}
                  </div>
                </div>
              `;
              }
              const dayObj = state.itinerary[c.key] || { am: [], pm: [], nearby: [] };
              const total = (dayObj.am?.length || 0) + (dayObj.pm?.length || 0) + (dayObj.nearby?.length || 0);
              const sections = [
                { pKey: 'am', title: t('slotAm'), ids: dayObj.am || [], empty: t('slotAmEmpty') },
                { pKey: 'pm', title: t('slotPm'), ids: dayObj.pm || [], empty: t('slotPmEmpty') },
                { pKey: 'nearby', title: t('slotNearby'), ids: dayObj.nearby || [], empty: t('slotNearbyEmpty') },
              ];
              return `
              <div id="itin-col-${esc(c.key)}" class="w-full md:w-76 md:shrink-0 bg-[#FAF6EE] border border-[#E2D9C8] rounded-2xl p-3 flex flex-col gap-3 scroll-mt-4">
                <div class="flex items-center justify-between pb-2 border-b border-[#E2D9C8]">
                  <span class="text-xs font-bold" style="color:${esc(c.accent)}">${esc(c.title)}</span>
                  <span class="text-xs px-2 py-0.5 rounded-full bg-[#FFFDF9] border border-[#E2D9C8] text-[#6B726E]">${total}</span>
                </div>
                ${sections
                  .map(
                    (sec) => `
                  <div class="space-y-1.5">
                    <div class="text-xs font-semibold text-[#5C6460]">${esc(sec.title)}</div>
                    ${
                      sec.ids.length
                        ? sec.ids.map((pid) => renderItinCard(pid, `${c.key}:${sec.pKey}`)).join('')
                        : `<div class="text-xs text-[#9BA09B] px-2.5 py-2 rounded-xl border border-dashed border-[#D8CFC0] text-center">${esc(sec.empty)}</div>`
                    }
                  </div>
                `
                  )
                  .join('')}
              </div>
            `;
            })
            .join('')}
        </div>
      </div>
    `;

    container.querySelectorAll('.jump-day-btn').forEach((b) => {
      b.onclick = () => {
        const target = document.getElementById(b.dataset.jump);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start', inline: 'start' });
      };
    });
    container.querySelectorAll('.itin-open').forEach((b) => {
      b.onclick = () => openPoiModal(b.dataset.poi);
    });
    container.querySelectorAll('.move-slot').forEach((sel) => {
      sel.onchange = async () => {
        try {
          const res = await api('/api/itinerary/assign', {
            method: 'PUT',
            body: JSON.stringify({ poiId: sel.dataset.pid, targetSlot: sel.value }),
          });
          state.itinerary = res.itinerary;
          renderItinerary();
          showToast(t('toastItinUpdated'));
        } catch (err) {
          showToast(err.message, true);
        }
      };
    });
  }

  function renderPois() {
    const filters = [
      { key: '全部', label: t('filterAll') },
      { key: 'Maps清單', label: t('filterMaps') },
      { key: '景點', label: t('catSight') },
      { key: '餐廳', label: t('catFood') },
      { key: '酒店', label: t('catHotel') },
    ];
    const list = state.pois.filter((p) => {
      const matchF = ui.poiFilter === '全部' || (ui.poiFilter === 'Maps清單' && p.fromMaps) || p.category === ui.poiFilter;
      const q = ui.poiSearch.trim().toLowerCase();
      const matchQ =
        !q ||
        (p.name || '').toLowerCase().includes(q) ||
        (p.area || '').toLowerCase().includes(q) ||
        (p.desc || '').toLowerCase().includes(q);
      return matchF && matchQ;
    });

    const container = document.getElementById('tabContent');
    container.innerHTML = `
      <div class="space-y-4">
        <div class="bg-[#FFFDF9] border border-[#E2D9C8] rounded-3xl p-4 space-y-3 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap gap-1.5">
              ${filters
                .map(
                  (f) => `
                <button type="button" data-pf="${f.key}" class="pf-btn px-3 py-1.5 rounded-full text-xs border cursor-pointer ${
                  ui.poiFilter === f.key ? 'bg-[#EBF1EC] border-[#5F8575] text-[#2F4D3F] font-semibold' : 'bg-[#FAF6EE] border-[#D8CFC0] text-[#6B726E]'
                }">${esc(f.label)}</button>
              `
                )
                .join('')}
            </div>
            <div class="flex items-center gap-2 w-full sm:w-auto">
              <input id="poiSearchInput" value="${esc(ui.poiSearch)}" placeholder="${esc(t('poiSearchPh'))}" class="flex-1 sm:w-48 px-3 py-1.5 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] text-xs" />
              <button id="toggleAddPoiBtn" type="button" class="px-3 py-1.5 rounded-xl bg-[#3B6E8C] text-white text-xs font-medium cursor-pointer shrink-0">${esc(t('addPoiBtn'))}</button>
            </div>
          </div>

          <form id="addPoiBox" class="hidden pt-3 border-t border-[#EFE8DA] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <input id="npName" required placeholder="${esc(t('poiNamePh'))}" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
            <div class="grid grid-cols-2 gap-2">
              <select id="npCat" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]">
                <option value="景點">${esc(t('catSight'))}</option>
                <option value="餐廳">${esc(t('catFood'))}</option>
                <option value="酒店">${esc(t('catHotel'))}</option>
              </select>
              <input id="npArea" placeholder="${esc(t('poiAreaPh'))}" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
            </div>
            <input id="npHours" placeholder="${esc(t('poiHoursPh'))}" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
            <input id="npClosed" placeholder="${esc(t('poiClosedPh'))}" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
            <input id="npDesc" placeholder="${esc(t('poiDescPh'))}" class="sm:col-span-2 px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
            <div class="sm:col-span-2 flex items-center justify-between gap-2">
              <span class="text-[#6B726E]">${esc(t('poiAutoHint'))}</span>
              <button type="submit" class="px-4 py-2 rounded-xl bg-[#5F8575] text-white font-medium cursor-pointer">${esc(t('poiAddSubmit'))}</button>
            </div>
          </form>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          ${list
            .map((p) => {
              const slot = getPoiScheduleSlot(p.id);
              const sLinks = getAutoSpecialLinks(p);
              const myVote = (p.votes || {})[state.currentBuddy];
              const loves = Object.entries(p.votes || {})
                .filter(([, v]) => v === 'love')
                .map(([k]) => getBuddy(k).name);
              return `
              <article class="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-xs">
                <div class="space-y-2">
                  <div class="flex flex-wrap items-center justify-between gap-1.5">
                    <span class="washi-tag text-xs px-2 py-0.5 rounded-r-md font-medium">${esc(tVal(p.category))} · ${esc(p.area)}</span>
                    <span class="text-xs px-2 py-0.5 rounded-full text-white" style="background:${slot.color}">${esc(slot.label)}</span>
                  </div>
                  <button type="button" data-poi="${esc(p.id)}" class="poi-open text-left text-sm font-bold text-[#2C3333] hover:text-[#3B6E8C] cursor-pointer">${esc(p.name)}</button>
                  <p class="text-xs text-[#6B726E] leading-relaxed">${esc(p.desc)}</p>
                  <div class="text-xs space-y-0.5 text-[#5C6460]">
                    <div>🕒 ${esc(p.hours || t('hoursUnknown'))}</div>
                    <div class="${p.closed?.includes('⚠️') ? 'text-[#C05246] font-semibold' : ''}">${esc(t('closedPrefix'))}${esc(p.closed || t('hoursUnknown'))}</div>
                  </div>
                  <div class="flex flex-wrap gap-1.5 pt-1">
                    <a href="${getGoogleMapsLink(p)}" target="_blank" rel="noopener noreferrer" class="text-xs px-2 py-1 rounded-lg bg-[#EBF1EC] text-[#3E5F4E] hover:opacity-85">${esc(t('googleMapsShort'))}</a>
                    ${sLinks.map((l) => `<a href="${l.url}" target="_blank" rel="noopener noreferrer" class="text-xs px-2 py-1 rounded-lg bg-[#F3EDE0] text-[#4B524E] hover:opacity-85">${esc(l.label)} ↗</a>`).join('')}
                  </div>
                </div>
                <div class="pt-2 border-t border-[#EFE8DA] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div class="flex gap-1">
                    <button type="button" data-poi="${esc(p.id)}" data-v="love" class="pv-btn px-2 py-1 rounded-lg border cursor-pointer ${myVote === 'love' ? 'bg-[#D4725B] text-white border-[#D4725B]' : 'bg-[#FAF6EE] border-[#D8CFC0]'}">❤️ ${loves.length || ''}</button>
                    <button type="button" data-poi="${esc(p.id)}" data-v="ok" class="pv-btn px-2 py-1 rounded-lg border cursor-pointer ${myVote === 'ok' ? 'bg-[#5F8575] text-white border-[#5F8575]' : 'bg-[#FAF6EE] border-[#D8CFC0]'}">👌</button>
                    <button type="button" data-poi="${esc(p.id)}" data-v="skip" class="pv-btn px-2 py-1 rounded-lg border cursor-pointer ${myVote === 'skip' ? 'bg-[#6B726E] text-white border-[#6B726E]' : 'bg-[#FAF6EE] border-[#D8CFC0]'}">⏭️</button>
                  </div>
                  <button type="button" data-poi="${esc(p.id)}" class="poi-open text-xs text-[#3B6E8C] font-medium hover:underline cursor-pointer">
                    ${esc(t('commentsDetailsBtn', { n: p.comments?.length || 0 }))}
                  </button>
                </div>
              </article>
            `;
            })
            .join('')}
        </div>
      </div>
    `;

    container.querySelectorAll('.pf-btn').forEach((b) => {
      b.onclick = () => {
        ui.poiFilter = b.dataset.pf;
        saveUiPrefs();
        renderPois();
      };
    });
    const searchInput = document.getElementById('poiSearchInput');
    searchInput.oninput = (e) => {
      ui.poiSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderPois();
      const next = document.getElementById('poiSearchInput');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    };
    document.getElementById('toggleAddPoiBtn').onclick = () => {
      document.getElementById('addPoiBox').classList.toggle('hidden');
    };
    document.getElementById('addPoiBox').onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById('npName').value.trim();
      if (!name) return;
      try {
        const res = await api('/api/pois', {
          method: 'POST',
          body: JSON.stringify({
            name,
            category: document.getElementById('npCat').value,
            area: document.getElementById('npArea').value.trim() || publicConfig.tripTitle,
            hours: document.getElementById('npHours').value.trim() || t('hoursUnknown'),
            closed: document.getElementById('npClosed').value.trim() || t('hoursUnknown'),
            desc: document.getElementById('npDesc').value.trim() || t('poiDefaultDesc'),
          }),
        });
        state.pois.unshift(res.poi);
        renderPois();
        showToast(t('toastPoiAdded'));
      } catch (err) {
        showToast(err.message, true);
      }
    };
    container.querySelectorAll('.pv-btn').forEach((b) => {
      b.onclick = async () => {
        try {
          const res = await api(`/api/pois/${encodeURIComponent(b.dataset.poi)}/vote`, {
            method: 'POST',
            body: JSON.stringify({ vote: b.dataset.v }),
          });
          const idx = state.pois.findIndex((x) => x.id === res.poi.id);
          if (idx >= 0) state.pois[idx] = res.poi;
          renderPois();
        } catch (err) {
          showToast(err.message, true);
        }
      };
    });
    container.querySelectorAll('.poi-open').forEach((b) => {
      b.onclick = () => openPoiModal(b.dataset.poi);
    });
  }

  function renderEvents() {
    const container = document.getElementById('tabContent');
    container.innerHTML = `
      <div class="space-y-4">
        <div class="bg-[#FFFDF9] border border-[#E2D9C8] rounded-3xl p-4 flex flex-wrap items-center justify-between gap-2 shadow-sm">
          <div>
            <h2 class="text-sm sm:text-base font-bold">${esc(publicConfig.eventsHeading || t('tabEvents'))}</h2>
            <p class="text-xs text-[#6B726E]">${esc(publicConfig.eventsSubtitle || '')}</p>
          </div>
          <button id="toggleAddEvBtn" type="button" class="px-3 py-1.5 rounded-xl bg-[#3B6E8C] text-white text-xs font-medium cursor-pointer">${esc(t('addEventBtn'))}</button>
        </div>

        <form id="addEvBox" class="hidden bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <input id="evTitle" required placeholder="${esc(t('evTitlePh'))}" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
          <input id="evPeriod" placeholder="${esc(t('evPeriodPh'))}" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
          <input id="evArea" placeholder="${esc(t('evAreaPh'))}" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
          <select id="evPoi" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]">
            <option value="">${esc(t('linkPoiOpt'))}</option>
            ${state.pois.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}
          </select>
          <input id="evDesc" placeholder="${esc(t('evDescPh'))}" class="sm:col-span-2 px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
          <div class="sm:col-span-2 flex justify-end">
            <button type="submit" class="px-4 py-2 rounded-xl bg-[#5F8575] text-white font-medium cursor-pointer">${esc(t('saveEventBtn'))}</button>
          </div>
        </form>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
          ${state.events
            .map((ev) => {
              const linkedPoi = ev.poiId ? getPoi(ev.poiId) : null;
              return `
              <article class="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-xs">
                <div class="space-y-2">
                  <div class="flex items-start justify-between gap-2">
                    <span class="stamp-badge inline-block text-xs px-2 py-0.5 rounded text-[#D4725B] font-semibold">${esc(ev.period)}</span>
                    <button type="button" data-del-ev="${esc(ev.id)}" class="del-ev text-xs text-[#9BA09B] hover:text-[#C05246] cursor-pointer">✕</button>
                  </div>
                  <h3 class="text-sm font-bold">${esc(ev.title)}</h3>
                  <div class="text-xs text-[#6B726E]">📍 ${esc(ev.area)}</div>
                  <p class="text-xs text-[#5C6460] leading-relaxed">${esc(ev.desc)}</p>
                </div>
                ${
                  linkedPoi
                    ? `
                  <div class="pt-2 border-t border-[#EFE8DA]">
                    <button type="button" data-poi="${esc(linkedPoi.id)}" class="ev-poi text-xs text-[#3B6E8C] font-medium hover:underline cursor-pointer">${esc(t('relatedPoiBtn', { name: linkedPoi.name }))}</button>
                  </div>
                `
                    : ''
                }
              </article>
            `;
            })
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('toggleAddEvBtn').onclick = () => document.getElementById('addEvBox').classList.toggle('hidden');
    document.getElementById('addEvBox').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const res = await api('/api/events', {
          method: 'POST',
          body: JSON.stringify({
            title: document.getElementById('evTitle').value.trim(),
            period: document.getElementById('evPeriod').value.trim() || 'TBD',
            area: document.getElementById('evArea').value.trim() || 'TBD',
            poiId: document.getElementById('evPoi').value,
            desc: document.getElementById('evDesc').value.trim(),
          }),
        });
        state.events.unshift(res.item);
        renderEvents();
        showToast(t('toastEventAdded'));
      } catch (err) {
        showToast(err.message, true);
      }
    };
    container.querySelectorAll('.del-ev').forEach((b) => {
      b.onclick = async () => {
        if (!confirm(t('confirmDeleteEvent'))) return;
        try {
          await api(`/api/events/${encodeURIComponent(b.dataset.delEv)}`, { method: 'DELETE' });
          state.events = state.events.filter((x) => x.id !== b.dataset.delEv);
          renderEvents();
          showToast(t('toastEventDeleted'));
        } catch (err) {
          showToast(err.message, true);
        }
      };
    });
    container.querySelectorAll('.ev-poi').forEach((b) => (b.onclick = () => openPoiModal(b.dataset.poi)));
  }

  function renderPosts() {
    const allTags = ['全部', ...new Set(state.posts.flatMap((p) => p.tags || []))];
    const list = state.posts.filter((p) => ui.postTagFilter === '全部' || (p.tags || []).includes(ui.postTagFilter));

    const container = document.getElementById('tabContent');
    container.innerHTML = `
      <div class="space-y-4">
        <div class="bg-[#FFFDF9] border border-[#E2D9C8] rounded-3xl p-4 space-y-3 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap gap-1.5">
              ${allTags
                .map(
                  (tag) => `
                <button type="button" data-pt="${esc(tag)}" class="pt-btn px-3 py-1 rounded-full text-xs border cursor-pointer ${
                  ui.postTagFilter === tag ? 'bg-[#EBF1EC] border-[#5F8575] text-[#2F4D3F] font-semibold' : 'bg-[#FAF6EE] border-[#D8CFC0] text-[#6B726E]'
                }">#${esc(tag === '全部' ? t('filterAll') : tag)}</button>
              `
                )
                .join('')}
            </div>
            <button id="toggleAddPostBtn" type="button" class="px-3 py-1.5 rounded-xl bg-[#3B6E8C] text-white text-xs font-medium cursor-pointer">${esc(t('addPostBtn'))}</button>
          </div>

          <form id="addPostBox" class="hidden pt-3 border-t border-[#EFE8DA] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <input id="wpTitle" required placeholder="${esc(t('postTitlePh'))}" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
            <input id="wpUrl" required placeholder="${esc(t('postUrlPh'))}" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
            <input id="wpTags" placeholder="${esc(t('postTagsPh'))}" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
            <select id="wpPoi" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]">
              <option value="">${esc(t('linkPoiOpt'))}</option>
              ${state.pois.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}
            </select>
            <input id="wpNote" placeholder="${esc(t('postNotePh'))}" class="sm:col-span-2 px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
            <div class="sm:col-span-2 flex justify-end">
              <button type="submit" class="px-4 py-2 rounded-xl bg-[#5F8575] text-white font-medium cursor-pointer">${esc(t('savePostBtn'))}</button>
            </div>
          </form>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${list
            .map((post) => {
              const linked = post.poiId ? getPoi(post.poiId) : null;
              return `
              <article class="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl p-4 space-y-2.5 shadow-xs">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex flex-wrap gap-1.5">
                    ${(post.tags || []).map((tag) => `<span class="washi-tag text-xs px-2 py-0.5 rounded-r-md">#${esc(tag)}</span>`).join('')}
                  </div>
                  <button type="button" data-del-post="${esc(post.id)}" class="del-post text-xs text-[#9BA09B] hover:text-[#C05246] cursor-pointer">✕</button>
                </div>
                <h3 class="text-sm font-bold">
                  <a href="${safeUrl(post.url)}" target="_blank" rel="noopener noreferrer" class="text-[#2C3333] hover:text-[#3B6E8C] underline decoration-[#D8CFC0]">${esc(post.title)} ↗</a>
                </h3>
                ${post.note ? `<p class="text-xs text-[#5C6460]">${esc(post.note)}</p>` : ''}
                ${
                  linked
                    ? `
                  <div class="pt-2 border-t border-[#EFE8DA]">
                    <button type="button" data-poi="${esc(linked.id)}" class="post-poi text-xs text-[#3B6E8C] font-medium hover:underline cursor-pointer">${esc(t('openRelatedPoi', { name: linked.name }))}</button>
                  </div>
                `
                    : ''
                }
              </article>
            `;
            })
            .join('')}
        </div>
      </div>
    `;

    container.querySelectorAll('.pt-btn').forEach((b) => {
      b.onclick = () => {
        ui.postTagFilter = b.dataset.pt;
        saveUiPrefs();
        renderPosts();
      };
    });
    document.getElementById('toggleAddPostBtn').onclick = () => document.getElementById('addPostBox').classList.toggle('hidden');
    document.getElementById('addPostBox').onsubmit = async (e) => {
      e.preventDefault();
      const tags = document
        .getElementById('wpTags')
        .value.split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      try {
        const res = await api('/api/posts', {
          method: 'POST',
          body: JSON.stringify({
            title: document.getElementById('wpTitle').value.trim(),
            url: document.getElementById('wpUrl').value.trim(),
            tags: tags.length ? tags : ['Ideas'],
            poiId: document.getElementById('wpPoi').value,
            note: document.getElementById('wpNote').value.trim(),
          }),
        });
        state.posts.unshift(res.item);
        renderPosts();
        showToast(t('toastPostAdded'));
      } catch (err) {
        showToast(err.message, true);
      }
    };
    container.querySelectorAll('.del-post').forEach((b) => {
      b.onclick = async () => {
        if (!confirm(t('confirmDeletePost'))) return;
        try {
          await api(`/api/posts/${encodeURIComponent(b.dataset.delPost)}`, { method: 'DELETE' });
          state.posts = state.posts.filter((x) => x.id !== b.dataset.delPost);
          renderPosts();
          showToast(t('toastPostDeleted'));
        } catch (err) {
          showToast(err.message, true);
        }
      };
    });
    container.querySelectorAll('.post-poi').forEach((b) => (b.onclick = () => openPoiModal(b.dataset.poi)));
  }

  function renderBookings() {
    const container = document.getElementById('tabContent');
    container.innerHTML = `
      <div class="space-y-4">
        <div class="bg-[#FFFDF9] border border-[#E2D9C8] rounded-3xl p-4 flex flex-wrap items-center justify-between gap-2 shadow-sm">
          <div>
            <h2 class="text-sm sm:text-base font-bold">${esc(t('bkHeading'))}</h2>
            <p class="text-xs text-[#6B726E]">${esc(t('bkSubtitle'))}</p>
          </div>
          <button id="toggleAddBkBtn" type="button" class="px-3 py-1.5 rounded-xl bg-[#3B6E8C] text-white text-xs font-medium cursor-pointer">${esc(t('addBkBtn'))}</button>
        </div>

        <form id="addBkBox" class="hidden bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <select id="bkType" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]">
            <option value="機票">✈️ ${esc(t('bkTypeFlight'))}</option>
            <option value="酒店">🏨 ${esc(t('bkTypeHotel'))}</option>
            <option value="租車">🚗 ${esc(t('bkTypeCar'))}</option>
            <option value="門票/活動">🎟️ ${esc(t('bkTypeTicket'))}</option>
            <option value="餐廳訂座">🥩 ${esc(t('bkTypeDining'))}</option>
          </select>
          <input id="bkTitle" required placeholder="${esc(t('bkTitlePh'))}" class="sm:col-span-2 px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
          <input id="bkDt" placeholder="${esc(t('bkDtPh'))}" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
          <input id="bkOwner" placeholder="${esc(t('bkOwnerPh'))}" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
          <select id="bkStatus" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]">
            <option value="已確認">✅ ${esc(t('bkStatusConfirmed'))}</option>
            <option value="待訂">⏳ ${esc(t('bkStatusPending'))}</option>
            <option value="已取消">❌ ${esc(t('bkStatusCancelled'))}</option>
          </select>
          <input id="bkRef" placeholder="${esc(t('bkRefPh'))}" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
          <input id="bkCost" placeholder="${esc(t('bkCostPh'))}" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
          <input id="bkUrl" placeholder="${esc(t('bkUrlPh'))}" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
          <input id="bkNote" placeholder="${esc(t('bkNotePh'))}" class="sm:col-span-3 px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
          <div class="sm:col-span-3 flex justify-end">
            <button type="submit" class="px-4 py-2 rounded-xl bg-[#5F8575] text-white font-medium cursor-pointer">${esc(t('saveBkBtn'))}</button>
          </div>
        </form>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${state.bookings
            .map((bk) => {
              const badgeColor =
                bk.status === '已確認'
                  ? 'bg-[#EBF1EC] text-[#3E5F4E]'
                  : bk.status === '待訂'
                  ? 'bg-[#FEF3C7] text-[#92400E]'
                  : 'bg-[#FEE2E2] text-[#991B1B]';
              return `
              <article class="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl p-4 space-y-2 shadow-xs text-xs">
                <div class="flex items-center justify-between gap-2">
                  <span class="washi-tag px-2 py-0.5 rounded-r-md font-medium">${esc(tVal(bk.type))}</span>
                  <div class="flex items-center gap-2">
                    <button type="button" data-bk-status="${esc(bk.id)}" class="bk-status-btn px-2 py-0.5 rounded-full font-semibold cursor-pointer ${badgeColor}" title="${esc(t('bkToggleStatusTitle'))}">${esc(tVal(bk.status))}</button>
                    <button type="button" data-del-bk="${esc(bk.id)}" class="del-bk text-[#9BA09B] hover:text-[#C05246] cursor-pointer">✕</button>
                  </div>
                </div>
                <h3 class="text-sm font-bold text-[#2C3333]">${esc(bk.title)}</h3>
                <div class="grid grid-cols-2 gap-1.5 text-[#5C6460]">
                  <div>🗓️ ${esc(bk.datetime || '—')}</div>
                  <div>👤 ${esc(t('bkOwnerLabel'))}${esc(bk.owner || '—')}</div>
                  <div>🔖 Ref：<code class="font-mono">${esc(bk.ref || '—')}</code></div>
                  <div>💴 ${esc(t('bkCostLabel'))}${esc(bk.cost || '—')}</div>
                </div>
                ${bk.note ? `<p class="text-[#6B726E] pt-1">${esc(bk.note)}</p>` : ''}
                ${bk.url ? `<div class="pt-1"><a href="${safeUrl(bk.url)}" target="_blank" rel="noopener noreferrer" class="text-[#3B6E8C] font-medium hover:underline">${esc(t('bkOpenLink'))}</a></div>` : ''}
              </article>
            `;
            })
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('toggleAddBkBtn').onclick = () => document.getElementById('addBkBox').classList.toggle('hidden');
    document.getElementById('addBkBox').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const res = await api('/api/bookings', {
          method: 'POST',
          body: JSON.stringify({
            type: document.getElementById('bkType').value,
            title: document.getElementById('bkTitle').value.trim(),
            datetime: document.getElementById('bkDt').value.trim(),
            owner: document.getElementById('bkOwner').value.trim(),
            status: document.getElementById('bkStatus').value,
            ref: document.getElementById('bkRef').value.trim(),
            cost: document.getElementById('bkCost').value.trim(),
            url: document.getElementById('bkUrl').value.trim(),
            note: document.getElementById('bkNote').value.trim(),
          }),
        });
        state.bookings.unshift(res.item);
        renderBookings();
        showToast(t('toastBkAdded'));
      } catch (err) {
        showToast(err.message, true);
      }
    };
    container.querySelectorAll('.bk-status-btn').forEach((b) => {
      b.onclick = async () => {
        const bk = state.bookings.find((x) => x.id === b.dataset.bkStatus);
        if (!bk) return;
        const order = ['待訂', '已確認', '已取消'];
        const nextStatus = order[(order.indexOf(bk.status) + 1) % order.length];
        try {
          const res = await api(`/api/bookings/${encodeURIComponent(bk.id)}`, {
            method: 'PATCH',
            body: JSON.stringify({ status: nextStatus }),
          });
          Object.assign(bk, res.item);
          renderBookings();
        } catch (err) {
          showToast(err.message, true);
        }
      };
    });
    container.querySelectorAll('.del-bk').forEach((b) => {
      b.onclick = async () => {
        if (!confirm(t('confirmDeleteBk'))) return;
        try {
          await api(`/api/bookings/${encodeURIComponent(b.dataset.delBk)}`, { method: 'DELETE' });
          state.bookings = state.bookings.filter((x) => x.id !== b.dataset.delBk);
          renderBookings();
          showToast(t('toastBkDeleted'));
        } catch (err) {
          showToast(err.message, true);
        }
      };
    });
  }

  function renderPolls() {
    renderTabBadges();
    const container = document.getElementById('tabContent');
    container.innerHTML = `
      <div class="space-y-4">
        <div class="bg-[#FFFDF9] border border-[#E2D9C8] rounded-3xl p-4 flex flex-wrap items-center justify-between gap-2 shadow-sm">
          <div>
            <h2 class="text-sm sm:text-base font-bold">${esc(t('pollHeading'))}</h2>
            <p class="text-xs text-[#6B726E]">${esc(t('pollSubtitle'))}</p>
          </div>
          <button id="toggleAddPollBtn" type="button" class="px-3 py-1.5 rounded-xl bg-[#3B6E8C] text-white text-xs font-medium cursor-pointer">${esc(t('addPollBtn'))}</button>
        </div>

        <form id="addPollBox" class="hidden bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl p-4 grid grid-cols-1 gap-3 text-xs">
          <input id="pollTitle" required placeholder="${esc(t('pollTitlePh'))}" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
          <textarea id="pollOptions" rows="3" required placeholder="${esc(t('pollOptionsPh'))}" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]"></textarea>
          <div class="flex justify-end">
            <button type="submit" class="px-4 py-2 rounded-xl bg-[#5F8575] text-white font-medium cursor-pointer">${esc(t('savePollBtn'))}</button>
          </div>
        </form>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          ${state.polls
            .map((q) => {
              const votes = q.votes || {};
              const myVote = votes[state.currentBuddy];
              return `
              <div class="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl p-4 space-y-3 shadow-xs">
                <div class="flex items-start justify-between gap-2">
                  <h3 class="text-sm font-bold">${esc(q.title)}</h3>
                  <button type="button" data-del-poll="${esc(q.id)}" class="del-poll text-xs text-[#9BA09B] hover:text-[#C05246] cursor-pointer">✕</button>
                </div>
                <div class="space-y-2">
                  ${(q.options || [])
                    .map((opt, idx) => {
                      const voters = Object.entries(votes)
                        .filter(([, v]) => v === idx)
                        .map(([k]) => getBuddy(k));
                      const isMine = myVote === idx;
                      return `
                      <button type="button" data-qid="${esc(q.id)}" data-idx="${idx}"
                        class="poll-opt w-full text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 cursor-pointer transition ${
                          isMine ? 'bg-[#EBF1EC] border-[#5F8575] font-semibold' : 'bg-[#FAF6EE] border-[#D8CFC0]'
                        }">
                        <span>${esc(opt)}</span>
                        <span class="flex flex-wrap gap-1 shrink-0">
                          ${voters.map((b) => `<span class="px-1.5 py-0.5 rounded text-white text-xs" style="background:${esc(b.color)}">${esc(b.name)}</span>`).join('')}
                        </span>
                      </button>
                    `;
                    })
                    .join('')}
                </div>
              </div>
            `;
            })
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('toggleAddPollBtn').onclick = () => document.getElementById('addPollBox').classList.toggle('hidden');
    document.getElementById('addPollBox').onsubmit = async (e) => {
      e.preventDefault();
      const options = document
        .getElementById('pollOptions')
        .value.split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (options.length < 2) {
        showToast(t('toastPollMinOpts'), true);
        return;
      }
      try {
        const res = await api('/api/polls', {
          method: 'POST',
          body: JSON.stringify({
            title: document.getElementById('pollTitle').value.trim(),
            options,
            votes: {},
          }),
        });
        state.polls.unshift(res.item);
        renderPolls();
        showToast(t('toastPollAdded'));
      } catch (err) {
        showToast(err.message, true);
      }
    };
    container.querySelectorAll('.del-poll').forEach((b) => {
      b.onclick = async () => {
        if (!confirm(t('confirmDeletePoll'))) return;
        try {
          await api(`/api/polls/${encodeURIComponent(b.dataset.delPoll)}`, { method: 'DELETE' });
          state.polls = state.polls.filter((x) => x.id !== b.dataset.delPoll);
          renderPolls();
          showToast(t('toastPollDeleted'));
        } catch (err) {
          showToast(err.message, true);
        }
      };
    });
    container.querySelectorAll('.poll-opt').forEach((btn) => {
      btn.onclick = async () => {
        try {
          const res = await api(`/api/polls/${encodeURIComponent(btn.dataset.qid)}/vote`, {
            method: 'POST',
            body: JSON.stringify({ optionIdx: Number(btn.dataset.idx) }),
          });
          const idx = state.polls.findIndex((x) => x.id === res.poll.id);
          if (idx >= 0) state.polls[idx] = res.poll;
          renderPolls();
        } catch (err) {
          showToast(err.message, true);
        }
      };
    });
  }

  function openPoiModal(poiId) {
    const p = getPoi(poiId);
    if (!p) return;
    ui.openPoiId = p.id;
    const days = getDays();
    const slot = getPoiScheduleSlot(p.id);
    const sLinks = getAutoSpecialLinks(p);
    const myVote = (p.votes || {})[state.currentBuddy];
    const loves = Object.entries(p.votes || {})
      .filter(([, v]) => v === 'love')
      .map(([k]) => getBuddy(k).name);

    const modal = document.getElementById('poiModal');
    const body = document.getElementById('poiModalBody');
    body.innerHTML = `
      <div class="flex items-start justify-between gap-3">
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="washi-tag text-xs px-2 py-0.5 rounded-r-md font-medium">${esc(tVal(p.category))} · ${esc(p.area)}</span>
            ${p.fromMaps ? `<span class="text-xs px-2 py-0.5 rounded-full bg-[#EBF1EC] text-[#3E5F4E] font-medium">📍 Maps Shared List</span>` : ''}
          </div>
          <h2 class="text-lg font-bold text-[#2C3333]">${esc(p.name)}</h2>
        </div>
        <button id="closePoiModal" type="button" class="text-base text-[#6B726E] hover:text-[#2C3333] cursor-pointer px-2">✕</button>
      </div>

      <p class="text-xs text-[#4B524E] leading-relaxed">${esc(p.desc)}</p>

      <div class="bg-[#FAF6EE] border border-[#E2D9C8] rounded-2xl p-3 text-xs space-y-1.5">
        <div>🕒 <strong>${esc(t('modalOpenHours'))}</strong>${esc(p.hours || t('hoursUnknown'))}</div>
        <div class="${p.closed?.includes('⚠️') ? 'text-[#C05246] font-semibold' : ''}">🗓️ <strong>${esc(t('modalClosedDay'))}</strong>${esc(p.closed || t('hoursUnknown'))}</div>
      </div>

      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-[#2C3333]">${esc(t('modalLinksHeading'))}</span>
          <button id="toggleEditPoiLinks" type="button" class="text-xs text-[#3B6E8C] hover:underline cursor-pointer">${esc(t('modalEditLinksBtn'))}</button>
        </div>
        <div class="flex flex-wrap gap-2">
          <a href="${getGoogleMapsLink(p)}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-xl bg-[#3B6E8C] text-white text-xs font-medium">
            ${esc(t('modalOpenMapsBtn'))}
          </a>
          ${sLinks
            .map(
              (l) => `
            <a href="${l.url}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-xl bg-[#F3EDE0] text-[#4B524E] text-xs font-medium">
              ${esc(l.label)} ${l.manual ? '' : esc(t('autoSearchTag'))} ↗
            </a>
          `
            )
            .join('')}
        </div>

        <form id="editPoiMetaForm" class="hidden pt-2 border-t border-[#EFE8DA] space-y-2 text-xs">
          <input id="epName" value="${esc(p.name || '')}" placeholder="${esc(t('modalNamePh'))}" class="w-full px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#D8CFC0]" />
          <input id="epHours" value="${esc(p.hours || '')}" placeholder="${esc(t('modalHoursPh'))}" class="w-full px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#D8CFC0]" />
          <input id="epClosed" value="${esc(p.closed || '')}" placeholder="${esc(t('modalClosedPh'))}" class="w-full px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#D8CFC0]" />
          <input id="epMaps" value="${esc(p.mapsUrl || '')}" placeholder="${esc(t('modalMapsPh'))}" class="w-full px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#D8CFC0]" />
          ${p.category === '餐廳' ? `<input id="epTabelog" value="${esc(p.specialLinks?.tabelog || '')}" placeholder="${esc(t('modalRestPh'))}" class="w-full px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#D8CFC0]" />` : ''}
          ${
            p.category === '酒店'
              ? `
            <input id="epBooking" value="${esc(p.specialLinks?.booking || '')}" placeholder="${esc(t('modalBookingPh'))}" class="w-full px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#D8CFC0]" />
            <input id="epJalan" value="${esc(p.specialLinks?.jalan || '')}" placeholder="${esc(t('modalJalanPh'))}" class="w-full px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#D8CFC0]" />
            <input id="epAgoda" value="${esc(p.specialLinks?.agoda || '')}" placeholder="${esc(t('modalAgodaPh'))}" class="w-full px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#D8CFC0]" />
          `
              : ''
          }
          <input id="epOfficial" value="${esc(p.specialLinks?.official || '')}" placeholder="${esc(t('modalOfficialPh'))}" class="w-full px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#D8CFC0]" />
          <div class="flex items-center justify-between pt-1">
            <button type="button" id="deletePoiBtn" class="px-3 py-1.5 rounded-lg border border-[#D8CFC0] text-[#C05246] cursor-pointer">${esc(t('modalDeletePoiBtn'))}</button>
            <button type="submit" class="px-3 py-1.5 rounded-lg bg-[#5F8575] text-white font-medium cursor-pointer">${esc(t('modalSaveEditBtn'))}</button>
          </div>
        </form>
      </div>

      <div class="pt-3 border-t border-[#EFE8DA] flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2 text-xs">
          <span class="font-semibold">${esc(t('modalAssignLabel'))}</span>
          <select id="modalSlotSelect" class="px-2.5 py-1.5 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] text-xs cursor-pointer">
            <option value="candidate" ${slot.key === 'candidate' ? 'selected' : ''}>${esc(t('modalCandidateOpt'))}</option>
            <option value="unscheduled" ${slot.key === 'unscheduled' ? 'selected' : ''}>${esc(t('modalUnschedOpt'))}</option>
            ${days
              .flatMap((d) => [
                `<option value="${esc(d.key)}:am" ${slot.key === `${d.key}:am` ? 'selected' : ''}>${esc(t('slotOptAm', { day: d.short }))}</option>`,
                `<option value="${esc(d.key)}:pm" ${slot.key === `${d.key}:pm` ? 'selected' : ''}>${esc(t('slotOptPm', { day: d.short }))}</option>`,
                `<option value="${esc(d.key)}:nearby" ${slot.key === `${d.key}:nearby` ? 'selected' : ''}>${esc(t('slotOptNearby', { day: d.short }))}</option>`,
              ])
              .join('')}
          </select>
        </div>
        <div class="flex gap-1.5 text-xs">
          <button type="button" data-mv="love" class="mv-btn px-2.5 py-1 rounded-lg border cursor-pointer ${myVote === 'love' ? 'bg-[#D4725B] text-white border-[#D4725B]' : 'bg-[#FAF6EE] border-[#D8CFC0]'}">${esc(t('voteLove'))} ${loves.length ? `(${esc(loves.join(', '))})` : ''}</button>
          <button type="button" data-mv="ok" class="mv-btn px-2.5 py-1 rounded-lg border cursor-pointer ${myVote === 'ok' ? 'bg-[#5F8575] text-white border-[#5F8575]' : 'bg-[#FAF6EE] border-[#D8CFC0]'}">${esc(t('voteOk'))}</button>
          <button type="button" data-mv="skip" class="mv-btn px-2.5 py-1 rounded-lg border cursor-pointer ${myVote === 'skip' ? 'bg-[#6B726E] text-white border-[#6B726E]' : 'bg-[#FAF6EE] border-[#D8CFC0]'}">⏭️</button>
        </div>
      </div>

      <div class="pt-3 border-t border-[#EFE8DA] space-y-2.5">
        <h3 class="text-xs font-bold text-[#2C3333]">${esc(t('commentsHeading'))}</h3>
        <div class="space-y-1.5 max-h-40 overflow-y-auto">
          ${
            p.comments && p.comments.length
              ? p.comments
                  .map((cm, idx) => {
                    const b = getBuddy(cm.buddy);
                    return `
                  <div class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#E7DEC9] text-xs flex items-start justify-between gap-2">
                    <div>
                      <span class="font-bold" style="color:${esc(b.color)}">${esc(b.name)}：</span>
                      <span>${esc(cm.text)}</span>
                      <span class="text-[#8C928E] ml-1">${esc(cm.time || '')}</span>
                    </div>
                    ${
                      cm.buddy === state.currentBuddy
                        ? `<button type="button" data-cid="${esc(cm.id || idx)}" class="del-comment text-[#8C928E] hover:text-[#C05246] cursor-pointer">✕</button>`
                        : ''
                    }
                  </div>
                `;
                  })
                  .join('')
              : `<p class="text-xs text-[#8C928E]">${esc(t('commentsEmpty', { name: getBuddy(state.currentBuddy).name }))}</p>`
          }
        </div>
        <form id="commentForm" class="flex gap-2">
          <input id="commentInput" placeholder="${esc(t('commentInputPh', { name: getBuddy(state.currentBuddy).name }))}" class="flex-1 px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] text-xs" />
          <button type="submit" class="px-3.5 py-2 rounded-xl bg-[#3B6E8C] text-white text-xs font-medium cursor-pointer">${esc(t('commentSubmitBtn'))}</button>
        </form>
      </div>
    `;

    modal.classList.remove('hidden');
    const close = () => {
      ui.openPoiId = null;
      modal.classList.add('hidden');
      renderApp();
    };
    document.getElementById('closePoiModal').onclick = close;
    modal.onclick = (e) => {
      if (e.target === modal) close();
    };

    document.getElementById('toggleEditPoiLinks').onclick = () => document.getElementById('editPoiMetaForm').classList.toggle('hidden');
    document.getElementById('editPoiMetaForm').onsubmit = async (e) => {
      e.preventDefault();
      const specialLinks = { ...(p.specialLinks || {}) };
      if (document.getElementById('epTabelog')) specialLinks.tabelog = document.getElementById('epTabelog').value.trim();
      if (document.getElementById('epBooking')) specialLinks.booking = document.getElementById('epBooking').value.trim();
      if (document.getElementById('epJalan')) specialLinks.jalan = document.getElementById('epJalan').value.trim();
      if (document.getElementById('epAgoda')) specialLinks.agoda = document.getElementById('epAgoda').value.trim();
      specialLinks.official = document.getElementById('epOfficial').value.trim();
      try {
        const res = await api(`/api/pois/${encodeURIComponent(p.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: document.getElementById('epName').value.trim() || p.name,
            hours: document.getElementById('epHours').value.trim(),
            closed: document.getElementById('epClosed').value.trim(),
            mapsUrl: document.getElementById('epMaps').value.trim(),
            specialLinks,
          }),
        });
        const idx = state.pois.findIndex((x) => x.id === p.id);
        if (idx >= 0) state.pois[idx] = res.poi;
        showToast(t('toastSavedEdit'));
        openPoiModal(p.id);
      } catch (err) {
        showToast(err.message, true);
      }
    };

    document.getElementById('deletePoiBtn').onclick = async () => {
      if (!confirm(t('confirmDeletePoi', { name: p.name }))) return;
      try {
        await api(`/api/pois/${encodeURIComponent(p.id)}`, { method: 'DELETE' });
        state.pois = state.pois.filter((x) => x.id !== p.id);
        await refreshState({ silent: true });
        showToast(t('toastDeletedPoi'));
        close();
      } catch (err) {
        showToast(err.message, true);
      }
    };

    document.getElementById('modalSlotSelect').onchange = async (e) => {
      const val = e.target.value === 'candidate' ? '' : e.target.value;
      try {
        const res = await api('/api/itinerary/assign', {
          method: 'PUT',
          body: JSON.stringify({ poiId: p.id, targetSlot: val }),
        });
        state.itinerary = res.itinerary;
        showToast(t('toastItinUpdated'));
        openPoiModal(p.id);
      } catch (err) {
        showToast(err.message, true);
      }
    };

    body.querySelectorAll('.mv-btn').forEach((b) => {
      b.onclick = async () => {
        try {
          const res = await api(`/api/pois/${encodeURIComponent(p.id)}/vote`, {
            method: 'POST',
            body: JSON.stringify({ vote: b.dataset.mv }),
          });
          const idx = state.pois.findIndex((x) => x.id === p.id);
          if (idx >= 0) state.pois[idx] = res.poi;
          openPoiModal(p.id);
        } catch (err) {
          showToast(err.message, true);
        }
      };
    });

    body.querySelectorAll('.del-comment').forEach((b) => {
      b.onclick = async () => {
        try {
          const res = await api(
            `/api/pois/${encodeURIComponent(p.id)}/comments/${encodeURIComponent(b.dataset.cid)}`,
            { method: 'DELETE' }
          );
          const idx = state.pois.findIndex((x) => x.id === p.id);
          if (idx >= 0) state.pois[idx] = res.poi;
          openPoiModal(p.id);
        } catch (err) {
          showToast(err.message, true);
        }
      };
    });

    document.getElementById('commentForm').onsubmit = async (e) => {
      e.preventDefault();
      const txt = document.getElementById('commentInput').value.trim();
      if (!txt) return;
      try {
        const res = await api(`/api/pois/${encodeURIComponent(p.id)}/comments`, {
          method: 'POST',
          body: JSON.stringify({ text: txt }),
        });
        const idx = state.pois.findIndex((x) => x.id === p.id);
        if (idx >= 0) state.pois[idx] = res.poi;
        openPoiModal(p.id);
      } catch (err) {
        showToast(err.message, true);
      }
    };
  }

  function renderSyncLogs(logs) {
    const el = document.getElementById('syncLogsList');
    if (!el) return;
    if (!logs || !logs.length) {
      el.innerHTML = `<p class="text-[#8C928E]">${esc(t('syncLogsEmpty'))}</p>`;
      return;
    }
    el.innerHTML = logs
      .map((l) => {
        const dt = new Date(l.createdAt);
        const timeStr = Number.isNaN(dt.getTime()) ? '' : `${dt.getMonth() + 1}/${dt.getDate()} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
        const color = l.status === 'ok' ? 'text-[#3E5F4E]' : 'text-[#92400E]';
        return `
          <div class="px-3 py-1.5 rounded-xl bg-[#FAF6EE] border border-[#E7DEC9] flex items-start justify-between gap-2">
            <span class="${color}">${esc(l.summary)}</span>
            <span class="text-[#8C928E] shrink-0">${timeStr}</span>
          </div>
        `;
      })
      .join('');
  }

  function renderTodos() {
    renderTabBadges();
    const todos = Array.isArray(state.todos) ? state.todos : [];
    const doneCount = todos.filter((x) => x.done).length;
    const filters = [
      { key: '全部', label: t('todoFilterAll') },
      { key: '未完成', label: t('todoFilterPending') },
      { key: '已完成', label: t('todoFilterDone') },
    ];
    const list = todos.filter((x) => {
      if (ui.todoFilter === '未完成') return !x.done;
      if (ui.todoFilter === '已完成') return Boolean(x.done);
      return true;
    });

    const container = document.getElementById('tabContent');
    container.innerHTML = `
      <div class="space-y-4">
        <div class="bg-[#FFFDF9] border border-[#E2D9C8] rounded-3xl p-4 space-y-3 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-sm sm:text-base font-bold">${esc(t('todoHeading'))}</h2>
              <p class="text-xs text-[#6B726E]">${esc(t('todoSubtitle'))}<strong>${doneCount} / ${todos.length}</strong></p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <div class="flex gap-1.5">
                ${filters
                  .map(
                    (f) => `
                  <button type="button" data-tf="${f.key}" class="tf-btn px-2.5 py-1 rounded-full text-xs border cursor-pointer ${
                    ui.todoFilter === f.key ? 'bg-[#EBF1EC] border-[#5F8575] text-[#2F4D3F] font-semibold' : 'bg-[#FAF6EE] border-[#D8CFC0] text-[#6B726E]'
                  }">${esc(f.label)}</button>
                `
                  )
                  .join('')}
              </div>
              <button id="toggleAddTodoBtn" type="button" class="px-3 py-1.5 rounded-xl bg-[#3B6E8C] text-white text-xs font-medium cursor-pointer">${esc(t('addTodoBtn'))}</button>
            </div>
          </div>

          <form id="addTodoBox" class="hidden pt-3 border-t border-[#EFE8DA] grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <input id="tdTitle" required placeholder="${esc(t('todoTitlePh'))}" class="sm:col-span-2 px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
            <select id="tdCat" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]">
              <option value="行前準備">🧳 ${esc(t('todoCatPrep'))}</option>
              <option value="預訂事項">📅 ${esc(t('todoCatBooking'))}</option>
              <option value="採購清單">🛍️ ${esc(t('todoCatShop'))}</option>
              <option value="其他">📌 ${esc(t('todoCatOther'))}</option>
            </select>
            <select id="tdOwner" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]">
              <option value="全員">👥 ${esc(t('todoOwnerAll'))}</option>
              ${(state.buddies || []).map((b) => `<option value="${esc(b.name)}">${esc(b.name)}</option>`).join('')}
            </select>
            <input id="tdDue" placeholder="${esc(t('todoDuePh'))}" class="sm:col-span-3 px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
            <div class="flex justify-end">
              <button type="submit" class="px-4 py-2 rounded-xl bg-[#5F8575] text-white font-medium cursor-pointer w-full sm:w-auto">${esc(t('todoAddSubmit'))}</button>
            </div>
          </form>
        </div>

        <div class="space-y-2.5">
          ${
            list.length
              ? list
                  .map((td) => {
                    if (ui.editingTodoId === td.id) {
                      const cats = ['行前準備', '預訂事項', '採購清單', '其他'];
                      const owners = ['全員', ...(state.buddies || []).map((b) => b.name)];
                      return `
                        <form data-edit-td-form="${esc(td.id)}" class="edit-td-form bg-[#FFFDF9] border-2 border-[#3B6E8C] rounded-2xl p-4 space-y-3 text-xs shadow-xs">
                          <div class="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                            <input name="title" required value="${esc(td.title || '')}" placeholder="${esc(t('todoTitlePh'))}" class="sm:col-span-2 px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
                            <select name="category" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]">
                              ${cats.map((c) => `<option value="${c}" ${td.category === c ? 'selected' : ''}>${esc(tVal(c))}</option>`).join('')}
                            </select>
                            <select name="owner" class="px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]">
                              ${owners.map((o) => `<option value="${esc(o)}" ${td.owner === o ? 'selected' : ''}>${esc(tVal(o))}</option>`).join('')}
                            </select>
                            <input name="due" value="${esc(td.due || '')}" placeholder="${esc(t('todoDuePh'))}" class="sm:col-span-4 px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0]" />
                          </div>
                          <div class="flex justify-end gap-2">
                            <button type="button" class="cancel-edit-td px-3 py-1.5 rounded-xl border border-[#D8CFC0] text-xs cursor-pointer">${esc(t('cancelBtn'))}</button>
                            <button type="submit" class="px-4 py-1.5 rounded-xl bg-[#5F8575] text-white text-xs font-medium cursor-pointer">${esc(t('saveChangesBtn'))}</button>
                          </div>
                        </form>
                      `;
                    }
                    return `
                  <div class="bg-[#FFFDF9] border border-[#E2D9C8] rounded-2xl px-4 py-3 flex items-start justify-between gap-3 shadow-xs">
                    <label class="flex items-start gap-3 flex-1 cursor-pointer min-w-0">
                      <input type="checkbox" data-td-toggle="${esc(td.id)}" ${td.done ? 'checked' : ''} class="td-check mt-0.5 w-4 h-4 accent-[#5F8575] cursor-pointer shrink-0" />
                      <div class="min-w-0 space-y-1">
                        <div class="text-sm font-semibold ${td.done ? 'line-through text-[#8C928E]' : 'text-[#2C3333]'}">${esc(td.title)}</div>
                        <div class="flex flex-wrap items-center gap-2 text-xs text-[#6B726E]">
                          ${td.category ? `<span class="washi-tag px-2 py-0.5 rounded-r-md">${esc(tVal(td.category))}</span>` : ''}
                          ${td.owner ? `<span>👤 ${esc(tVal(td.owner))}</span>` : ''}
                          ${td.due ? `<span>🗓️ ${esc(td.due)}</span>` : ''}
                        </div>
                      </div>
                    </label>
                    <div class="flex items-center gap-1.5 shrink-0">
                      <button type="button" data-edit-td="${esc(td.id)}" class="edit-td text-xs px-2 py-1 rounded-lg bg-[#F3EDE0] text-[#4B524E] hover:opacity-85 cursor-pointer">✏️</button>
                      <button type="button" data-del-td="${esc(td.id)}" class="del-td text-xs text-[#9BA09B] hover:text-[#C05246] cursor-pointer px-1">✕</button>
                    </div>
                  </div>
                `;
                  })
                  .join('')
              : `<div class="bg-[#FFFDF9] border border-dashed border-[#D8CFC0] rounded-2xl py-8 text-center text-xs text-[#8C928E]">${esc(t('todoEmpty'))}</div>`
          }
        </div>
      </div>
    `;

    container.querySelectorAll('.tf-btn').forEach((b) => {
      b.onclick = () => {
        ui.todoFilter = b.dataset.tf;
        renderTodos();
      };
    });
    document.getElementById('toggleAddTodoBtn').onclick = () => document.getElementById('addTodoBox').classList.toggle('hidden');
    document.getElementById('addTodoBox').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const res = await api('/api/todos', {
          method: 'POST',
          body: JSON.stringify({
            title: document.getElementById('tdTitle').value.trim(),
            category: document.getElementById('tdCat').value,
            owner: document.getElementById('tdOwner').value,
            due: document.getElementById('tdDue').value.trim(),
            done: false,
          }),
        });
        if (!Array.isArray(state.todos)) state.todos = [];
        state.todos.unshift(res.item);
        renderTodos();
        showToast(t('toastTodoAdded'));
      } catch (err) {
        showToast(err.message, true);
      }
    };
    container.querySelectorAll('.edit-td').forEach((b) => {
      b.onclick = () => {
        ui.editingTodoId = b.dataset.editTd;
        renderTodos();
      };
    });
    container.querySelectorAll('.cancel-edit-td').forEach((b) => {
      b.onclick = () => {
        ui.editingTodoId = null;
        renderTodos();
      };
    });
    container.querySelectorAll('.edit-td-form').forEach((form) => {
      form.onsubmit = async (e) => {
        e.preventDefault();
        const id = form.dataset.editTdForm;
        const td = (state.todos || []).find((x) => x.id === id);
        if (!td) return;
        const fd = new FormData(form);
        const title = String(fd.get('title') || '').trim();
        if (!title) return;
        try {
          const res = await api(`/api/todos/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            body: JSON.stringify({
              title,
              category: String(fd.get('category') || '行前準備'),
              owner: String(fd.get('owner') || '全員'),
              due: String(fd.get('due') || '').trim(),
            }),
          });
          Object.assign(td, res.item);
          ui.editingTodoId = null;
          renderTodos();
          showToast(t('toastTodoUpdated'));
        } catch (err) {
          showToast(err.message, true);
        }
      };
    });
    container.querySelectorAll('.td-check').forEach((chk) => {
      chk.onchange = async () => {
        const td = (state.todos || []).find((x) => x.id === chk.dataset.tdToggle);
        if (!td) return;
        const nextDone = chk.checked;
        try {
          const res = await api(`/api/todos/${encodeURIComponent(td.id)}`, {
            method: 'PATCH',
            body: JSON.stringify({ done: nextDone }),
          });
          Object.assign(td, res.item);
          renderTodos();
        } catch (err) {
          chk.checked = !nextDone;
          showToast(err.message, true);
        }
      };
    });
    container.querySelectorAll('.del-td').forEach((b) => {
      b.onclick = async () => {
        if (!confirm(t('confirmDeleteTodo'))) return;
        try {
          await api(`/api/todos/${encodeURIComponent(b.dataset.delTd)}`, { method: 'DELETE' });
          state.todos = (state.todos || []).filter((x) => x.id !== b.dataset.delTd);
          if (ui.editingTodoId === b.dataset.delTd) ui.editingTodoId = null;
          renderTodos();
          showToast(t('toastTodoDeleted'));
        } catch (err) {
          showToast(err.message, true);
        }
      };
    });
  }

  function renderApp() {
    if (!state) return;
    document.getElementById('tripTitleDisplay').textContent = state.tripTitle;
    document.getElementById('tripSubtitleDisplay').textContent = state.tripSubtitle || '';
    document.getElementById('mapsListHeaderLink').href = safeUrl(state.mapsListUrl);
    renderBuddyBar();
    renderTabs();
    if (ui.activeTab === 'map') renderMapHome();
    else if (ui.activeTab === 'itinerary') renderItinerary();
    else if (ui.activeTab === 'pois') renderPois();
    else if (ui.activeTab === 'events') renderEvents();
    else if (ui.activeTab === 'posts') renderPosts();
    else if (ui.activeTab === 'bookings') renderBookings();
    else if (ui.activeTab === 'todos') renderTodos();
    else renderPolls();
  }

  // --- Wire Static Controls ---
  document.getElementById('gateForm').onsubmit = async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('gateError');
    const btn = document.getElementById('loginSubmitBtn');
    const passcode = document.getElementById('passcodeInput').value.trim();
    errEl.classList.add('hidden');
    btn.disabled = true;
    try {
      await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ buddy: ui.selectedLoginBuddy, passcode }),
      });
      document.getElementById('passcodeInput').value = '';
      ui.authenticated = true;
      await refreshState({ silent: true });
      startPolling();
      renderGate();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
    }
  };

  document.getElementById('logoutBtn').onclick = async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {}
    ui.authenticated = false;
    state = null;
    stopPolling();
    renderGate();
  };

  document.getElementById('editSettingsBtn').onclick = () => {
    document.getElementById('settingTripName').value = state.tripTitle;
    document.getElementById('settingTripSubtitle').value = state.tripSubtitle || '';
    const mapsInput = document.getElementById('settingMapsListUrl');
    if (mapsInput) mapsInput.value = state.mapsListUrl || publicConfig.mapsListUrl || '';
    const themeSel = document.getElementById('settingThemeSelect');
    if (themeSel) {
      const list = publicConfig.availableThemes || [];
      themeSel.innerHTML = list
        .map(
          (th) => `<option value="${esc(th.id)}" ${th.id === publicConfig.themeId ? 'selected' : ''}>${esc(th.name)}</option>`
        )
        .join('');
    }
    document.getElementById('buddyNameInputs').innerHTML = state.buddies
      .map(
        (b) => `
      <input data-bid="${esc(b.id)}" data-color="${esc(b.color)}" value="${esc(b.name)}" class="bname-in px-3 py-1.5 rounded-xl bg-[#FAF6EE] border border-[#D8CFC0] text-xs" />
    `
      )
      .join('');
    document.getElementById('settingsModal').classList.remove('hidden');
  };
  document.getElementById('closeSettingsBtn').onclick = () => document.getElementById('settingsModal').classList.add('hidden');
  document.getElementById('cancelSettingsBtn').onclick = () => document.getElementById('settingsModal').classList.add('hidden');
  document.getElementById('settingsForm').onsubmit = async (e) => {
    e.preventDefault();
    const buddies = Array.from(document.querySelectorAll('.bname-in')).map((inp) => ({
      id: inp.dataset.bid,
      name: inp.value.trim() || inp.dataset.bid,
      color: inp.dataset.color,
    }));
    const themeId = document.getElementById('settingThemeSelect')?.value;
    const mapsListUrl = document.getElementById('settingMapsListUrl')?.value.trim();
    if (mapsListUrl && !/^https?:\/\//i.test(mapsListUrl)) {
      showToast(t('toastInvalidUrl'), true);
      return;
    }
    try {
      const res = await api('/api/meta', {
        method: 'PATCH',
        body: JSON.stringify({
          tripTitle: document.getElementById('settingTripName').value.trim(),
          tripSubtitle: document.getElementById('settingTripSubtitle').value.trim(),
          themeId,
          ...(mapsListUrl ? { mapsListUrl } : {}),
          buddies,
        }),
      });
      publicConfig = { ...publicConfig, ...res.meta };
      state.tripTitle = res.meta.tripTitle;
      state.tripSubtitle = res.meta.tripSubtitle;
      state.mapsListUrl = res.meta.mapsListUrl;
      state.buddies = res.meta.buddies;
      applyBranding();
      document.getElementById('settingsModal').classList.add('hidden');
      renderApp();
      showToast(t('toastSettingsSaved'));
    } catch (err) {
      showToast(err.message, true);
    }
  };

  document.getElementById('openMapsSyncBtn').onclick = async () => {
    document.getElementById('mapsSyncUrlInput').value = state.mapsListUrl || publicConfig.mapsListUrl;
    document.getElementById('mapsSyncMsg').classList.add('hidden');
    document.getElementById('mapsSyncModal').classList.remove('hidden');
    try {
      const res = await api('/api/sync/logs');
      renderSyncLogs(res.logs);
    } catch {}
  };
  document.getElementById('saveMapsUrlBtn').onclick = async () => {
    const url = document.getElementById('mapsSyncUrlInput').value.trim();
    const msg = document.getElementById('mapsSyncMsg');
    if (!url || !/^https?:\/\//i.test(url)) {
      msg.textContent = `❌ ${t('toastInvalidUrl')}`;
      msg.className = 'text-xs p-2.5 rounded-xl bg-[#FEE2E2] border border-[#F5B7B1] text-[#C05246]';
      msg.classList.remove('hidden');
      return;
    }
    try {
      const res = await api('/api/meta', { method: 'PATCH', body: JSON.stringify({ mapsListUrl: url }) });
      publicConfig = { ...publicConfig, ...res.meta };
      state.mapsListUrl = res.meta.mapsListUrl;
      renderApp();
      msg.textContent = t('mapsUrlSaved');
      msg.className = 'text-xs p-2.5 rounded-xl bg-[#EBF1EC] border border-[#CBDAC9] text-[#3E5F4E]';
      msg.classList.remove('hidden');
      showToast(t('toastMapsUrlSaved'));
    } catch (err) {
      msg.textContent = `❌ ${err.message}`;
      msg.className = 'text-xs p-2.5 rounded-xl bg-[#FEE2E2] border border-[#F5B7B1] text-[#C05246]';
      msg.classList.remove('hidden');
    }
  };
  document.getElementById('closeMapsSyncBtn').onclick = () => document.getElementById('mapsSyncModal').classList.add('hidden');
  document.getElementById('mapsSyncModal').onclick = (e) => {
    if (e.target === e.currentTarget) document.getElementById('mapsSyncModal').classList.add('hidden');
  };
  document.getElementById('runAutoMapsSyncBtn').onclick = async () => {
    const msg = document.getElementById('mapsSyncMsg');
    const url = document.getElementById('mapsSyncUrlInput').value.trim();
    msg.textContent = t('mapsSyncConnecting');
    msg.className = 'text-xs p-2.5 rounded-xl bg-[#FAF6EE] border border-[#E2D9C8] text-[#5C6460]';
    msg.classList.remove('hidden');
    try {
      const res = await api('/api/sync/maps-list', { method: 'POST', body: JSON.stringify({ url }) });
      renderSyncLogs(res.logs);
      if (res.ok) {
        msg.textContent = `✅ ${res.summary}`;
        msg.className = 'text-xs p-2.5 rounded-xl bg-[#EBF1EC] border border-[#CBDAC9] text-[#3E5F4E]';
        await refreshState();
      } else {
        msg.textContent = `⚠️ ${res.message}`;
        msg.className = 'text-xs p-2.5 rounded-xl bg-[#FEF3C7] border border-[#F5D78A] text-[#92400E]';
      }
    } catch (err) {
      msg.textContent = `❌ ${err.message}`;
      msg.className = 'text-xs p-2.5 rounded-xl bg-[#FEE2E2] border border-[#F5B7B1] text-[#C05246]';
    }
  };
  document.getElementById('importMapsPasteBtn').onclick = async () => {
    const raw = document.getElementById('mapsPasteInput').value.trim();
    const msg = document.getElementById('mapsSyncMsg');
    if (!raw) {
      showToast(t('toastPasteEmpty'), true);
      return;
    }
    try {
      const res = await api('/api/sync/import-places', { method: 'POST', body: JSON.stringify({ raw }) });
      document.getElementById('mapsPasteInput').value = '';
      renderSyncLogs(res.logs);
      msg.textContent = `✅ ${res.summary}`;
      msg.className = 'text-xs p-2.5 rounded-xl bg-[#EBF1EC] border border-[#CBDAC9] text-[#3E5F4E]';
      msg.classList.remove('hidden');
      await refreshState();
    } catch (err) {
      msg.textContent = `❌ ${err.message}`;
      msg.className = 'text-xs p-2.5 rounded-xl bg-[#FEE2E2] border border-[#F5B7B1] text-[#C05246]';
      msg.classList.remove('hidden');
    }
  };

  document.getElementById('openJsonBtn').onclick = async () => {
    const m = document.getElementById('jsonMsg');
    m.classList.add('hidden');
    syncExportLinks();
    try {
      const snap = await api('/api/ui/export');
      document.getElementById('jsonTextarea').value = JSON.stringify(snap, null, 2);
      document.getElementById('jsonModal').classList.remove('hidden');
    } catch (err) {
      showToast(err.message, true);
    }
  };
  document.getElementById('closeJsonBtn').onclick = () => document.getElementById('jsonModal').classList.add('hidden');
  document.getElementById('copyJsonBtn').onclick = async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById('jsonTextarea').value);
      const m = document.getElementById('jsonMsg');
      m.textContent = t('jsonCopied');
      m.className = 'text-xs text-[#3E5F4E]';
      m.classList.remove('hidden');
    } catch {}
  };
  document.getElementById('mergeJsonBtn').onclick = async () => {
    const m = document.getElementById('jsonMsg');
    try {
      const parsed = JSON.parse(document.getElementById('jsonTextarea').value);
      const res = await api('/api/ui/import', { method: 'POST', body: JSON.stringify({ mode: 'merge', data: parsed }) });
      await refreshState();
      document.getElementById('jsonModal').classList.add('hidden');
      showToast(t('toastJsonMerged', { added: res.addedPois, updated: res.updatedPois }));
    } catch (err) {
      m.textContent = t('jsonImportFail', { msg: err.message });
      m.className = 'text-xs text-[#C05246]';
      m.classList.remove('hidden');
    }
  };
  document.getElementById('importJsonBtn').onclick = async () => {
    const m = document.getElementById('jsonMsg');
    if (!confirm(t('confirmReplaceJson'))) return;
    try {
      const parsed = JSON.parse(document.getElementById('jsonTextarea').value);
      await api('/api/ui/import', { method: 'POST', body: JSON.stringify({ mode: 'replace', data: parsed }) });
      await refreshState();
      document.getElementById('jsonModal').classList.add('hidden');
      showToast(t('toastJsonReplaced'));
    } catch (err) {
      m.textContent = t('jsonImportFail', { msg: err.message });
      m.className = 'text-xs text-[#C05246]';
      m.classList.remove('hidden');
    }
  };
  document.getElementById('resetAllBtn').onclick = async () => {
    if (!confirm(t('confirmResetSeed'))) return;
    try {
      await api('/api/ui/reset', { method: 'POST' });
      await refreshState();
      document.getElementById('jsonModal').classList.add('hidden');
      showToast(t('toastResetDone'));
    } catch (err) {
      showToast(err.message, true);
    }
  };

  async function boot() {
    initLangSelectors();
    applyStaticI18n();
    try {
      const cfg = await fetch('/api/public/config').then((r) => r.json());
      if (cfg?.buddies) publicConfig = { ...publicConfig, ...cfg };
      applyBranding();
    } catch {}
    try {
      const me = await fetch('/api/auth/me', { credentials: 'same-origin' }).then((r) => r.json());
      if (me?.authenticated) {
        ui.authenticated = true;
        await refreshState({ silent: true });
        startPolling();
      }
    } catch {}
    renderGate();
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && ui.authenticated) {
      refreshState({ silent: true }).then((ok) => ok && renderApp());
    }
  });

  boot();
})();
