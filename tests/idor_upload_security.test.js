'use strict';

const assert = require('assert');
const express = require('express');
const db = require('../database');
const bookingsRouter = require('../routes/bookings');
const uploadRouter = require('../routes/upload');

// Mock db.query secara aman di memory untuk uji otorisasi tanpa DB live
const origQuery = db.query;

function callRouter(router, { method, url, body = {}, headers = {} }) {
  return new Promise((resolve) => {
    const app = express();
    app.use(express.json());
    app.use('/', router);

    const req = {
      method,
      url,
      originalUrl: url,
      headers: { ...headers },
      body,
      query: {},
      socket: { remoteAddress: '127.0.0.1' },
    };
    const qIdx = url.indexOf('?');
    if (qIdx >= 0) {
      const sp = new URLSearchParams(url.slice(qIdx + 1));
      for (const [k, v] of sp.entries()) req.query[k] = v;
    }

    const resHeaders = {};
    const res = {
      statusCode: 200,
      setHeader(k, v) { resHeaders[k.toLowerCase()] = v; },
      getHeader(k) { return resHeaders[k.toLowerCase()]; },
      status(code) { this.statusCode = code; return this; },
      json(payload) { resolve({ status: this.statusCode, body: payload }); },
      send(payload) { resolve({ status: this.statusCode, body: payload }); },
      end() { resolve({ status: this.statusCode, body: null }); },
    };
    app.handle(req, res, () => resolve({ status: 404, body: null }));
  });
}

async function runTests() {
  const VALID_TOKEN = 'a'.repeat(48);
  db.query = async (sql) => {
    if (sql.includes('FROM bookings b')) {
      return {
        rows: [{
          id: 1,
          client_name: 'Klien Uji',
          client_phone: '08123456789',
          event_date: '2026-12-10',
          event_time: '10:00',
          location: 'Jakarta',
          form_data: { secret_note: 'rahasia' },
          package_name: 'Gold',
          package_price: 2000000,
          dp_amount: 500000,
          status: 'pending_dp',
          public_token: VALID_TOKEN,
          category_name: 'Wedding',
          category_slug: 'wedding',
          dp_type: 'fixed',
          dp_value: 500000,
          color: '#3b82f6',
        }],
      };
    }
    if (sql.includes('SELECT public_token FROM bookings')) {
      return { rows: [{ public_token: VALID_TOKEN }] };
    }
    if (sql.includes('FROM attachments')) {
      return { rows: [] };
    }
    return { rows: [] };
  };

  try {
    // 1. GET /api/bookings/1 tanpa token -> 401
    const r1 = await callRouter(bookingsRouter, { method: 'GET', url: '/1' });
    assert.strictEqual(r1.status, 401, 'Tanpa token harus 401');

    // 2. GET /api/bookings/1 token salah -> 403
    const r2 = await callRouter(bookingsRouter, { method: 'GET', url: '/1?token=' + 'b'.repeat(48) });
    assert.strictEqual(r2.status, 403, 'Token salah harus 403');

    // 3. GET /api/bookings/1 token valid -> 200 tanpa field PII sensitif
    const r3 = await callRouter(bookingsRouter, { method: 'GET', url: '/1?token=' + VALID_TOKEN });
    assert.strictEqual(r3.status, 200, 'Token valid harus 200');
    assert.strictEqual(r3.body.client_phone, undefined, 'client_phone tidak boleh bocor ke publik');
    assert.strictEqual(r3.body.form_data, undefined, 'form_data tidak boleh bocor ke publik');

    // 4. POST /api/bookings/1/upload-dp tanpa token -> 401
    const r4 = await callRouter(bookingsRouter, {
      method: 'POST',
      url: '/1/upload-dp',
      body: { blobUrl: 'https://abc.blob.vercel-storage.com/x.jpg', fileName: 'x.jpg' },
    });
    assert.strictEqual(r4.status, 401, 'upload-dp tanpa token harus 401');

    // 5. POST /api/upload/save-metadata & GET /api/upload/attachments/1 tanpa token -> 401
    const r5 = await callRouter(uploadRouter, {
      method: 'POST',
      url: '/save-metadata',
      body: { bookingId: 1, blobUrl: 'https://abc.blob.vercel-storage.com/x.jpg', fileName: 'x.jpg' },
    });
    assert.strictEqual(r5.status, 401, 'save-metadata tanpa token harus 401');

    const r6 = await callRouter(uploadRouter, { method: 'GET', url: '/attachments/1' });
    assert.strictEqual(r6.status, 401, 'attachments tanpa token harus 401');

    const r7 = await callRouter(uploadRouter, { method: 'GET', url: '/attachments/1?token=' + VALID_TOKEN });
    assert.strictEqual(r7.status, 200, 'attachments dengan token valid harus 200');

    console.log('✅ Semua unit test proteksi IDOR booking & upload LULUS.');
  } finally {
    db.query = origQuery;
  }
}

runTests().catch((err) => {
  console.error('❌ Test IDOR gagal:', err);
  process.exit(1);
});

