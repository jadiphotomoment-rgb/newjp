/* ============================================================
   ADMIN DASHBOARD — JavaScript v3
   ============================================================ */
'use strict';

// ── Auth guard ──────────────────────────────────────────────────
const token = localStorage.getItem('sf_token');
const admin = JSON.parse(localStorage.getItem('sf_admin') || 'null');
if (!token || !admin) {
  window.location.replace('/admin/login.html');
}

// ── Authenticated fetch helper ──────────────────────────────────
async function apiFetch(path, options = {}) {
  const activeToken = localStorage.getItem('sf_token') || token;
  const res = await fetch(path, {
    ...options,
    headers: {
      'Authorization': `Bearer ${activeToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  if (res.status === 401) {
    localStorage.removeItem('sf_token');
    localStorage.removeItem('sf_admin');
    window.location.replace('/admin/login.html');
    throw new Error('Unauthorized');
  }
  return res;
}

// ── Toast ────────────────────────────────────────────────────────
const toastContainer = document.getElementById('toast-container');
function showToast(msg, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  toast.innerHTML = `<span aria-hidden="true">${icons[type] || '📢'}</span><span>${msg}</span>`;
  toastContainer.appendChild(toast);
  requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add('show')));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

// ── Modal helpers ────────────────────────────────────────────────
function openModal(id) {
  const m = document.getElementById(id);
  if (!m) return;
  m.classList.add('open');
  const first = m.querySelector('input, button, textarea');
  if (first) setTimeout(() => first.focus(), 50);
}
function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.classList.remove('open');
}
function closeAllModals() {
  document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
}

// Close on backdrop click
document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeAllModals();
  });
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeAllModals();
});

// ── Set admin UI ─────────────────────────────────────────────────
const navUsername = document.getElementById('nav-username');
if (navUsername && admin) {
  navUsername.textContent = admin.name || admin.username;
}

// ── Logout ───────────────────────────────────────────────────────
document.getElementById('btn-logout').addEventListener('click', () => {
  localStorage.removeItem('sf_token');
  localStorage.removeItem('sf_admin');
  window.location.replace('/admin/login.html');
});

// ── Cek DB Neon ──────────────────────────────────────────────────
const btnCekDb = document.getElementById('btn-cek-db');
if (btnCekDb) {
  btnCekDb.addEventListener('click', async () => {
    btnCekDb.disabled = true;
    btnCekDb.innerHTML = '⚡ Checking...';
    try {
      const res = await apiFetch('/api/auth/check-db');
      const data = await res.json();
      if (data.status === 'success') {
        showToast(`✅ ${data.message} (Versi: ${data.version.split(',')[0]})`, 'success');
      } else {
        showToast('❌ Gagal: ' + data.error, 'error');
      }
    } catch (err) {
      showToast('❌ Gagal cek database: ' + err.message, 'error');
    } finally {
      btnCekDb.disabled = false;
      btnCekDb.innerHTML = '⚡ Cek DB Neon';
    }
  });
}

// ── Load stats ───────────────────────────────────────────────────
async function loadStats() {
  try {
    const res  = await apiFetch('/api/sessions/stats');
    const data = await res.json();
    document.getElementById('stat-total').textContent     = data.total;
    document.getElementById('stat-active').textContent    = data.active;
    document.getElementById('stat-completed').textContent = data.completed;
    document.getElementById('stat-photos').textContent    = data.totalPics;
  } catch (_) {}
}

// ── Format date WIB ──────────────────────────────────────────────
function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('id-ID', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
    timeZone: 'Asia/Jakarta', hour12: false
  });
}

// ── Status badge (step 2-5 workflow) ─────────────────────────────
const WORKFLOW_STATUS_META = {
  SIAP_SORTIR:   { cls: 'badge-wf-siap',     label: 'Siap Sortir',   tip: 'Sesi dibuat, menunggu klien mulai memilih foto' },
  SORTIR:        { cls: 'badge-wf-sortir',   label: 'Sedang Sortir', tip: 'Klien sedang memilih foto di galeri' },
  MENUNGGU_EDIT: { cls: 'badge-wf-menunggu', label: 'Menunggu Edit', tip: 'Foto sudah tersortir oleh klien, menunggu giliran edit' },
  EDITING:       { cls: 'badge-wf-editing',  label: 'Sedang Diedit', tip: 'Foto sedang dalam proses editing' },
  SELESAI:       { cls: 'badge-wf-selesai',  label: 'Selesai Edit',  tip: 'Foto sudah selesai diedit dan siap/sudah dikirim' },
  NONAKTIF:      { cls: 'badge-wf-nonaktif', label: 'Nonaktif',      tip: 'Sesi dinonaktifkan sementara / kedaluwarsa' },
};

function deriveWorkflowStatusClient(s) {
  if (s && s.workflow_status && WORKFLOW_STATUS_META[s.workflow_status]) return s.workflow_status;
  if (!s || s.status === 'expired') return 'NONAKTIF';
  if (s.status === 'active') return Number(s.photo_count || 0) > 0 ? 'SORTIR' : 'SIAP_SORTIR';
  if (s.edit_status === 'done') return 'SELESAI';
  if (s.edit_status === 'editing') return 'EDITING';
  return 'MENUNGGU_EDIT';
}

function statusBadge(sessionOrStatus) {
  const s = typeof sessionOrStatus === 'object' ? sessionOrStatus : { status: sessionOrStatus };
  const wf = deriveWorkflowStatusClient(s);
  const meta = WORKFLOW_STATUS_META[wf] || WORKFLOW_STATUS_META.SIAP_SORTIR;
  return `<span class="${meta.cls}" title="${escHtml(meta.tip)}">${escHtml(meta.label)}</span>`;
}

// ── HTML escape ──────────────────────────────────────────────────
function escHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

// ── Sessions state ───────────────────────────────────────────────
let sessions = [];

// ── Gallery URL helper ────────────────────────────────────────────
function galleryUrl(uuid, shortSlug) {
  if (shortSlug) return `${location.origin}/s/${shortSlug}`;
  return `${location.origin}/gallery.html?session=${uuid}`;
}

// ── Copy Text Helper ──────────────────────────────────────────────
function copyText(text) {
  navigator.clipboard.writeText(text).then(() => showToast('Link berhasil disalin!', 'success'));
}
window.copyText = copyText;

// ── Action buttons ────────────────────────────────────────────────
function actionButtons(s) {
  const btns = [];
  const wf = deriveWorkflowStatusClient(s);
  const sendMap = {
    SIAP_SORTIR: { type: 'DELIVERY', label: 'Kirim Link',    title: 'Kirim link galeri sortir (DELIVERY)' },
    SORTIR:      { type: 'DELIVERY', label: 'Kirim Link',    title: 'Kirim ulang link galeri sortir (DELIVERY)' },
    EDITING:     { type: 'EDIT',     label: 'Kirim Edit',    title: 'Kirim info & link proses edit (EDIT)' },
    SELESAI:     { type: 'SELESAI',  label: 'Kirim Selesai', title: 'Kirim link hasil foto final (SELESAI)' },
  };
  const sendCfg = sendMap[wf];
  if (sendCfg) {
    btns.push(`<button class="btn btn-primary btn-sm" onclick="openSendDeliveryModal('${s.uuid}', '${sendCfg.type}')" title="${sendCfg.title}">${sendCfg.label}</button>`);
  }
  btns.push(`<button class="btn btn-outline btn-sm" onclick="showShareLink('${s.uuid}', '${s.short_slug || ''}')" title="Link galeri" aria-label="Bagikan link">🔗 Link</button>`);
  
  const driveUrl = s.result_drive_url || s.folder_url;
  if (driveUrl) {
    btns.push(`<a href="${escHtml(driveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm" title="${s.result_drive_url ? 'Buka Google Drive Hasil Edit' : 'Buka Google Drive Mentahan'}">📁 Drive</a>`);
  }

  if (s.status === 'completed') {
    btns.push(`<button class="btn btn-outline btn-sm" onclick="viewSelections('${s.uuid}')" title="Lihat pilihan foto & status pengerjaan" aria-label="Lihat seleksi">👁 Seleksi & Status</button>`);
  }
  
  btns.push(`<button class="btn btn-outline btn-sm" onclick="openEditSessionModal('${s.uuid}')" title="Edit Data Sesi (Nama, Drive, Limit)" aria-label="Edit Sesi">✏️ Edit</button>`);

  if (s.status !== 'active') {
    btns.push(`<button class="btn btn-outline btn-sm" onclick="reopenSession('${s.uuid}')" title="Buka kembali" aria-label="Buka kembali sesi">♻️</button>`);
  }
  if (s.status === 'active') {
    btns.push(`<button class="btn btn-outline btn-sm" onclick="expireSession('${s.uuid}')" title="Nonaktifkan" aria-label="Nonaktifkan sesi">⏸</button>`);
  }
  btns.push(`<button class="btn btn-danger btn-sm" onclick="confirmDelete('${s.uuid}','${escHtml(s.client_name)}')" title="Hapus sesi" aria-label="Hapus sesi">🗑</button>`);
  return btns.join('');
}

// ── Render table ─────────────────────────────────────────────────
function renderTable(data) {
  const tbody = document.getElementById('sessions-tbody');
  tbody.innerHTML = data.map(s => `
    <tr data-uuid="${s.uuid}">
      <td class="td-name">
        ${escHtml(s.client_name)}
        <div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:3px;">
          ${s.short_slug ? `<span class="short-link-chip" onclick="copyText('${location.origin}/s/${s.short_slug}')" title="Salin Short Link">🔗 /s/${s.short_slug}</span>` : ''}
          ${s.result_drive_url ? `<span class="short-link-chip" style="border-color:rgba(34,211,116,0.3); color:#10b981;" onclick="copyText('${s.result_drive_url}')" title="Salin Link Drive Hasil Edit">📁 Hasil Drive</span>` : ''}
        </div>
        <span style="font-size:11px; opacity:0.6;">${escHtml(s.folder_id)}</span>
      </td>
      <td>${s.photo_limit} foto</td>
      <td>${s.photo_count} / ${s.photo_limit}</td>
      <td>${statusBadge(s)}</td>
      <td>${formatDate(s.created_at)}</td>
      <td class="td-actions">${actionButtons(s)}</td>
    </tr>
  `).join('');
}

// ── Render mobile cards ───────────────────────────────────────────
function renderCards(data) {
  const container = document.getElementById('sessions-cards');
  container.innerHTML = data.map(s => `
    <div class="session-card" data-uuid="${s.uuid}">
      <div class="session-card-header">
        <div>
          <div class="session-card-name">
            ${escHtml(s.client_name)}
            <div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:4px;">
              ${s.short_slug ? `<span class="short-link-chip" onclick="copyText('${location.origin}/s/${s.short_slug}')" title="Salin Short Link">🔗 /s/${s.short_slug}</span>` : ''}
              ${s.result_drive_url ? `<span class="short-link-chip" style="border-color:rgba(34,211,116,0.3); color:#10b981;" onclick="copyText('${s.result_drive_url}')" title="Salin Link Drive Hasil Edit">📁 Hasil Drive</span>` : ''}
            </div>
          </div>
          <div class="session-card-meta">${formatDate(s.created_at)}</div>
        </div>
        ${statusBadge(s)}
      </div>
      <div class="session-card-body">
        <span>Dipilih: <strong>${s.photo_count}</strong> / ${s.photo_limit}</span>
        <span>Limit: <strong>${s.photo_limit}</strong> foto</span>
      </div>
      <div class="session-card-footer">
        ${actionButtons(s)}
      </div>
    </div>
  `).join('');
}

// ── Load sessions ────────────────────────────────────────────────
async function loadSessions() {
  const loadingEl  = document.getElementById('sessions-loading');
  const emptyEl    = document.getElementById('sessions-empty');
  const tableWrap  = document.getElementById('sessions-table-wrap');
  const cardsWrap  = document.getElementById('sessions-cards');

  loadingEl.classList.remove('hidden');
  emptyEl.classList.add('hidden');
  tableWrap.classList.add('hidden');
  cardsWrap.classList.add('hidden');

  try {
    const res = await apiFetch('/api/sessions');
    const payload = await res.json();

    loadingEl.classList.add('hidden');

    if (!res.ok || !Array.isArray(payload)) {
      throw new Error((payload && payload.error) || `HTTP ${res.status}`);
    }

    sessions = payload;

    if (!sessions.length) {
      emptyEl.classList.remove('hidden');
      return;
    }

    applySessionFilters();

  } catch (err) {
    loadingEl.classList.add('hidden');
    showToast('Gagal memuat sesi: ' + err.message, 'error');
  }
}

function applySessionFilters() {
  const emptyEl   = document.getElementById('sessions-empty');
  const tableWrap = document.getElementById('sessions-table-wrap');
  const cardsWrap = document.getElementById('sessions-cards');
  const q = (document.getElementById('filter-session-search')?.value || '').trim().toLowerCase();
  const statusVal = document.getElementById('filter-session-status')?.value || '';

  const filtered = sessions.filter((s) => {
    const wf = deriveWorkflowStatusClient(s);
    if (statusVal && wf !== statusVal) return false;
    if (q) {
      const hay = `${s.client_name || ''} ${s.folder_id || ''} ${s.short_slug || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (!filtered.length) {
    tableWrap.classList.add('hidden');
    cardsWrap.classList.add('hidden');
    emptyEl.classList.remove('hidden');
    return;
  }

  emptyEl.classList.add('hidden');
  renderTable(filtered);
  renderCards(filtered);
  tableWrap.classList.remove('hidden');
  cardsWrap.classList.remove('hidden');
}

// ── Show share link modal ─────────────────────────────────────────
function showShareLink(uuid, shortSlug) {
  const url = galleryUrl(uuid, shortSlug);
  document.getElementById('gallery-link-input').value = url;
  document.getElementById('btn-open-gallery').href = url;

  // Direct Drive redirect link
  const driveDirectInput = document.getElementById('direct-drive-link-input');
  if (driveDirectInput) {
    const directUrl = shortSlug ? `${location.origin}/s/${shortSlug}/drive` : `${location.origin}/api/sessions/${uuid}/drive`;
    driveDirectInput.value = directUrl;
  }

  openModal('modal-created');
}
window.showShareLink = showShareLink;

function copyDriveDirect() {
  const driveDirectInput = document.getElementById('direct-drive-link-input');
  if (driveDirectInput && driveDirectInput.value) {
    copyText(driveDirectInput.value);
  }
}
window.copyDriveDirect = copyDriveDirect;

// ── Test Drive Button in Status Modal ────────────────────────────
function updateTestDriveBtn() {
  const urlInput = document.getElementById('update-result-drive-url');
  const btnTest = document.getElementById('btn-test-drive-link');
  if (!urlInput || !btnTest) return;
  const val = urlInput.value.trim();
  if (val && /^https?:\/\//i.test(val)) {
    btnTest.href = val;
    btnTest.classList.remove('hidden');
    btnTest.style.display = 'inline-flex';
  } else {
    btnTest.classList.add('hidden');
    btnTest.style.display = 'none';
  }
}
window.updateTestDriveBtn = updateTestDriveBtn;

// ── View selections modal ─────────────────────────────────────────
async function viewSelections(uuid) {
  openModal('modal-selections');
  const content = document.getElementById('modal-sel-content');
  const session = sessions.find(s => s.uuid === uuid) || {};

  content.innerHTML = `<div class="loading-overlay" style="min-height:120px;"><div class="spinner"></div></div>`;

  try {
    const res   = await apiFetch(`/api/sessions/${uuid}/selections`);
    const items = await res.json();

    if (!items.length) {
      content.innerHTML = `<p style="color:var(--text-2); text-align:center; padding:32px;">Belum ada seleksi tersimpan.</p>`;
      document.getElementById('modal-sel-status-panel').classList.add('hidden');
      return;
    }

    const listHtml = items.map((f, i) => {
      const noteHtml = f.note ? `<br><em style="font-size:0.85em;color:var(--text-2);">Catatan: ${escHtml(f.note)}</em>` : '';
      return `<li style="margin-bottom:8px;">${escHtml(f.file_name)}${noteHtml}</li>`;
    }).join('');
    
    content.innerHTML = `
      <div style="margin-bottom:16px;">
        <p style="color:var(--text-2); font-size:0.875rem;">
          <strong style="color:var(--text-0);">${escHtml(session.client_name || '')}</strong> —
          ${items.length} foto terpilih dari limit ${session.photo_limit || '?'}
        </p>
      </div>
      <div class="confirm-list"><ul style="list-style-type: none; padding-left: 0;">${listHtml}</ul></div>
      <div style="margin-top:16px; display:flex; justify-content:flex-end;">
        <button class="btn btn-outline btn-sm" onclick="copySelections(${JSON.stringify(items.map(f=>f.file_name)).replace(/&/g, '&amp;').replace(/&quot;/g, '&quot;').replace(/&#39;/g, '&#39;').replace(/&lt;/g, '&lt;').replace(/&gt;/g, '&gt;').replace(/\"/g, '&quot;')})" aria-label="Salin daftar filename">
          📋 Salin Daftar
        </button>
      </div>
    `;

    // ── Update Status UI ──
    const statusPanel = document.getElementById('modal-sel-status-panel');
    if (session.status === 'completed') {
      statusPanel.classList.remove('hidden');
      currentViewingUuid = uuid;
      document.getElementById('update-edit-status').value = session.edit_status || 'received';
      document.getElementById('update-edit-note').value = session.edit_note || '';
      document.getElementById('update-client-phone').value = session.active_phone || session.client_phone || '';
      document.getElementById('update-result-drive-url').value = session.result_drive_url || session.folder_url || '';
      
      updateTestDriveBtn();
      toggleDoneFields();

      const btnUpdate = document.getElementById('btn-update-status');
      btnUpdate.onclick = () => updateEditStatus(uuid);
    } else {
      statusPanel.classList.add('hidden');
    }

  } catch (err) {
    content.innerHTML = `<p style="color:var(--red); padding:16px;">Gagal memuat seleksi: ${err.message}</p>`;
    document.getElementById('modal-sel-status-panel').classList.add('hidden');
  }
}
window.viewSelections = viewSelections;

let currentViewingUuid = null;

function toggleDoneFields() {
  const status = document.getElementById('update-edit-status').value;
  const donePanel = document.getElementById('done-wa-panel');
  const btnWaNow = document.getElementById('btn-send-wa-now');
  if (status === 'done') {
    donePanel.classList.remove('hidden');
    btnWaNow.classList.remove('hidden');
  } else {
    donePanel.classList.add('hidden');
    btnWaNow.classList.add('hidden');
  }
}
window.toggleDoneFields = toggleDoneFields;

// ── Kirim Ulang Notifikasi WA Saja ────────────────────────────────
async function sendWaDoneOnly() {
  if (!currentViewingUuid) return;
  const clientPhone = document.getElementById('update-client-phone').value.trim();
  const resultDriveUrl = document.getElementById('update-result-drive-url').value.trim();
  const editNote = document.getElementById('update-edit-note').value.trim();

  if (!clientPhone) {
    showToast('Nomor WhatsApp klien wajib diisi untuk kirim notifikasi', 'error');
    return;
  }

  if (!confirm(`Kirim notifikasi WhatsApp hasil foto ke nomor ${clientPhone}?`)) return;

  const btn = document.getElementById('btn-send-wa-now');
  btn.disabled = true;
  btn.textContent = 'Mengirim...';

  try {
    const res = await apiFetch(`/api/sessions/${currentViewingUuid}/notify-done`, {
      method: 'POST',
      body: JSON.stringify({ clientPhone, resultDriveUrl, editNote })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    showToast('Pesan WhatsApp dengan link Google Drive berhasil dikirim ke klien! 📲', 'success');
    loadSessions();
  } catch (err) {
    showToast('Gagal kirim WA: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '📲 Kirim WA';
  }
}
window.sendWaDoneOnly = sendWaDoneOnly;

// ── Update Edit Status ────────────────────────────────────────────
async function updateEditStatus(uuid) {
  const btn = document.getElementById('btn-update-status');
  const txt = document.getElementById('btn-update-status-text');
  const spinner = document.getElementById('btn-update-status-spinner');
  const editStatus = document.getElementById('update-edit-status').value;
  const editNote = document.getElementById('update-edit-note').value.trim();
  const clientPhone = document.getElementById('update-client-phone').value.trim();
  const resultDriveUrl = document.getElementById('update-result-drive-url').value.trim();
  const sendWa = document.getElementById('update-send-wa').checked;

  btn.disabled = true;
  txt.textContent = 'Menyimpan...';
  spinner.classList.remove('hidden');

  try {
    const res = await apiFetch(`/api/sessions/${uuid}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ editStatus, editNote, clientPhone, resultDriveUrl, sendWa }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    
    if (data.waSent) {
      showToast('Status diperbarui & Notifikasi WhatsApp terkirim ke klien! 📸📲', 'success');
    } else if (data.waMessage) {
      showToast('Status disimpan. ' + data.waMessage, 'info');
    } else {
      showToast('Status pesanan berhasil diperbarui', 'success');
    }

    closeModal('modal-selections');
    loadSessions();
  } catch (err) {
    showToast('Gagal update status: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    txt.textContent = 'Simpan Status';
    spinner.classList.add('hidden');
  }
}

function copySelections(names) {
  const text = names.map((n, i) => `${n}`).join('\n');
  navigator.clipboard.writeText(text).then(() => showToast('Daftar disalin ke clipboard!', 'success'));
}
window.copySelections = copySelections;

// ── Reopen session ────────────────────────────────────────────────
async function reopenSession(uuid) {
  if (!confirm('Buka kembali sesi ini? Seleksi lama akan direset.')) return;
  try {
    const res = await apiFetch(`/api/sessions/${uuid}/reopen`, { method: 'PATCH' });
    if (!res.ok) throw new Error((await res.json()).error);
    showToast('Sesi berhasil dibuka kembali', 'success');
    loadSessions(); loadStats();
  } catch (err) {
    showToast('Gagal membuka sesi: ' + err.message, 'error');
  }
}
window.reopenSession = reopenSession;

// ── Expire session ────────────────────────────────────────────────
async function expireSession(uuid) {
  if (!confirm('Nonaktifkan sesi ini?')) return;
  try {
    const res = await apiFetch(`/api/sessions/${uuid}/expire`, { method: 'PATCH' });
    if (!res.ok) throw new Error((await res.json()).error);
    showToast('Sesi dinonaktifkan', 'info');
    loadSessions(); loadStats();
  } catch (err) {
    showToast('Gagal: ' + err.message, 'error');
  }
}
window.expireSession = expireSession;

// ── Delete session ────────────────────────────────────────────────
let pendingDeleteUuid = null;

function confirmDelete(uuid, name) {
  pendingDeleteUuid = uuid;
  document.getElementById('modal-del-desc').textContent =
    `Hapus sesi "${name}"? Semua data seleksi foto akan dihapus permanen.`;
  openModal('modal-confirm-delete');
}
window.confirmDelete = confirmDelete;

document.getElementById('btn-confirm-delete').addEventListener('click', async () => {
  if (!pendingDeleteUuid) return;
  const spinner = document.getElementById('btn-del-spinner');
  const btn     = document.getElementById('btn-confirm-delete');
  btn.disabled = true; spinner.classList.remove('hidden');

  try {
    const res = await apiFetch(`/api/sessions/${pendingDeleteUuid}`, { method: 'DELETE' });
    if (!res.ok) throw new Error((await res.json()).error);
    closeAllModals();
    showToast('Sesi berhasil dihapus', 'success');
    loadSessions(); loadStats();
  } catch (err) {
    showToast('Hapus gagal: ' + err.message, 'error');
  } finally {
    btn.disabled = false; spinner.classList.add('hidden');
    pendingDeleteUuid = null;
  }
});

// ── Create new session ────────────────────────────────────────────
function openNewSessionModal() {
  document.getElementById('form-new-session').reset();
  document.getElementById('modal-alert').classList.add('hidden');
  openModal('modal-new-session');
}

document.getElementById('btn-new-session').addEventListener('click', openNewSessionModal);

// Wire up "empty state" button
const btnNewEmpty = document.getElementById('btn-new-session-empty');
if (btnNewEmpty) btnNewEmpty.addEventListener('click', openNewSessionModal);

document.getElementById('form-new-session').addEventListener('submit', async (e) => {
  e.preventDefault();

  const alertEl   = document.getElementById('modal-alert');
  const btnCreate = document.getElementById('btn-create');
  const btnText   = document.getElementById('btn-create-text');
  const spinner   = document.getElementById('btn-create-spinner');

  const clientName     = document.getElementById('client-name').value.trim();
  const clientPhone    = document.getElementById('client-phone').value.trim();
  const folderUrl      = document.getElementById('folder-url').value.trim();
  const resultDriveUrl = document.getElementById('new-result-drive-url')?.value.trim() || '';
  const photoLimit     = document.getElementById('photo-limit').value;

  alertEl.classList.add('hidden');

  if (!clientName) {
    alertEl.textContent = 'Nama Klien wajib diisi (minimal 2 karakter)';
    alertEl.classList.remove('hidden');
    return;
  }

  if (!folderUrl || (!folderUrl.startsWith('http://') && !folderUrl.startsWith('https://'))) {
    alertEl.textContent = 'Folder URL Google Drive harus berupa link URL yang valid (diawali https://)';
    alertEl.classList.remove('hidden');
    return;
  }

  const limitNum = parseInt(photoLimit, 10);
  if (isNaN(limitNum) || limitNum < 1) {
    alertEl.textContent = 'Batas Foto (Limit) harus berupa angka minimal 1';
    alertEl.classList.remove('hidden');
    return;
  }

  btnCreate.disabled = true;
  btnText.textContent = 'Membuat...';
  spinner.classList.remove('hidden');

  try {
    const res  = await apiFetch('/api/sessions', {
      method: 'POST',
      body:   JSON.stringify({ clientName, clientPhone, folderUrl, photoLimit, resultDriveUrl }),
    });
    const data = await res.json();

    if (!res.ok) {
      alertEl.textContent = data.error || 'Gagal membuat sesi';
      alertEl.classList.remove('hidden');
      return;
    }

    closeAllModals();
    showShareLink(data.uuid, data.shortSlug);

    loadSessions(); loadStats();
    showToast('Sesi berhasil dibuat!', 'success');

  } catch (err) {
    alertEl.textContent = 'Server error: ' + err.message;
    alertEl.classList.remove('hidden');
  } finally {
    btnCreate.disabled = false;
    btnText.textContent = 'Buat Sesi';
    spinner.classList.add('hidden');
  }
});

// ── Edit session ──────────────────────────────────────────────────
function openEditSessionModal(uuid) {
  const session = sessions.find(s => s.uuid === uuid);
  if (!session) return;

  document.getElementById('edit-session-uuid').value = session.uuid;
  document.getElementById('edit-client-name').value = session.client_name || '';
  document.getElementById('edit-client-phone').value = session.active_phone || session.client_phone || '';
  document.getElementById('edit-folder-url').value = session.folder_url || '';
  document.getElementById('edit-result-drive-url').value = session.result_drive_url || '';
  document.getElementById('edit-photo-limit').value = session.photo_limit || 10;
  
  document.getElementById('modal-edit-alert').classList.add('hidden');
  openModal('modal-edit-session');
}
window.openEditSessionModal = openEditSessionModal;

document.getElementById('form-edit-session').addEventListener('submit', async (e) => {
  e.preventDefault();

  const alertEl   = document.getElementById('modal-edit-alert');
  const btnUpdate = document.getElementById('btn-update-session');
  const btnText   = document.getElementById('btn-update-session-text');
  const spinner   = document.getElementById('btn-update-session-spinner');

  const uuid           = document.getElementById('edit-session-uuid').value;
  const clientName     = document.getElementById('edit-client-name').value.trim();
  const clientPhone    = document.getElementById('edit-client-phone').value.trim();
  const folderUrl      = document.getElementById('edit-folder-url').value.trim();
  const resultDriveUrl = document.getElementById('edit-result-drive-url').value.trim();
  const photoLimit     = document.getElementById('edit-photo-limit').value;

  alertEl.classList.add('hidden');

  if (!clientName) {
    alertEl.textContent = 'Nama Klien wajib diisi (minimal 2 karakter)';
    alertEl.classList.remove('hidden');
    return;
  }

  if (!folderUrl || (!folderUrl.startsWith('http://') && !folderUrl.startsWith('https://'))) {
    alertEl.textContent = 'Folder URL Google Drive harus berupa link URL yang valid (diawali https://)';
    alertEl.classList.remove('hidden');
    return;
  }

  const limitNum = parseInt(photoLimit, 10);
  if (isNaN(limitNum) || limitNum < 1) {
    alertEl.textContent = 'Batas Foto (Limit) harus berupa angka minimal 1';
    alertEl.classList.remove('hidden');
    return;
  }

  btnUpdate.disabled = true;
  btnText.textContent = 'Menyimpan...';
  spinner.classList.remove('hidden');

  try {
    const res  = await apiFetch(`/api/sessions/${uuid}`, {
      method: 'PATCH',
      body:   JSON.stringify({ clientName, clientPhone, folderUrl, photoLimit, resultDriveUrl }),
    });
    const data = await res.json();

    if (!res.ok) {
      alertEl.textContent = data.error || 'Gagal memperbarui sesi';
      alertEl.classList.remove('hidden');
      return;
    }

    closeModal('modal-edit-session');
    loadSessions();
    showToast('Sesi berhasil diperbarui!', 'success');

  } catch (err) {
    alertEl.textContent = 'Server error: ' + err.message;
    alertEl.classList.remove('hidden');
  } finally {
    btnUpdate.disabled = false;
    btnText.textContent = 'Simpan Perubahan';
    spinner.classList.add('hidden');
  }
});

// ── Copy link button ──────────────────────────────────────────────
document.getElementById('btn-copy-link').addEventListener('click', () => {
  const val = document.getElementById('gallery-link-input').value;
  navigator.clipboard.writeText(val).then(() => {
    showToast('Link berhasil disalin!', 'success');
    const btn = document.getElementById('btn-copy-link');
    btn.textContent = '✓ Disalin';
    setTimeout(() => { btn.textContent = 'Salin'; }, 2000);
  });
});

// ── Change password ───────────────────────────────────────────────
document.getElementById('btn-change-pass').addEventListener('click', () => {
  document.getElementById('form-change-pass').reset();
  const alertEl = document.getElementById('modal-pass-alert');
  alertEl.className = 'alert hidden';
  openModal('modal-change-pass');
});

document.getElementById('form-change-pass').addEventListener('submit', async (e) => {
  e.preventDefault();

  const alertEl  = document.getElementById('modal-pass-alert');
  const btnSave  = document.getElementById('btn-save-pass');
  const spinner  = document.getElementById('btn-pass-spinner');

  const currentPassword = document.getElementById('pass-current').value;
  const newPassword     = document.getElementById('pass-new').value;
  const confirmPassword = document.getElementById('pass-confirm').value;

  alertEl.className = 'alert hidden';

  if (newPassword !== confirmPassword) {
    alertEl.textContent = 'Password baru tidak cocok';
    alertEl.className = 'alert alert-error';
    return;
  }
  if (newPassword.length < 6) {
    alertEl.textContent = 'Password baru minimal 6 karakter';
    alertEl.className = 'alert alert-error';
    return;
  }

  btnSave.disabled = true; spinner.classList.remove('hidden');

  try {
    const res  = await apiFetch('/api/auth/change-password', {
      method: 'POST',
      body:   JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();

    if (!res.ok) {
      alertEl.textContent = data.error || 'Gagal mengubah password';
      alertEl.className = 'alert alert-error';
      return;
    }

    closeAllModals();
    showToast('Password berhasil diubah!', 'success');

  } catch (err) {
    alertEl.textContent = 'Server error: ' + err.message;
    alertEl.className = 'alert alert-error';
  } finally {
    btnSave.disabled = false; spinner.classList.add('hidden');
  }
});

// ── Wire all modal close buttons ──────────────────────────────────
document.querySelectorAll('.modal-close').forEach(btn => {
  btn.addEventListener('click', closeAllModals);
});
['modal-created-close','modal-sel-close','modal-pass-close','modal-pass-close2','modal-del-close','modal-del-cancel']
  .forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', closeAllModals);
  });

document.getElementById('btn-created-done').addEventListener('click', closeAllModals);

const filterSearchEl = document.getElementById('filter-session-search');
const filterStatusEl = document.getElementById('filter-session-status');
if (filterSearchEl) filterSearchEl.addEventListener('input', applySessionFilters);
if (filterStatusEl) filterStatusEl.addEventListener('change', applySessionFilters);

// ── Preview & Kirim Pesan Sesi (DELIVERY / EDIT / SELESAI) ───────
let currentDeliveryTarget = { uuid: null, templateType: 'DELIVERY' };

async function openSendDeliveryModal(uuid, templateType) {
  currentDeliveryTarget = { uuid, templateType };
  const titleEl = document.getElementById('delivery-modal-title');
  const badgeEl = document.getElementById('delivery-type-badge');
  const alertEl = document.getElementById('delivery-eligibility-alert');
  const phoneEl = document.getElementById('delivery-recipient-phone');
  const msgEl = document.getElementById('delivery-message-preview');
  const btnSend = document.getElementById('btn-confirm-send-delivery');
  const histEl = document.getElementById('delivery-history-list');

  if (!badgeEl || !msgEl) return;
  badgeEl.textContent = templateType;
  alertEl.classList.add('hidden');
  msgEl.value = 'Memuat preview pesan...';
  histEl.innerHTML = '<div>Memuat riwayat...</div>';
  btnSend.disabled = true;

  openModal('modal-send-delivery');

  try {
    const [prevRes, histRes] = await Promise.all([
      apiFetch(`/api/sessions/${uuid}/preview-message`, {
        method: 'POST',
        body: JSON.stringify({ templateType }),
      }),
      apiFetch(`/api/sessions/${uuid}/deliveries`),
    ]);

    const prevData = await prevRes.json();
    if (!prevRes.ok) throw new Error(prevData.error || 'Gagal memuat preview');

    titleEl.textContent = prevData.label || 'Kirim Pesan Sesi';
    phoneEl.value = prevData.recipientPhone || '';
    msgEl.value = prevData.message || '';

    if (!prevData.eligible) {
      alertEl.textContent = prevData.reason || 'Sesi belum memenuhi syarat untuk mengirim template ini.';
      alertEl.classList.remove('hidden');
      btnSend.disabled = true;
    } else {
      alertEl.classList.add('hidden');
      btnSend.disabled = false;
    }

    const histRows = await histRes.json();
    if (!histRes.ok || !Array.isArray(histRows) || !histRows.length) {
      histEl.innerHTML = '<div class="opacity-70">Belum ada riwayat pengiriman untuk sesi ini.</div>';
    } else {
      histEl.innerHTML = histRows.map((h) => {
        const ok = h.status === 'terkirim';
        const badge = ok
          ? '<span class="text-emerald-400 font-semibold">Terkirim</span>'
          : '<span class="text-red-400 font-semibold">Gagal</span>';
        return `<div class="flex items-center justify-between gap-2 p-2 rounded bg-surface-container-low border border-outline-variant/20">
          <div><span class="font-semibold text-on-surface">${escHtml(h.template_type)}</span> → ${escHtml(h.recipient_phone || '-')}</div>
          <div class="text-right">${badge} • ${formatDate(h.sent_at)}</div>
        </div>`;
      }).join('');
    }
  } catch (err) {
    alertEl.textContent = err.message;
    alertEl.classList.remove('hidden');
  }
}
window.openSendDeliveryModal = openSendDeliveryModal;

const btnConfirmSendDelivery = document.getElementById('btn-confirm-send-delivery');
if (btnConfirmSendDelivery) {
  btnConfirmSendDelivery.addEventListener('click', async () => {
    const { uuid, templateType } = currentDeliveryTarget;
    if (!uuid) return;
    const phone = document.getElementById('delivery-recipient-phone').value.trim();
    const customMessage = document.getElementById('delivery-message-preview').value.trim();
    const spinner = document.getElementById('btn-send-delivery-spinner');
    btnConfirmSendDelivery.disabled = true;
    spinner.classList.remove('hidden');

    try {
      const res = await apiFetch(`/api/sessions/${uuid}/send-message`, {
        method: 'POST',
        body: JSON.stringify({ templateType, recipientPhone: phone, customMessage }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim pesan');
      showToast(data.message || 'Pesan berhasil dikirim!', 'success');
      closeModal('modal-send-delivery');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btnConfirmSendDelivery.disabled = false;
      spinner.classList.add('hidden');
    }
  });
}

// ── Initial load ──────────────────────────────────────────────────
loadStats();
loadSessions();
