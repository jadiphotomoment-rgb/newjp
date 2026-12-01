'use strict';

const assert = require('assert');
const {
  getTrustedClientIp,
  isRateLimitEnabled,
  isRateLimited,
  recordFailedAttempt,
  resetAttempts,
  clearAllAttempts,
} = require('../utils/loginRateLimit');
const { adminAccessGuard } = require('../middleware/adminSecurity');

async function runTests() {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevEnabled = process.env.LOGIN_RATE_LIMIT_ENABLED;
  const prevMax = process.env.LOGIN_RATE_LIMIT_MAX;

  try {
    // 1. Pastikan GET /admin/login tidak dihitung & selalu lolos tanpa 429
    process.env.NODE_ENV = 'production';
    process.env.LOGIN_RATE_LIMIT_ENABLED = 'true';
    clearAllAttempts();

    for (let i = 0; i < 20; i++) {
      let nextCalled = false;
      let statusSent = null;
      const req = {
        method: 'GET',
        path: '/admin/login',
        headers: { host: 'jadiphoto.web.id' },
        ip: '203.0.113.10',
      };
      const res = {
        status(code) { statusSent = code; return this; },
        type() { return this; },
        send() { return this; },
        redirect() { return this; },
      };
      await adminAccessGuard(req, res, () => { nextCalled = true; });
      assert.strictEqual(nextCalled, true, `GET /admin/login ke-${i + 1} harus lolos ke next()`);
      assert.strictEqual(statusSent, null, 'GET /admin/login tidak boleh mengembalikan 429');
    }
    console.log('✅ Test 1 PASS: GET /admin/login tidak terhitung rate limit');

    // 2. 5 kegagalan memblokir kombinasi IP + username yang sama, tapi tidak memblokir user/IP lain
    clearAllAttempts();
    delete process.env.LOGIN_RATE_LIMIT_MAX;

    for (let i = 0; i < 5; i++) {
      const checkBefore = isRateLimited('203.0.113.10', 'owner@jadiphoto.web.id');
      assert.strictEqual(checkBefore.limited, false, `Percobaan gagal ke-${i + 1} belum boleh diblokir`);
      recordFailedAttempt('203.0.113.10', 'owner@jadiphoto.web.id');
    }

    const blocked = isRateLimited('203.0.113.10', 'owner@jadiphoto.web.id');
    assert.strictEqual(blocked.limited, true, 'Setelah 5 kegagalan harus diblokir');
    assert.ok(blocked.retryAfterSeconds > 0 && blocked.retryAfterSeconds <= 900, 'Retry-After harus > 0 dan <= 900 detik');

    // Username berbeda pada IP yang sama tetap diizinkan
    assert.strictEqual(isRateLimited('203.0.113.10', 'staff@jadiphoto.web.id').limited, false);
    // IP berbeda pada username yang sama tetap diizinkan
    assert.strictEqual(isRateLimited('198.51.100.5', 'owner@jadiphoto.web.id').limited, false);
    console.log('✅ Test 2 PASS: 5 kegagalan memblokir per kombinasi IP + username dengan Retry-After');

    // 3. Login sukses tidak menghitung ke limit dan mereset hitungan
    clearAllAttempts();
    for (let i = 0; i < 4; i++) {
      recordFailedAttempt('203.0.113.20', 'admin');
    }
    assert.strictEqual(isRateLimited('203.0.113.20', 'admin').limited, false);
    // Simulasi login sukses: resetAttempts dipanggil, bukan recordFailedAttempt
    resetAttempts('203.0.113.20', 'admin');
    // Setelah login sukses berkali-kali pun tidak pernah memblokir
    for (let i = 0; i < 10; i++) {
      resetAttempts('203.0.113.20', 'admin');
      assert.strictEqual(isRateLimited('203.0.113.20', 'admin').limited, false);
    }
    console.log('✅ Test 3 PASS: Login sukses tidak menghitung ke limit dan mereset counter');

    // 4. Kontrol NODE_ENV=development & env LOGIN_RATE_LIMIT_ENABLED
    clearAllAttempts();
    process.env.NODE_ENV = 'development';
    delete process.env.LOGIN_RATE_LIMIT_ENABLED;
    assert.strictEqual(isRateLimitEnabled(), false, 'Development default menonaktifkan rate limit');
    for (let i = 0; i < 10; i++) {
      recordFailedAttempt('127.0.0.1', 'admin');
    }
    assert.strictEqual(isRateLimited('127.0.0.1', 'admin').limited, false);

    // Bisa diaktifkan eksplisit di development lewat env
    process.env.LOGIN_RATE_LIMIT_ENABLED = 'true';
    process.env.LOGIN_RATE_LIMIT_MAX = '2';
    recordFailedAttempt('127.0.0.1', 'admin');
    recordFailedAttempt('127.0.0.1', 'admin');
    assert.strictEqual(isRateLimited('127.0.0.1', 'admin').limited, true);
    console.log('✅ Test 4 PASS: Kontrol NODE_ENV=development & environment variable bekerja');

    // 5. Normalisasi IP localhost & trust proxy
    assert.strictEqual(getTrustedClientIp({ ip: '::1' }), '127.0.0.1');
    assert.strictEqual(getTrustedClientIp({ ip: '::ffff:127.0.0.1' }), '127.0.0.1');
    assert.strictEqual(getTrustedClientIp({ ip: '203.0.113.99' }), '203.0.113.99');
    console.log('✅ Test 5 PASS: Ekstraksi & normalisasi IP localhost/production valid');

    console.log('\n🎉 Semua unit test login rate limit LULUS.');
  } finally {
    clearAllAttempts();
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
    if (prevEnabled === undefined) delete process.env.LOGIN_RATE_LIMIT_ENABLED;
    else process.env.LOGIN_RATE_LIMIT_ENABLED = prevEnabled;
    if (prevMax === undefined) delete process.env.LOGIN_RATE_LIMIT_MAX;
    else process.env.LOGIN_RATE_LIMIT_MAX = prevMax;
  }
}

runTests().catch((err) => {
  console.error('❌ Test gagal:', err);
  process.exit(1);
});

