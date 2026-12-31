#!/usr/bin/env node
// Standalone server-side script to trigger Google Maps Shared List sync.
// Usage:
//   BASE_URL=http://localhost:3000 AI_API_TOKEN=xxx node scripts/sync-maps-list.mjs
// Can be scheduled via cron, systemd timer, GitHub Actions, or Cloud Scheduler.

const baseUrl = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
const token = process.env.AI_API_TOKEN || '';
const listUrl = process.env.MAPS_LIST_URL || '';

if (!token) {
  console.error('Missing AI_API_TOKEN environment variable.');
  process.exit(1);
}

const body = listUrl ? { url: listUrl } : {};

const resp = await fetch(`${baseUrl}/api/sync/maps-list`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  },
  body: JSON.stringify(body),
});

const data = await resp.json().catch(() => ({}));
if (!resp.ok) {
  console.error(`Sync request failed (${resp.status}):`, data.error || data);
  process.exit(1);
}

console.log(JSON.stringify({ ok: data.ok, summary: data.summary || data.message, needsFallback: Boolean(data.needsFallback) }, null, 2));
