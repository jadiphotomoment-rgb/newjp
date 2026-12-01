'use strict';

const crypto = require('crypto');

let ephemeralDevSecret = null;

/**
 * Mengambil JWT_SECRET secara aman tanpa fallback string statis.
 * - Di production: wajib diset di environment variable (fail-fast jika kosong/default).
 * - Di development/test: jika belum diset, gunakan secret acak ephemeral per proses.
 */
function getJwtSecret() {
  const envSecret = (process.env.JWT_SECRET || '').trim();
  if (envSecret && envSecret !== 'fallback_secret_change_me') {
    return envSecret;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('[SECURITY] JWT_SECRET wajib diset di environment variable pada mode production.');
  }

  if (!ephemeralDevSecret) {
    ephemeralDevSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralDevSecret;
}

module.exports = {
  getJwtSecret,
};

