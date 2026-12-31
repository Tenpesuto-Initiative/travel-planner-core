import crypto from 'node:crypto';

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getCookieName(tripId = 'default') {
  const safeId = String(tripId || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `planner_${safeId}_session`;
}

export function getAuthConfig() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    sharedPasscode: process.env.SHARED_PASSCODE || '1234',
    sessionSecret: process.env.SESSION_SECRET || 'planner-local-dev-secret-change-before-deploy',
    aiApiToken: process.env.AI_API_TOKEN || 'planner-ai-dev-token-change-before-deploy',
    isProd,
  };
}

export function verifyPasscode(input) {
  const { sharedPasscode } = getAuthConfig();
  return safeEqual(String(input || '').trim(), String(sharedPasscode).trim());
}

export function parseCookies(cookieHeader) {
  const result = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function signPayload(payloadB64, secret) {
  return crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
}

export function createSessionToken(buddyId, tripId = 'default') {
  const { sessionSecret } = getAuthConfig();
  const now = Date.now();
  const payload = {
    tripId: String(tripId),
    buddy: String(buddyId),
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayload(payloadB64, sessionSecret);
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token, expectedTripId = null) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const { sessionSecret } = getAuthConfig();
  const expectedSig = signPayload(payloadB64, sessionSecret);
  if (!safeEqual(sig, expectedSig)) return null;
  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload.buddy || !payload.exp || Date.now() > payload.exp) return null;
    if (expectedTripId && payload.tripId && payload.tripId !== String(expectedTripId)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function getSessionFromReq(req, tripId = 'default') {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[getCookieName(tripId)];
  return verifySessionToken(token, tripId);
}

export function buildSessionCookieHeader(req, buddyId, tripId = 'default') {
  const cookieName = getCookieName(tripId);
  const token = createSessionToken(buddyId, tripId);
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  const isHttps =
    req.headers['x-forwarded-proto'] === 'https' ||
    (process.env.NODE_ENV === 'production' && req.headers.host && !req.headers.host.startsWith('localhost'));
  const parts = [
    `${cookieName}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function buildClearSessionCookieHeader(tripId = 'default') {
  return `${getCookieName(tripId)}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

export function verifyAiToken(req) {
  const { aiApiToken } = getAuthConfig();
  const authHeader = req.headers.authorization || '';
  let provided = '';
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    provided = authHeader.slice(7).trim();
  } else if (req.headers['x-api-key']) {
    provided = String(req.headers['x-api-key']).trim();
  }
  if (!provided) return false;
  return safeEqual(provided, aiApiToken);
}
