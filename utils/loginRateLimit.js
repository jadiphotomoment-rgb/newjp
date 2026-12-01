'use strict';

const DEFAULT_MAX_ATTEMPTS = 5;
const DEFAULT_WINDOW_MS = 15 * 60 * 1000; // 15 menit

const failedLoginMap = new Map();

/**
 * Mengambil IP klien dengan aman:
 * Menggunakan req.ip yang sudah diproses Express sesuai konfigurasi `trust proxy`
 * sehingga header x-forwarded-for hanya dipercaya jika berasal dari proxy tepercaya.
 */
function getTrustedClientIp(req) {
  let ip = req.ip || req.socket?.remoteAddress || req.connection?.remoteAddress || '127.0.0.1';
  ip = String(ip).trim();
  if (ip === '::1') return '127.0.0.1';
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  return ip || '127.0.0.1';
}

function isRateLimitEnabled() {
  const envFlag = process.env.LOGIN_RATE_LIMIT_ENABLED;
  if (envFlag === 'false' || envFlag === '0') return false;
  if (envFlag === 'true' || envFlag === '1') return true;
  // Di development, nonaktifkan secara default agar tidak menghalangi pengujian lokal
  return process.env.NODE_ENV !== 'development';
}

function getMaxAttempts() {
  const parsed = parseInt(process.env.LOGIN_RATE_LIMIT_MAX || '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_MAX_ATTEMPTS;
}

function getWindowMs() {
  const parsedMin = parseInt(process.env.LOGIN_RATE_LIMIT_WINDOW_MINUTES || '', 10);
  if (Number.isFinite(parsedMin) && parsedMin > 0) return parsedMin * 60 * 1000;
  return DEFAULT_WINDOW_MS;
}

function makeKey(ip, username) {
  const cleanUser = String(username || '').trim().toLowerCase() || '_unknown';
  return `${ip}::${cleanUser}`;
}

function isRateLimited(ip, username) {
  if (!isRateLimitEnabled()) {
    return { limited: false, retryAfterSeconds: 0 };
  }

  const key = makeKey(ip, username);
  const entry = failedLoginMap.get(key);
  if (!entry) return { limited: false, retryAfterSeconds: 0 };

  const now = Date.now();
  if (now >= entry.resetAt) {
    failedLoginMap.delete(key);
    return { limited: false, retryAfterSeconds: 0 };
  }

  if (entry.count >= getMaxAttempts()) {
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    return { limited: true, retryAfterSeconds };
  }

  return { limited: false, retryAfterSeconds: 0 };
}

function recordFailedAttempt(ip, username) {
  if (!isRateLimitEnabled()) return;

  const key = makeKey(ip, username);
  const now = Date.now();
  const windowMs = getWindowMs();
  const existing = failedLoginMap.get(key);

  if (!existing || now >= existing.resetAt) {
    failedLoginMap.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  existing.count += 1;
  failedLoginMap.set(key, existing);
}

function resetAttempts(ip, username) {
  const key = makeKey(ip, username);
  failedLoginMap.delete(key);
}

function clearAllAttempts() {
  failedLoginMap.clear();
}

module.exports = {
  getTrustedClientIp,
  isRateLimitEnabled,
  getMaxAttempts,
  getWindowMs,
  isRateLimited,
  recordFailedAttempt,
  resetAttempts,
  clearAllAttempts,
};

