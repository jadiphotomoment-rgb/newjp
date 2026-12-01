/* ============================================================
   ADMIN NAV & RBAC HELPER — Jadiphoto.Moment
   ============================================================ */
'use strict';

(function () {
  const token = localStorage.getItem('sf_token');
  const adminStr = localStorage.getItem('sf_admin');

  // Helper parsing payload JWT tanpa library luar
  function parseJwtPayload(jwtToken) {
    if (!jwtToken) return null;
    try {
      const parts = jwtToken.split('.');
      if (parts.length !== 3) return null;
      const base64Url = parts[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(c => {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      return JSON.parse(jsonPayload);
    } catch (_) {
      return null;
    }
  }

  // Helper pembersihan sesi dan redirect ke login dengan pesan jelas
  function handleSessionExpired(reason = 'expired') {
    localStorage.removeItem('sf_token');
    localStorage.removeItem('sf_admin');
    localStorage.removeItem('sf_login_time');
    localStorage.removeItem('sf_token_expires_at');
    const redirectUrl = reason === 'expired' ? '/admin/login.html?expired=1' : '/admin/login.html';
    window.location.replace(redirectUrl);
  }

  // 1. Guard Autentikasi & Validasi Sesi 24 Jam
  const currentPath = window.location.pathname;
  if (!currentPath.includes('login.html')) {
    if (!token) {
      window.location.replace('/admin/login.html');
      return;
    }

    const payload = parseJwtPayload(token);
    if (payload && payload.exp) {
      const expiresAtMs = payload.exp * 1000;
      const now = Date.now();
      if (now >= expiresAtMs) {
        handleSessionExpired('expired');
        return;
      }

      // Jadwalkan auto-logout tepat saat batas 24 jam tercapai
      const msRemaining = expiresAtMs - now;
      if (msRemaining > 0 && msRemaining < 2147483647) {
        setTimeout(() => {
          handleSessionExpired('expired');
        }, msRemaining);
      }
    }
  }

  let admin = {};
  try {
    admin = JSON.parse(adminStr || '{}');
  } catch (_) {}

  // Simpan data admin global & permissions
  window.currentUser = admin;
  window.userPermissions = new Set(admin.permissions || []);

  window.hasPermission = function (permKey) {
    if (!permKey) return true;
    if (admin.role === 'owner' || admin.role === 'admin') return true;
    if (window.userPermissions && window.userPermissions.has('*')) return true;
    return Boolean(window.userPermissions && window.userPermissions.has(permKey));
  };

  // Fetch /api/auth/me untuk sinkronisasi state user & permissions terbaru
  async function syncAuthMe() {
    if (!token) return;
    try {
      const res = await fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.status === 401) {
        handleSessionExpired('expired');
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          admin = Object.assign(admin, data.user);
          window.currentUser = admin;
        }
        if (Array.isArray(data.permissions)) {
          window.userPermissions = new Set(data.permissions);
        }
        window.dispatchEvent(new CustomEvent('auth:ready', { detail: { user: admin, permissions: data.permissions } }));
        applyRbacUI();
      }
    } catch (_) {}
  }

  // 2. DOM Ready Initializer
  document.addEventListener('DOMContentLoaded', () => {
    applyRbacUI();
    initSidebarDrawer();
    fetchPendingApprovalsCount();
    syncAuthMe();
  });


  // 3. Terapkan RBAC pada Antarmuka (Navigasi & Badge)
  function applyRbacUI() {
    const isOwner = admin.role === 'owner' || admin.role === 'admin';

    // Menu bertanda data-role="owner": selalu tampilkan, tapi non-owner diarahkan ke /403.html saat diklik
    document.querySelectorAll('[data-role="owner"]').forEach(el => {
      // Hapus handler lama (jika applyRbacUI dipanggil ulang)
      el.removeEventListener('click', el._ownerClickHandler);

      if (!isOwner) {
        el.style.opacity = '0.45';
        el.style.pointerEvents = 'auto';
        el.setAttribute('title', 'Hanya dapat diakses oleh Owner');
        el._ownerClickHandler = function (e) {
          e.preventDefault();
          window.location.href = '/403.html';
        };
        el.addEventListener('click', el._ownerClickHandler);
      } else {
        // Owner: pastikan tampil normal (hapus efek dim jika sebelumnya non-owner)
        el.style.opacity = '';
        el.style.pointerEvents = '';
        el.removeAttribute('title');
        el._ownerClickHandler = null;
      }
    });

    // Pasang User Profile / Role Badge jika ada container
    const profileContainer = document.getElementById('user-profile-badge') || document.querySelector('.user-profile-badge');
    if (profileContainer) {
      const roleBadgeClass = isOwner
        ? 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
        : 'bg-primary/15 text-primary border border-primary/30';
      const roleIcon = isOwner ? 'crown' : 'badge';
      const roleShortLabel = isOwner ? 'Owner' : 'Staff';
      const rawName = admin.name || admin.nama || 'Admin';
      // Bersihkan jika nama sudah mengandung suffix peran agar tidak ganda
      const cleanName = rawName.replace(/\s*\((Owner|Staff|Administrator)\)/gi, '').trim() || 'Admin';
      const fullTooltip = `${cleanName} • ${roleShortLabel}`;

      const iconFn = window.renderAdminIcon || ((n, c) => `<span class="material-symbols-outlined ${c || ''}">${n}</span>`);
      profileContainer.innerHTML = `
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-full ${roleBadgeClass} text-xs font-semibold max-w-[190px]" title="${fullTooltip}">
          ${iconFn(roleIcon, 'text-sm shrink-0')}
          <span class="truncate">${cleanName}</span>
          <span class="text-[10px] uppercase font-bold tracking-wider shrink-0 opacity-80">(${roleShortLabel})</span>
        </div>
      `;
    }

    // Update #nav-username jika ada di header/sidebar klasik
    const navUsername = document.getElementById('nav-username');
    if (navUsername) {
      const displayName = admin.name || admin.nama || 'Admin';
      const roleLabel = isOwner ? 'Owner' : 'Staff';
      navUsername.innerHTML = `${displayName} <span class="text-xs px-2 py-0.5 rounded ${isOwner ? 'bg-amber-500/20 text-amber-500' : 'bg-primary/20 text-primary'} font-semibold ml-1">${roleLabel}</span>`;
    }

    // Sambungkan tombol logout
    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
      btnLogout.addEventListener('click', handleLogout);
    }

    // Sambungkan tombol ganti password
    const btnChangePass = document.getElementById('btn-change-pass');
    if (btnChangePass) {
      btnChangePass.addEventListener('click', openChangePasswordModal);
    }
  }

  // 4. Update Badge Jumlah Approval Pending di Menu
  async function fetchPendingApprovalsCount() {
    const badgeEl = document.getElementById('approval-badge-count');
    if (!badgeEl) return;

    try {
      const res = await fetch('/api/approvals?status=pending&limit=1', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const total = (data.items || []).length;
        if (total > 0) {
          badgeEl.textContent = total > 99 ? '99+' : total;
          badgeEl.classList.remove('hidden');
        } else {
          badgeEl.classList.add('hidden');
        }
      }
    } catch (_) {}
  }

  // 5. Logout Handler
  async function handleLogout() {
    if (!confirm('Apakah Anda yakin ingin keluar?')) return;
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    } catch (_) {}

    localStorage.removeItem('sf_token');
    localStorage.removeItem('sf_admin');
    localStorage.removeItem('sf_login_time');
    localStorage.removeItem('sf_token_expires_at');
    window.location.replace('/admin/login.html');
  }

  // 6. Modal Ganti Password Global
  function openChangePasswordModal() {
    let modal = document.getElementById('global-change-pass-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'global-change-pass-modal';
      modal.className = 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm';
      modal.innerHTML = `
        <div class="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl w-full max-w-md p-6 shadow-xl relative text-on-surface">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold">Ganti Password Akun</h3>
            <button class="text-on-surface-variant hover:text-on-surface" id="close-change-pass-btn" aria-label="Tutup">
              ${(window.renderAdminIcon || ((n) => `<span class="material-symbols-outlined">${n}</span>`))('close')}
            </button>
          </div>
          <form id="global-change-pass-form" class="space-y-4">
            <div id="change-pass-alert" class="hidden p-3 rounded-lg text-sm bg-error-container text-on-error-container"></div>
            <div>
              <label class="block text-xs font-semibold mb-1 text-on-surface-variant uppercase">Password Saat Ini</label>
              <input type="password" id="current-pass-input" required class="w-full bg-surface-container-low border border-outline-variant/40 rounded-lg p-2.5 text-sm focus:outline-none focus:border-primary">
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1 text-on-surface-variant uppercase">Password Baru (min 8 karakter)</label>
              <input type="password" id="new-pass-input" minlength="8" required class="w-full bg-surface-container-low border border-outline-variant/40 rounded-lg p-2.5 text-sm focus:outline-none focus:border-primary">
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1 text-on-surface-variant uppercase">Konfirmasi Password Baru</label>
              <input type="password" id="confirm-pass-input" minlength="8" required class="w-full bg-surface-container-low border border-outline-variant/40 rounded-lg p-2.5 text-sm focus:outline-none focus:border-primary">
            </div>
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" id="cancel-change-pass-btn" class="px-4 py-2 rounded-lg text-sm font-semibold hover:bg-surface-container">Batal</button>
              <button type="submit" id="submit-change-pass-btn" class="px-4 py-2 bg-primary text-on-primary rounded-lg text-sm font-semibold hover:opacity-90">Simpan Password</button>
            </div>
          </form>
        </div>
      `;
      document.body.appendChild(modal);

      modal.querySelector('#close-change-pass-btn').addEventListener('click', () => modal.classList.add('hidden'));
      modal.querySelector('#cancel-change-pass-btn').addEventListener('click', () => modal.classList.add('hidden'));

      modal.querySelector('#global-change-pass-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const currentPass = modal.querySelector('#current-pass-input').value;
        const newPass = modal.querySelector('#new-pass-input').value;
        const confirmPass = modal.querySelector('#confirm-pass-input').value;
        const alertEl = modal.querySelector('#change-pass-alert');

        if (newPass !== confirmPass) {
          alertEl.textContent = 'Konfirmasi password baru tidak cocok';
          alertEl.classList.remove('hidden');
          return;
        }

        const submitBtn = modal.querySelector('#submit-change-pass-btn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Menyimpan...';

        try {
          const res = await fetch('/api/auth/change-password', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ currentPassword: currentPass, newPassword: newPass })
          });
          const resData = await res.json();
          if (!res.ok) {
            alertEl.textContent = resData.error || 'Gagal mengubah password';
            alertEl.classList.remove('hidden');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Simpan Password';
            return;
          }

          alert('Password berhasil diperbarui. Silakan login kembali.');
          localStorage.removeItem('sf_token');
          localStorage.removeItem('sf_admin');
          window.location.replace('/admin/login.html');
        } catch (_) {
          alertEl.textContent = 'Terjadi kesalahan jaringan.';
          alertEl.classList.remove('hidden');
          submitBtn.disabled = false;
          submitBtn.textContent = 'Simpan Password';
        }
      });
    }

    modal.classList.remove('hidden');
  }

  // ── Centralized Sidebar Drawer Controller (< 1024px) ─────────
  function initSidebarDrawer() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    let backdrop = document.getElementById('sidebar-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'sidebar-backdrop';
      backdrop.className = 'sidebar-backdrop hidden md:hidden lg:hidden';
      document.body.appendChild(backdrop);
    }

    function syncAriaExpanded(isOpen) {
      document.querySelectorAll('[data-sidebar-toggle]').forEach(btn => {
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
    }

    function openSidebar() {
      sidebar.classList.add('sidebar-open');
      sidebar.classList.remove('-translate-x-full');
      sidebar.setAttribute('data-open', 'true');
      backdrop.classList.remove('hidden');
      document.documentElement.classList.add('overflow-hidden');
      document.body.classList.add('overflow-hidden');
      syncAriaExpanded(true);
    }

    function closeSidebar() {
      sidebar.classList.remove('sidebar-open');
      sidebar.classList.add('-translate-x-full');
      sidebar.removeAttribute('data-open');
      backdrop.classList.add('hidden');
      document.documentElement.classList.remove('overflow-hidden');
      document.body.classList.remove('overflow-hidden');
      syncAriaExpanded(false);
    }

    window.toggleSidebar = function(open) {
      const isCurrentlyOpen = sidebar.classList.contains('sidebar-open') ||
                              sidebar.getAttribute('data-open') === 'true' ||
                              !sidebar.classList.contains('-translate-x-full');
      const willOpen = open !== undefined ? open : !isCurrentlyOpen;
      if (willOpen) openSidebar();
      else closeSidebar();
    };

    // Event delegation pada document untuk buka/tutup drawer & klik link menu
    if (!document.documentElement.dataset.sidebarDelegated) {
      document.documentElement.dataset.sidebarDelegated = 'true';

      document.addEventListener('click', (e) => {
        const toggleBtn = e.target.closest('[data-sidebar-toggle], #btn-open-sidebar, #btn-hamburger, button[aria-label="Buka Menu"]');
        if (toggleBtn) {
          e.preventDefault();
          openSidebar();
          return;
        }

        const closeBtn = e.target.closest('[data-sidebar-close], button[aria-label="Tutup menu"]');
        if (closeBtn && sidebar.contains(closeBtn)) {
          e.preventDefault();
          closeSidebar();
          return;
        }

        const navLink = e.target.closest('#sidebar nav a');
        if (navLink && window.innerWidth < 1024) {
          closeSidebar();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && (sidebar.classList.contains('sidebar-open') || sidebar.getAttribute('data-open') === 'true')) {
          closeSidebar();
        }
      });
    }

    // Close on backdrop click
    backdrop.addEventListener('click', closeSidebar);

    // Reset drawer dan overflow-hidden body saat viewport >= 1024px
    const desktopMq = window.matchMedia('(min-width: 1024px)');
    const handleDesktopChange = (e) => {
      if (e.matches) closeSidebar();
    };
    if (desktopMq.addEventListener) desktopMq.addEventListener('change', handleDesktopChange);
    else if (desktopMq.addListener) desktopMq.addListener(handleDesktopChange);
    if (desktopMq.matches) closeSidebar();
  }

  // Export functions globally
  window.adminNav = {
    logout: handleLogout,
    openChangePassword: openChangePasswordModal,
    refreshPendingBadge: fetchPendingApprovalsCount,
    toggleSidebar: function(open) {
      if (window.toggleSidebar) window.toggleSidebar(open);
    }
  };
})();
