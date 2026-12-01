'use strict';

const path = require('path');
const jwt = require('jsonwebtoken');
const { getUserState } = require('../utils/tokenVersionCache');
const { getTrustedClientIp } = require('../utils/loginRateLimit');
const { getJwtSecret } = require('../config/secrets');

const ADMIN_BASE = (process.env.ADMIN_PATH || '/admin').replace(/\/+$/, '') || '/admin';

function getClientIp(req) {
  if (req.headers['cf-connecting-ip'] && req.app?.get('trust proxy')) {
    return String(req.headers['cf-connecting-ip']).trim();
  }
  return getTrustedClientIp(req);
}

function isIpAllowed(req) {
  const rawList = (process.env.ADMIN_IP_ALLOWLIST || '').trim();
  if (!rawList) return true;
  const allowed = rawList.split(',').map((s) => s.trim()).filter(Boolean);
  if (!allowed.length) return true;
  return allowed.includes(getClientIp(req));
}

function isCloudflareAccessValid(req) {
  if (process.env.ADMIN_REQUIRE_CF_ACCESS !== 'true') return true;
  return Boolean(req.headers['cf-access-jwt-assertion']);
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      if (key) cookies[key] = decodeURIComponent(val);
    }
  });
  return cookies;
}

function sendSimple404(req, res) {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', 'no-store');
  if (req.path.startsWith('/api/') || (req.method !== 'GET' && req.method !== 'HEAD')) {
    return res.status(404).json({ error: 'not_found' });
  }
  return res.status(404).type('html').sendFile(path.join(__dirname, '..', 'public', '404.html'), (err) => {
    if (err && !res.headersSent) {
      res.status(404).type('text/plain').send('Not Found');
    }
  });
}

/**
 * Header keamanan dasar untuk seluruh response.
 */
function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https://*.blob.vercel-storage.com https://drive.google.com https://lh3.googleusercontent.com; connect-src 'self' https://*.blob.vercel-storage.com; object-src 'none'; frame-ancestors 'none'; base-uri 'self'"
  );
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  const p = req.path.toLowerCase();
  if (p === ADMIN_BASE || p.startsWith(`${ADMIN_BASE}/`)) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
}

/**
 * Verifikasi JWT admin dari header Authorization atau cookie HttpOnly sf_access.
 */
async function verifyAdminSession(req) {
  const authHeader = req.headers['authorization'];
  let token = authHeader && authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : null;

  if (!token) {
    const cookies = parseCookies(req.headers.cookie);
    token = cookies.sf_access || null;
  }
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    const userId = decoded.sub || decoded.adminId;
    if (!userId) return null;

    const userState = await getUserState(userId);
    if (!userState || !userState.is_active) return null;
    if (decoded.token_version !== undefined && decoded.token_version !== userState.token_version) {
      return null;
    }
    return { id: userId, role: decoded.role || 'owner', userState };
  } catch (_) {
    return null;
  }
}

/**
 * Guard untuk seluruh area admin di ADMIN_BASE (/admin):
 * - GET /admin/login tidak di-rate-limit; jika sudah login -> redirect ke /admin
 * - Path /admin/* selain login wajib memiliki session JWT valid -> jika tidak, redirect 302 ke /admin/login?next=<path>
 * - Mendukung IP allowlist & Cloudflare Access opsional via environment variable
 */
async function adminAccessGuard(req, res, next) {
  const p = req.path.toLowerCase();
  const isAdminPage = p === ADMIN_BASE || p.startsWith(`${ADMIN_BASE}/`);
  const isAdminApi = p.startsWith(`/api${ADMIN_BASE}/`);

  if (!isAdminPage && !isAdminApi) {
    return next();
  }

  if (!isIpAllowed(req) || !isCloudflareAccessValid(req)) {
    return res.status(403).sendFile(require('path').join(__dirname, '..', 'public', '403.html'));
  }

  // API admin tetap melalui router masing-masing yang memakai middleware auth
  if (isAdminApi) {
    return next();
  }

  const isLoginPage = p === `${ADMIN_BASE}/login` || p === `${ADMIN_BASE}/login.html`;
  const session = await verifyAdminSession(req);

  if (isLoginPage) {
    if (req.method === 'GET' && session) {
      return res.redirect(302, ADMIN_BASE);
    }
    return next();
  }

  // Wajib autentikasi di middleware untuk seluruh halaman /admin/* selain login
  if (!session) {
    const nextUrl = encodeURIComponent(req.originalUrl || req.url || ADMIN_BASE);
    return res.redirect(302, `${ADMIN_BASE}/login?next=${nextUrl}`);
  }

  return next();
}

module.exports = {
  ADMIN_BASE,
  securityHeaders,
  adminAccessGuard,
  sendSimple404,
  verifyAdminSession,
  parseCookies,
};
