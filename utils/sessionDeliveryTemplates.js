'use strict';

const { deriveSessionWorkflowStatus } = require('./sessionWorkflowStatus');

const TEMPLATE_META = {
  DELIVERY: {
    type: 'DELIVERY',
    dbKey: 'session_delivery',
    label: 'Pengiriman Link Sortir',
    buttonLabel: 'Kirim Link',
    description: 'Dikirim setelah sesi sortir dibuat dari booking (DP lunas).',
    defaultTemplate: [
      '📸 *Link Sortir Foto — Jadiphoto.Moment*',
      '',
      'Halo *{{nama_klien}}*,',
      'Sesi foto *{{nama_sesi}}* (tanggal *{{tanggal}}*) sudah siap untuk Anda pilih.',
      '',
      '🔗 *Link Galeri Sortir:*',
      '{{link}}',
      '',
      '📌 *Instruksi Singkat:*',
      '1. Buka link di atas dan pilih foto terbaik sesuai kuota paket Anda.',
      '2. Klik tombol *Kirim Pilihan* jika sudah selesai memilih.',
      '{{catatan}}',
      'Terima kasih! 🙏',
    ].join('\n'),
  },
  EDIT: {
    type: 'EDIT',
    dbKey: 'session_edit',
    label: 'Link Edit Foto',
    buttonLabel: 'Kirim Edit',
    description: 'Dikirim saat foto sedang dalam tahap editing (status EDITING).',
    defaultTemplate: [
      '🎨 *Update Proses Edit Foto — Jadiphoto.Moment*',
      '',
      'Halo *{{nama_klien}}*,',
      'Foto pilihan Anda untuk sesi *{{nama_sesi}}* (tanggal *{{tanggal}}*) saat ini sedang dalam proses editing.',
      '',
      '🔗 *Link Referensi / Folder Edit:*',
      '{{link}}',
      '{{catatan}}',
      'Kami akan segera mengabari kembali setelah seluruh proses editing selesai. Terima kasih! 📸',
    ].join('\n'),
  },
  SELESAI: {
    type: 'SELESAI',
    dbKey: 'session_selesai',
    label: 'Link Hasil Selesai',
    buttonLabel: 'Kirim Selesai',
    description: 'Dikirim setelah pelunasan dan seluruh foto final selesai.',
    defaultTemplate: [
      '🎉 *Hasil Foto Final Siap Diunduh — Jadiphoto.Moment*',
      '',
      'Halo *{{nama_klien}}*,',
      'Kabar gembira! Seluruh foto final untuk sesi *{{nama_sesi}}* (tanggal *{{tanggal}}*) telah selesai dan siap diunduh.',
      '',
      '📁 *Link Hasil Final:*',
      '{{link}}',
      '{{catatan}}',
      'Terima kasih telah mempercayai Jadiphoto.Moment untuk mengabadikan momen Anda! ✨',
    ].join('\n'),
  },
};

function applyPlaceholders(templateText, vars = {}) {
  let msg = String(templateText || '');
  for (const [k, v] of Object.entries(vars)) {
    const regex = new RegExp(`{{${k}}}`, 'g');
    msg = msg.replace(regex, v !== null && v !== undefined ? String(v) : '-');
  }
  return msg.replace(/{{[^}]+}}/g, '-');
}

function formatTanggalId(dateVal) {
  if (!dateVal) return '-';
  try {
    return new Date(dateVal).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Jakarta',
    });
  } catch (_) {
    return String(dateVal);
  }
}

function buildTemplateVariables(session, booking, linkUrl) {
  const note = session.edit_note && String(session.edit_note).trim()
    ? `\n📝 *Catatan:* ${String(session.edit_note).trim()}\n`
    : '';
  return {
    nama_klien: session.client_name || '-',
    nama_sesi: session.client_name ? `Sortir ${session.client_name}` : 'Sesi Foto',
    tanggal: formatTanggalId(booking?.event_date || session.created_at),
    link: linkUrl || '-',
    catatan: note,
  };
}

function getAllowedTemplateTypeForSession(session) {
  const wf = deriveSessionWorkflowStatus(session);
  if (wf === 'SIAP_SORTIR' || wf === 'SORTIR') return 'DELIVERY';
  if (wf === 'EDITING') return 'EDIT';
  if (wf === 'SELESAI') return 'SELESAI';
  return null;
}

function validateDeliveryEligibility(templateType, session, booking) {
  const type = String(templateType || '').toUpperCase();
  if (!TEMPLATE_META[type]) {
    return { eligible: false, reason: 'Jenis template tidak dikenal (harus DELIVERY, EDIT, atau SELESAI).' };
  }

  const wf = deriveSessionWorkflowStatus(session);
  const bookingStatus = booking && booking.status ? String(booking.status).toLowerCase() : null;

  if (type === 'DELIVERY') {
    if (bookingStatus === 'pending_dp') {
      return { eligible: false, reason: 'Template DELIVERY tidak dapat dikirim sebelum DP lunas.' };
    }
    if (wf === 'NONAKTIF') {
      return { eligible: false, reason: 'Sesi berstatus NONAKTIF.' };
    }
    return { eligible: true, reason: null };
  }

  if (type === 'EDIT') {
    if (wf !== 'EDITING') {
      return { eligible: false, reason: 'Template EDIT hanya aktif saat status sesi Sedang Diedit (EDITING).' };
    }
    return { eligible: true, reason: null };
  }

  // SELESAI
  if (wf !== 'SELESAI') {
    return { eligible: false, reason: 'Template SELESAI hanya aktif setelah proses edit selesai (SELESAI).' };
  }
  if (booking && bookingStatus !== 'lunas') {
    return { eligible: false, reason: 'Template SELESAI tidak dapat dikirim sebelum pelunasan booking selesai.' };
  }
  return { eligible: true, reason: null };
}

module.exports = {
  TEMPLATE_META,
  applyPlaceholders,
  buildTemplateVariables,
  getAllowedTemplateTypeForSession,
  validateDeliveryEligibility,
};

