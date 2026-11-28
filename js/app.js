// ==========================================================================
// DIJEY CELL POS - APPLICATION LOGIC
// Dynamic single-page navigation, CRUD, Search, Pagination, & State
// ==========================================================================

const App = {
  currentPage: 'dashboard',
  userPageNumber: 1,
  userPageSize: 10,
  userSearchTerm: '',
  barangPageNumber: 1,
  barangPageSize: 10,
  barangSearchTerm: '',
  editingUserId: null,
  editingBarangId: null,

  // Barang Masuk state
  bmActiveTab: 'ready', // 'ready' atau 'terjual'
  bmPageNumber: 1,
  bmPageSize: 10,
  bmSearchTerm: '',
  bmFilterMonth: new Date().toISOString().slice(0, 7),
  editingBmId: null,

  // Barang Keluar state
  bkPageNumber: 1,
  bkPageSize: 10,
  bkSearchTerm: '',
  bkFilterMonth: new Date().toISOString().slice(0, 7),
  editingBkId: null,

  // Cash state
  cashPageNumber: 1,
  cashPageSize: 10,
  cashSearchTerm: '',
  cashFilterMonth: new Date().toISOString().slice(0, 7),
  editingCashId: null,

  // Servis state
  servisPageNumber: 1,
  servisPageSize: 10,
  servisSearchTerm: '',
  servisFilterMonth: new Date().toISOString().slice(0, 7),
  editingServisId: null,

  // Laporan state
  lapBmPageNumber: 1,
  lapBmPageSize: 10,
  lapBmSearchTerm: '',
  lapBmFilterMode: 'bulan', // 'hari', 'minggu', 'bulan', 'range'
  lapBmFilterDate: new Date().toISOString().split('T')[0],
  lapBmFilterMonth: new Date().toISOString().slice(0, 7),
  lapBmDateStart: new Date().toISOString().split('T')[0],
  lapBmDateEnd: new Date().toISOString().split('T')[0],

  lapBkPageNumber: 1,
  lapBkPageSize: 10,
  lapBkSearchTerm: '',
  lapBkFilterMode: 'bulan', // 'hari', 'minggu', 'bulan', 'range'
  lapBkFilterDate: new Date().toISOString().split('T')[0],
  lapBkFilterMonth: new Date().toISOString().slice(0, 7),
  lapBkDateStart: new Date().toISOString().split('T')[0],
  lapBkDateEnd: new Date().toISOString().split('T')[0],

  lapServisPageNumber: 1,
  lapServisPageSize: 10,
  lapServisSearchTerm: '',
  lapServisFilterMode: 'bulan', // 'hari', 'minggu', 'bulan', 'range'
  lapServisFilterDate: new Date().toISOString().split('T')[0],
  lapServisFilterMonth: new Date().toISOString().slice(0, 7),
  lapServisDateStart: new Date().toISOString().split('T')[0],
  lapServisDateEnd: new Date().toISOString().split('T')[0],

  lapTrxFilterType: 'bulan', // 'hari', 'minggu', 'bulan', 'tahun', 'custom'
  lapTrxDateStart: new Date().toISOString().split('T')[0],
  lapTrxDateEnd: new Date().toISOString().split('T')[0],
  lapTrxMonth: new Date().toISOString().slice(0, 7),
  lapTrxYear: String(new Date().getFullYear()),

  getCurrentUser() {
    try {
      const stored = sessionStorage.getItem('dijey_user');
      if (stored) {
        const u = JSON.parse(stored);
        if (u && (u.username || u.nama)) {
          let role = u.role || 'Manager';
          if (role.toLowerCase() !== 'investor') role = 'Manager';
          u.role = role;
          return u;
        }
      }
    } catch (e) {}

    // Jika belum login, redirect ke login.html
    window.location.replace('login.html');
    return null;
  },

  getUserRole() {
    const user = this.getCurrentUser();
    const r = (user.role || '').toLowerCase();
    if (r === 'investor') return 'investor';
    return 'manager';
  },

  isManager() {
    return this.getUserRole() === 'manager';
  },

  isInvestor() {
    return this.getUserRole() === 'investor';
  },

  isOwner() {
    return this.isManager();
  },

  isAdminOrOwner() {
    return true; // Baik manager maupun investor dapat melihat data modal & keuntungan
  },

  isPegawai() {
    return false;
  },

  canEdit() {
    return this.isManager(); // Hanya Manager yang bisa input/edit/hapus
  },

  canViewModal() {
    return true; // Manager & Investor keduanya berhak melihat harga beli/modal
  },

  init() {
    try {
      // Pastikan ada sesi aktif
      const sessionUser = this.getCurrentUser();

      // Update username & role in topbar from session
      const userNameEl = document.querySelector('.user-name');
      if (userNameEl) {
        const roleLabel = sessionUser.role ? ` (${sessionUser.role})` : '';
        userNameEl.textContent = (sessionUser.nama || sessionUser.username || 'Manager Toko') + roleLabel;
      }
    } catch (e) {
      console.warn("Init session error:", e);
    }

    // Update sidebar visibility based on Role
    try {
      this.updateRoleVisibility();
    } catch (e) {
      console.warn("updateRoleVisibility error:", e);
    }

    try {
      this.bindEvents();
    } catch (e) {
      console.warn("bindEvents error:", e);
    }

    try {
      this.render();
    } catch (e) {
      console.error("render error:", e);
    }

    try {
      this.updateTopbarNotification();
    } catch (e) {
      console.warn("updateTopbarNotification error:", e);
    }
  },

  // --------------------------------------------------------------------------
  // NOTIFIKASI PENGINGAT CLOSING BULANAN (Cut-Off Tgl 10)
  // --------------------------------------------------------------------------
  updateTopbarNotification() {
    const badge = document.getElementById('notifBadge');
    const menu = document.getElementById('notifDropdownMenu');
    const btn = document.getElementById('btnNotifBell');
    if (!badge || !menu) return;

    const notice = DB.getClosingNotice();

    if (notice.isNearClosing) {
      badge.style.display = 'flex';
      badge.textContent = notice.isClosingDay ? '!' : `H-${notice.diffDays}`;
      badge.style.backgroundColor = notice.level === 'danger' ? '#ef4444' : '#f59e0b';
      if (btn) btn.setAttribute('title', notice.title);
    } else {
      badge.style.display = 'none';
      if (btn) btn.setAttribute('title', 'Pemberitahuan Sistem');
    }

    // Render isi dropdown
    menu.innerHTML = `
      <div class="notif-header">
        <h4>
          <i class="fa-solid fa-bell" style="color: #6366f1;"></i> Pemberitahuan Sistem
        </h4>
        <span style="font-size: 11px; font-weight: 700; color: #64748b;">
          ${notice.isClosingDay ? '<span style="color:#ef4444;">HARI CLOSING</span>' : (notice.isNearClosing ? `<span style="color:#f59e0b;">H-${notice.diffDays} Menuju Closing</span>` : 'Siklus Berjalan')}
        </span>
      </div>

      <div class="notif-item">
        <div class="notif-item-icon" style="background: ${notice.level === 'danger' ? '#fee2e2' : (notice.level === 'warning' ? '#fef3c7' : '#e0f2fe')}; color: ${notice.level === 'danger' ? '#dc2626' : (notice.level === 'warning' ? '#d97706' : '#0284c7')};">
          <i class="fa-solid ${notice.isClosingDay ? 'fa-calendar-xmark' : 'fa-calendar-clock'}"></i>
        </div>
        <div class="notif-item-content">
          <div class="notif-item-title">${notice.title}</div>
          <div class="notif-item-desc">${notice.message}</div>
          <div class="notif-item-footer">
            <button class="btn-cyan" style="font-size: 11px; padding: 4px 10px; background: #0284c7;" onclick="App.navigateTo('laporan-bulanan'); document.getElementById('notifDropdownMenu').classList.remove('show');">
              <i class="fa-solid fa-file-invoice-dollar"></i> Buka Laporan Bulanan
            </button>
          </div>
        </div>
      </div>
    `;
  },

  toggleNotifDropdown(e) {
    if (e) e.stopPropagation();
    const menu = document.getElementById('notifDropdownMenu');
    const userMenu = document.getElementById('userDropdownMenu');
    if (userMenu) userMenu.classList.remove('show');
    if (menu) {
      menu.classList.toggle('show');
    }
  },

  updateRoleVisibility() {
    const isManager = this.isManager();
    const isInvestor = this.isInvestor();

    // Menu "Kelola User" hanya untuk Manager
    const kelolaUserNav = document.getElementById('navKelolaUser');
    if (kelolaUserNav) {
      const parentLi = kelolaUserNav.closest('.menu-item');
      if (parentLi) parentLi.style.display = isManager ? 'block' : 'none';
    }

    // Menu "Backup & Restore" hanya untuk Manager
    const backupNav = document.getElementById('navBackup');
    if (backupNav) {
      const parentLi = backupNav.closest('.menu-item');
      if (parentLi) parentLi.style.display = isManager ? 'block' : 'none';
    }

    // Sembunyikan tombol "Tambah Data" pada menu jika sedang login sebagai Investor
    const styleTag = document.getElementById('investor-role-style') || document.createElement('style');
    styleTag.id = 'investor-role-style';
    if (isInvestor) {
      styleTag.textContent = `
        .investor-hide { display: none !important; }
        .investor-badge { background: #38bdf8; color: #0369a1; padding: 2px 8px; border-radius: 4px; font-weight: 700; font-size: 11px; }
      `;
    } else {
      styleTag.textContent = ``;
    }
    if (!document.head.contains(styleTag)) {
      document.head.appendChild(styleTag);
    }
  },

  bindEvents() {
    // Sidebar toggle (hamburger)
    const toggleBtn = document.getElementById('toggleSidebar');
    const closeSidebarBtn = document.getElementById('btnCloseSidebar');
    const sidebarBackdrop = document.getElementById('sidebarBackdrop');

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        if (window.innerWidth <= 992) {
          document.body.classList.toggle('sidebar-mobile-open');
        } else {
          document.body.classList.toggle('sidebar-collapsed');
        }
      });
    }

    if (closeSidebarBtn) {
      closeSidebarBtn.addEventListener('click', () => {
        document.body.classList.remove('sidebar-mobile-open');
      });
    }

    if (sidebarBackdrop) {
      sidebarBackdrop.addEventListener('click', () => {
        document.body.classList.remove('sidebar-mobile-open');
      });
    }

    // User profile dropdown toggle
    const profileBtn = document.getElementById('userProfileDropdown');
    const dropdownMenu = document.getElementById('userDropdownMenu');
    const notifDropdown = document.getElementById('notifDropdownMenu');

    if (profileBtn && dropdownMenu) {
      profileBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdownMenu.classList.toggle('show');
        if (notifDropdown) notifDropdown.classList.remove('show');
      });
      document.addEventListener('click', () => {
        dropdownMenu.classList.remove('show');
        if (notifDropdown) notifDropdown.classList.remove('show');
      });
    }

    // Navigation links
    document.querySelectorAll('[data-page]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const page = link.getAttribute('data-page');
        this.navigateTo(page);
        if (window.innerWidth <= 992) {
          document.body.classList.remove('sidebar-mobile-open');
        }
      });
    });

    // Submenu toggles (for Barang Masuk, Barang Keluar, Cash) - only toggle on parent link click
    document.querySelectorAll('.has-submenu').forEach(item => {
      const link = item.querySelector(':scope > .menu-link');
      if (link) {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          item.classList.toggle('submenu-open');
        });
      }
    });

    // Logout button
    const logoutBtn = document.getElementById('btnLogout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        this.showConfirmModal("Konfirmasi Logout", "Apakah Anda yakin ingin keluar dari sistem Dijey Cell?", () => {
          sessionStorage.removeItem('dijey_logged_in');
          sessionStorage.removeItem('dijey_user');
          window.location.href = 'login.html';
        });
      });
    }
  },

  navigateTo(page, extra = {}) {
    const isOwner = this.isOwner();
    const isAdminOrOwner = this.isAdminOrOwner();

    // 1. Khusus Owner: Kelola User & Backup Restore
    if (['kelola-user', 'tambah-user', 'edit-user', 'backup-restore'].includes(page) && !isOwner) {
      this.showToast("Akses ditolak: Menu ini hanya dapat diakses oleh Owner Toko!", "danger");
      return;
    }

    // 2. Khusus Owner & Admin: Tambah/Edit Barang, Barang Masuk, Buku Kas, Laporan Transaksi
    if (['tambah-barang', 'edit-barang', 'barang-masuk', 'barang-masuk-all', 'tambah-barang-masuk', 'edit-barang-masuk', 'cash', 'cash-all', 'tambah-cash', 'edit-cash', 'laporan-transaksi', 'laporan-barang-masuk'].includes(page) && !isAdminOrOwner) {
      this.showToast("Akses ditolak: Anda tidak memiliki wewenang untuk membuka halaman ini!", "danger");
      return;
    }

    this.currentPage = page;
    if (extra.userId) this.editingUserId = extra.userId;
    if (extra.barangId) this.editingBarangId = extra.barangId;
    if (extra.bmId) this.editingBmId = extra.bmId;
    if (extra.bkId) this.editingBkId = extra.bkId;
    if (extra.cashId) this.editingCashId = extra.cashId;
    if (extra.servisId) this.editingServisId = extra.servisId;

    // Update active state in sidebar
    document.querySelectorAll('.menu-item, .submenu-item').forEach(item => {
      item.classList.remove('active');
    });

    // Map sub-pages (tambah/edit) to their parent menu link
    let pageForMenu = page;
    if (page === 'tambah-user' || page === 'edit-user') pageForMenu = 'kelola-user';
    if (page === 'tambah-barang' || page === 'edit-barang') pageForMenu = 'data-barang';
    if (page === 'tambah-barang-masuk' || page === 'edit-barang-masuk') pageForMenu = 'barang-masuk';
    if (page === 'tambah-barang-keluar' || page === 'edit-barang-keluar') pageForMenu = 'barang-keluar';
    if (page === 'tambah-cash' || page === 'edit-cash') pageForMenu = 'cash';
    if (page === 'tambah-servis' || page === 'edit-servis') pageForMenu = 'servis';

    const activeLink = document.querySelector(`[data-page="${pageForMenu}"]`);
    if (activeLink) {
      const parentSubmenuItem = activeLink.closest('.submenu-item');
      const parentMenuItem = activeLink.closest('.menu-item');
      if (parentSubmenuItem) parentSubmenuItem.classList.add('active');
      if (parentMenuItem) parentMenuItem.classList.add('active');

      const parentHasSubmenu = activeLink.closest('.has-submenu');
      if (parentHasSubmenu) {
        parentHasSubmenu.classList.add('submenu-open');
        parentHasSubmenu.classList.add('active');
      }
    }

    this.render();
    try {
      this.updateTopbarNotification();
    } catch (e) {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  formatRupiah(amount, withDecimals = true) {
    const num = Number(amount) || 0;
    const formatted = new Intl.NumberFormat('id-ID').format(num);
    return withDecimals ? `Rp ${formatted},00` : `Rp ${formatted}`;
  },

  // Format angka ke ribuan bertitik (contoh: 5000000 -> "5.000.000")
  formatRibuan(value) {
    if (value === null || value === undefined || value === '') return '';
    const cleanStr = String(value).replace(/[^0-9]/g, '');
    if (!cleanStr) return '';
    return new Intl.NumberFormat('id-ID').format(Number(cleanStr));
  },

  // Mengubah string bertitik menjadi angka murni (contoh: "5.000.000" -> 5000000)
  parseRibuan(formattedStr) {
    if (formattedStr === null || formattedStr === undefined || formattedStr === '') return 0;
    const clean = String(formattedStr).replace(/[^0-9]/g, '');
    return clean ? parseInt(clean, 10) : 0;
  },

  // Event handler live input: otomatis memformat ribuan bertitik saat pengguna mengetik
  handleInputRibuan(inputEl, callback) {
    if (!inputEl) return;
    const originalPos = inputEl.selectionStart;
    const originalLength = inputEl.value.length;

    const rawVal = inputEl.value.replace(/[^0-9]/g, '');
    if (!rawVal) {
      inputEl.value = '';
      if (typeof callback === 'function') callback(0);
      return;
    }

    const formatted = new Intl.NumberFormat('id-ID').format(Number(rawVal));
    inputEl.value = formatted;

    // Hitung posisi kursor baru agar nyaman saat mengetik di tengah / akhir teks
    const newLength = formatted.length;
    const posDiff = newLength - originalLength;
    const newCursorPos = Math.max(0, (originalPos || 0) + posDiff);
    try {
      inputEl.setSelectionRange(newCursorPos, newCursorPos);
    } catch (e) {}

    if (typeof callback === 'function') {
      callback(Number(rawVal));
    }
  },

  formatTanggalIndo(dateStr) {
    if (!dateStr) return '-';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const day = parseInt(parts[2], 10);
    const month = months[parseInt(parts[1], 10) - 1] || parts[1];
    const year = parts[0];
    return `${day} ${month} ${year}`;
  },

  formatBulanTahun(yearMonthStr) {
    if (!yearMonthStr) return '-';
    const parts = yearMonthStr.split('-');
    if (parts.length < 2) return yearMonthStr;
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const mIdx = parseInt(parts[1], 10) - 1;
    const month = months[mIdx] || parts[1];
    const year = parts[0];
    return `${month} ${year}`;
  },

  escapeHtml(str) {
    if (str === undefined || str === null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },

  getMonthOptions(selectedVal, extraDataList = []) {
    const monthMap = new Map();
    const monthsName = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];

    // Tambahkan 12 bulan terakhir dari sekarang
    const now = new Date();
    for (let i = 0; i < 24; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = `${monthsName[d.getMonth()]} ${d.getFullYear()}`;
      monthMap.set(val, label);
    }

    // Tambahkan bulan dari data transaksi yang ada jika belum terdaftar
    if (Array.isArray(extraDataList)) {
      extraDataList.forEach(item => {
        const tgl = item.tanggal || item.tanggalMasuk || item.tanggalSelesai;
        if (tgl && tgl.length >= 7) {
          const val = tgl.slice(0, 7);
          if (!monthMap.has(val)) {
            const [y, m] = val.split('-');
            const mIdx = parseInt(m, 10) - 1;
            const label = `${monthsName[mIdx] || m} ${y}`;
            monthMap.set(val, label);
          }
        }
      });
    }

    if (selectedVal && !monthMap.has(selectedVal)) {
      const [y, m] = selectedVal.split('-');
      const mIdx = parseInt(m, 10) - 1;
      monthMap.set(selectedVal, `${monthsName[mIdx] || m} ${y}`);
    }

    // Sort descending (bulan terbaru di atas)
    const sortedKeys = Array.from(monthMap.keys()).sort().reverse();
    return sortedKeys.map(k => `
      <option value="${k}" ${k === selectedVal ? 'selected' : ''}>${monthMap.get(k)}</option>
    `).join('');
  },

  getClosingMonthOptions(selectedVal) {
    const now = new Date();
    const options = [];
    const monthsName = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    // Daftar 24 periode closing per tanggal 10
    for (let i = -1; i < 24; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const period = DB.getClosingPeriodRange(val);
      const cleanMonthName = monthsName[d.getMonth()];
      options.push({
        val,
        label: `${cleanMonthName} ${d.getFullYear()} (${period.shortPeriodLabel})`
      });
    }

    return options.map(opt => `
      <option value="${opt.val}" ${opt.val === selectedVal ? 'selected' : ''}>${opt.label}</option>
    `).join('');
  },

  render() {
    const content = document.getElementById('appContent');
    if (!content) {
      console.error("Elemen #appContent tidak ditemukan di DOM!");
      return;
    }

    try {
      switch (this.currentPage) {
        case 'dashboard':
          this.renderDashboard(content);
          break;
        case 'kelola-user':
          this.renderKelolaUser(content);
          break;
        case 'tambah-user':
          this.renderFormUser(content, false);
          break;
        case 'edit-user':
          this.renderFormUser(content, true);
          break;
        case 'data-barang':
          this.renderDataBarang(content);
          break;
        case 'tambah-barang':
          this.renderFormBarang(content, false);
          break;
        case 'edit-barang':
          this.renderFormBarang(content, true);
          break;
        case 'barang-masuk':
          this.renderBarangMasuk(content, false);
          break;
        case 'barang-masuk-all':
          this.renderBarangMasuk(content, true);
          break;
        case 'tambah-barang-masuk':
          this.renderFormBarangMasuk(content, false);
          break;
        case 'edit-barang-masuk':
          this.renderFormBarangMasuk(content, true);
          break;
        case 'barang-keluar':
          this.renderBarangKeluar(content, false);
          break;
        case 'barang-keluar-all':
          this.renderBarangKeluar(content, true);
          break;
        case 'tambah-barang-keluar':
          this.renderFormBarangKeluar(content, false);
          break;
        case 'edit-barang-keluar':
          this.renderFormBarangKeluar(content, true);
          break;
        case 'cash':
          this.renderCash(content, false);
          break;
        case 'cash-all':
          this.renderCash(content, true);
          break;
        case 'tambah-cash':
          this.renderFormCash(content, false);
          break;
        case 'edit-cash':
          this.renderFormCash(content, true);
          break;
        case 'servis':
          this.renderServis(content, false);
          break;
        case 'servis-all':
          this.renderServis(content, true);
          break;
        case 'tambah-servis':
          this.renderFormServis(content, false);
          break;
        case 'edit-servis':
          this.renderFormServis(content, true);
          break;
        case 'laporan-barang-masuk':
          this.renderLaporanBarangMasuk(content);
          break;
        case 'laporan-barang-keluar':
          this.renderLaporanBarangKeluar(content);
          break;
        case 'laporan-servis':
          this.renderLaporanServis(content);
          break;
        case 'laporan-transaksi':
          this.renderLaporanTransaksi(content);
          break;
        case 'closingan-harian':
        case 'laporan-harian':
          this.renderLaporanHarian(content);
          break;
        case 'laporan-bulanan':
          this.renderLaporanBulanan(content);
          break;
        case 'rekap-stok-ready':
          this.renderRekapStokReady(content);
          break;
        case 'backup-restore':
          this.renderBackupRestore(content);
          break;
        default:
          this.renderDashboard(content);
      }
    } catch (err) {
      console.error("Error rendering view:", err);
      content.innerHTML = `
        <div style="padding: 24px; background: #fff; border-radius: 8px; margin: 20px;">
          <h2 style="color: #ef4444; margin-bottom: 10px;">Terjadi Kendala Memuat Tampilan</h2>
          <p style="color: #64748b; font-size: 13px;">${err.message}</p>
          <button class="btn-primary" style="margin-top: 15px;" onclick="location.reload()">Muat Ulang Halaman</button>
        </div>
      `;
    }
  },

  // --------------------------------------------------------------------------
  // DASHBOARD VIEW (Khusus Manager Toko & Investor)
  // --------------------------------------------------------------------------
  renderDashboard(container) {
    const financials = DB.getFinancials();
    const todayStr = new Date().toISOString().split('T')[0];
    const todaySummary = DB.getProfitSummary(todayStr, null);
    
    // Siklus Closing Aktif (Cut-Off per Tanggal 10)
    const activeClosing = DB.getClosingPeriodRange();
    const monthSummary = DB.getProfitSummary(null, activeClosing.cycleMonthStr);
    const notice = DB.getClosingNotice();
    const isInvestor = this.isInvestor();
    const isManager = this.isManager();

    // 1. Ambil 5 Transaksi Penjualan Terbaru
    const rawKeluar = DB.getBarangKeluar();
    const allKeluar = Array.isArray(rawKeluar) ? [...rawKeluar] : [];
    allKeluar.sort((a, b) => (b.id || 0) - (a.id || 0));
    const recentOrders = allKeluar.slice(0, 5);

    // 2. Ambil Omset 7 Hari Terakhir untuk Tabel Omset Harian & Chart
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const sum = DB.getProfitSummary(dateStr, null);
      last7Days.push({
        date: dateStr,
        dayName: d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
        shortDate: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
        omset: sum.totalOmset || 0,
        terjual: sum.totalTerjual || 0
      });
    }

    container.innerHTML = `
      <div class="dashboard-entrance">
        <div class="page-title-box anim-fade-down" style="--delay: 1; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
          <div>
            <h1 class="page-title">Dashboard ${isInvestor ? 'Investor' : 'Manager Toko'}</h1>
            <div style="font-size: 13px; color: #64748b; margin-top: 4px;">
              ${isInvestor ? 'Pantau perputaran modal, penjualan unit, dan bagi hasil investasi Anda secara transparan.' : 'Kelola stok unit, input penjualan, dan atur bagi hasil keuntungan ke Investor.'}
            </div>
          </div>
          <span class="badge" style="background:${isInvestor ? '#e0f2fe' : '#dcfce7'}; color:${isInvestor ? '#0369a1' : '#15803d'}; font-size: 13px; font-weight: 700; padding: 6px 14px;">
            <i class="fa-solid ${isInvestor ? 'fa-chart-pie' : 'fa-user-tie'}"></i> Role: ${isInvestor ? 'Investor' : 'Manager Toko'}
          </span>
        </div>

        <!-- BANNER PEMBERITAHUAN JIKA MENDEKATI TANGGAL 10 CLOSING -->
        ${notice.isNearClosing ? `
          <div class="closing-banner-card level-${notice.level} anim-pop-up" style="--delay: 1.5;">
            <div style="display: flex; align-items: center; gap: 14px; flex: 1;">
              <div style="font-size: 26px; color: ${notice.level === 'danger' ? '#dc2626' : (notice.level === 'warning' ? '#d97706' : '#2563eb')}; display: flex; align-items: center; justify-content: center;">
                <i class="fa-solid ${notice.isClosingDay ? 'fa-triangle-exclamation' : 'fa-bell'}"></i>
              </div>
              <div style="flex: 1;">
                <div style="font-weight: 800; font-size: 14px; color: #0f172a; display: flex; align-items: center; gap: 8px;">
                  <span>${notice.title}</span>
                  <span style="font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 12px; background: ${notice.level === 'danger' ? '#fee2e2' : '#fef3c7'}; color: ${notice.level === 'danger' ? '#991b1b' : '#92400e'};">
                    ${notice.isClosingDay ? 'HARI CLOSING' : 'H-' + notice.diffDays}
                  </span>
                </div>
                <div style="font-size: 12.5px; color: #475569; margin-top: 3px; line-height: 1.4;">
                  ${notice.message}
                </div>
              </div>
            </div>
            <div>
              <button class="btn-cyan" style="font-size: 12px; padding: 7px 14px; white-space: nowrap; background: ${notice.level === 'danger' ? '#dc2626' : '#0284c7'}; color: #fff;" onclick="App.navigateTo('laporan-bulanan')">
                <i class="fa-solid fa-file-invoice-dollar"></i> Cek Laporan Bulanan
              </button>
            </div>
          </div>
        ` : ''}

        <!-- STATS UTAMA: STOK, TERJUAL BULANAN & BAGI HASIL -->
        <div class="stats-grid">
          <!-- 1. STOK UNIT TERSEDIA -->
          <div class="stat-card luxury-card anim-pop-up" style="--delay: 2">
            <div class="stat-header">Total Stok Unit Tersedia</div>
            <div class="stat-body">
              <div class="stat-icon-box" style="background: #e0f2fe; color: #0284c7;">
                <i class="fa-solid fa-boxes-stacked"></i>
              </div>
              <div class="stat-info">
                <div class="stat-label">Ready Stock</div>
                <div class="stat-value">${financials.totalStok} Unit</div>
              </div>
            </div>
          </div>

          <!-- 2. TOTAL PRODUK TERJUAL BULAN INI -->
          <div class="stat-card luxury-card anim-pop-up" style="--delay: 3">
            <div class="stat-header">Total Terjual (Bulan Ini)</div>
            <div class="stat-body">
              <div class="stat-icon-box" style="background: #ecfdf5; color: #059669;">
                <i class="fa-solid fa-cart-shopping"></i>
              </div>
              <div class="stat-info">
                <div class="stat-label">${activeClosing.shortPeriodLabel}</div>
                <div class="stat-value" style="color: #059669;">${monthSummary.totalTerjual} Unit</div>
              </div>
            </div>
          </div>

          <!-- 3. TOTAL MODAL DI STOK -->
          <div class="stat-card luxury-card anim-pop-up" style="--delay: 4">
            <div class="stat-header">Total Modal di Stok (Assets)</div>
            <div class="stat-body">
              <div class="stat-icon-box" style="background: #fef3c7; color: #d97706;">
                <i class="fa-solid fa-money-bill-trend-up"></i>
              </div>
              <div class="stat-info">
                <div class="stat-label">Modal Tertanam</div>
                <div class="stat-value">${this.formatRupiah(financials.totalAssets)}</div>
              </div>
            </div>
          </div>

          <!-- 4. BAGI HASIL INVESTOR -->
          <div class="stat-card luxury-card anim-pop-up" style="--delay: 5">
            <div class="stat-header">Bagi Hasil Investor</div>
            <div class="stat-body">
              <div class="stat-icon-box" style="background: #ede9fe; color: #7c3aed;">
                <i class="fa-solid fa-hand-holding-dollar"></i>
              </div>
              <div class="stat-info">
                <div class="stat-label">${activeClosing.shortPeriodLabel}</div>
                <div class="stat-value" style="color: #7c3aed;">${this.formatRupiah(monthSummary.totalInvestor)}</div>
              </div>
            </div>
          </div>

          <!-- 5. BAGI HASIL MANAGER -->
          <div class="stat-card luxury-card anim-pop-up" style="--delay: 6">
            <div class="stat-header">Bagi Hasil Manager</div>
            <div class="stat-body">
              <div class="stat-icon-box" style="background: #dcfce7; color: #16a34a;">
                <i class="fa-solid fa-coins"></i>
              </div>
              <div class="stat-info">
                <div class="stat-label">${activeClosing.shortPeriodLabel}</div>
                <div class="stat-value" style="color: #16a34a;">${this.formatRupiah(monthSummary.totalManager)}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- REKAP PERBANDINGAN: HARI INI VS BULAN INI -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; margin-top: 10px; margin-bottom: 20px;">
          <!-- Card Hari Ini -->
          <div class="card-box anim-fade-up" style="--delay: 6; border-top: 4px solid #10b981; margin-bottom: 0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
              <h3 style="font-size: 15px; font-weight: 700; color: #1e293b; margin: 0;">
                <i class="fa-solid fa-calendar-day" style="color: #10b981; margin-right: 6px;"></i> Performa Hari Ini (${this.formatTanggalIndo(todayStr)})
              </h3>
              <span style="font-size: 11px; background: #ecfdf5; color: #059669; padding: 3px 8px; border-radius: 12px; font-weight: 700;">
                ${todaySummary.totalTerjual} Unit Terjual
              </span>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 8px; color: #64748b;">
              <span>Total Penjualan (Omset)</span>
              <strong style="color: #0f172a;">${this.formatRupiah(todaySummary.totalOmset)}</strong>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 14px; padding-top: 8px; border-top: 1px dashed #e2e8f0; color: #0f172a; font-weight: 700; margin-bottom: 10px;">
              <span>Total Keuntungan Kotor</span>
              <span style="color: #059669;">${this.formatRupiah(todaySummary.totalKeuntungan)}</span>
            </div>
            
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 12px;">
              <div style="font-size: 11px; font-weight: 700; color: #475569; margin-bottom: 6px; text-transform: uppercase;">Pembagian Keuntungan Hari Ini:</div>
              <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 4px;">
                <span style="color: #0369a1;">• Bagian Manager</span>
                <strong style="color: #0369a1;">${this.formatRupiah(todaySummary.totalManager)}</strong>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 13px;">
                <span style="color: #7c3aed;">• Bagian Investor</span>
                <strong style="color: #7c3aed;">${this.formatRupiah(todaySummary.totalInvestor)}</strong>
              </div>
            </div>

            <div style="margin-top: 14px; text-align: right;">
              <button class="btn-cyan" style="font-size: 12px; padding: 6px 12px;" onclick="App.navigateTo('laporan-harian')">
                <i class="fa-solid fa-list-check"></i> Buka Laporan Harian Lengkap
              </button>
            </div>
          </div>

          <!-- Card Periode Bulan Ini -->
          <div class="card-box anim-fade-up" style="--delay: 7; border-top: 4px solid #3b82f6; margin-bottom: 0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <h3 style="font-size: 15px; font-weight: 700; color: #1e293b; margin: 0;">
                <i class="fa-solid fa-calendar-check" style="color: #3b82f6; margin-right: 6px;"></i> Akumulasi Bulan Ini
              </h3>
              <span style="font-size: 11px; background: #eff6ff; color: #2563eb; padding: 3px 8px; border-radius: 12px; font-weight: 700;">
                ${monthSummary.totalTerjual} Unit Terjual
              </span>
            </div>
            <div style="font-size: 11.5px; color: #0284c7; background: #e0f2fe; padding: 4px 8px; border-radius: 4px; margin-bottom: 12px; font-weight: 600;">
              <i class="fa-solid fa-clock-rotate-left"></i> Periode: ${activeClosing.periodLabel}
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 8px; color: #64748b;">
              <span>Total Penjualan (Omset)</span>
              <strong style="color: #0f172a;">${this.formatRupiah(monthSummary.totalOmset)}</strong>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 14px; padding-top: 8px; border-top: 1px dashed #e2e8f0; color: #0f172a; font-weight: 700; margin-bottom: 10px;">
              <span>Total Keuntungan Kotor</span>
              <span style="color: #2563eb;">${this.formatRupiah(monthSummary.totalKeuntungan)}</span>
            </div>

            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 12px;">
              <div style="font-size: 11px; font-weight: 700; color: #475569; margin-bottom: 6px; text-transform: uppercase;">Pembagian Keuntungan Bulan Ini:</div>
              <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 4px;">
                <span style="color: #0369a1;">• Total Bagian Manager</span>
                <strong style="color: #0369a1;">${this.formatRupiah(monthSummary.totalManager)}</strong>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 13px;">
                <span style="color: #7c3aed;">• Total Bagian Investor</span>
                <strong style="color: #7c3aed;">${this.formatRupiah(monthSummary.totalInvestor)}</strong>
              </div>
            </div>

            <div style="margin-top: 14px; text-align: right;">
              <button class="btn-cyan" style="background:#0284c7; font-size: 12px; padding: 6px 12px;" onclick="App.navigateTo('laporan-bulanan')">
                <i class="fa-solid fa-file-invoice-dollar"></i> Buka Laporan Bulanan
              </button>
            </div>
          </div>
        </div>

        <!-- ====================================================================
             WIDGET ELEGAN: PESANAN TERBARU, OMSET HARIAN, & CHART OMSET
             ==================================================================== -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; margin-top: 10px; margin-bottom: 20px;">
          
          <!-- 1. PESANAN TERBARU -->
          <div class="card-box anim-fade-up" style="padding: 0; overflow: hidden; border-radius: 10px; border: 1px solid #1e293b; background: #18181b; box-shadow: 0 4px 20px rgba(0,0,0,0.15);">
            <div style="background: #5b21b6; color: #ffffff; padding: 14px 20px; font-weight: 800; font-size: 15px; display: flex; justify-content: space-between; align-items: center;">
              <span><i class="fa-solid fa-receipt" style="margin-right: 8px;"></i> Pesanan Terbaru</span>
              <span style="font-size: 11px; background: rgba(255,255,255,0.2); padding: 3px 8px; border-radius: 12px;">5 Transaksi Terakhir</span>
            </div>
            <div style="padding: 12px 16px; overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse; font-size: 12.5px; color: #e4e4e7;">
                <thead>
                  <tr style="border-bottom: 1px solid #27272a; color: #a1a1aa; font-size: 11px; text-transform: uppercase;">
                    <th style="padding: 8px 6px; text-align: left;">No / ID</th>
                    <th style="padding: 8px 6px; text-align: left;">Unit HP</th>
                    <th style="padding: 8px 6px; text-align: left;">Pelanggan</th>
                    <th style="padding: 8px 6px; text-align: right;">Harga Jual</th>
                  </tr>
                </thead>
                <tbody>
                  ${recentOrders.length > 0 ? recentOrders.map(item => `
                    <tr style="border-bottom: 1px solid #27272a; transition: background 0.15s;">
                      <td style="padding: 10px 6px; color: #818cf8; font-family: monospace; font-weight: 700;">INV/${String(item.id).padStart(5, '0')}</td>
                      <td style="padding: 10px 6px; font-weight: 600; color: #fafafa;">${item.merk} ${item.tipe}</td>
                      <td style="padding: 10px 6px; color: #a1a1aa; text-transform: uppercase;">${item.pembeli || item.kasir || 'Umum'}</td>
                      <td style="padding: 10px 6px; text-align: right; color: #34d399; font-weight: 700;">${this.formatRupiah(item.hargaJual)}</td>
                    </tr>
                  `).join('') : `
                    <tr>
                      <td colspan="4" style="text-align: center; padding: 25px; color: #71717a;">Belum ada riwayat pesanan penjualan.</td>
                    </tr>
                  `}
                </tbody>
              </table>
            </div>
            <div style="padding: 10px 16px; background: #27272a; text-align: right;">
              <a href="#" onclick="App.navigateTo('barang-keluar'); return false;" style="color: #a78bfa; font-size: 11.5px; font-weight: 700; text-decoration: none;">
                Lihat Semua Pesanan <i class="fa-solid fa-arrow-right"></i>
              </a>
            </div>
          </div>

          <!-- 2. OMSET HARIAN (RIWAYAT HARIAN) -->
          <div class="card-box anim-fade-up" style="padding: 0; overflow: hidden; border-radius: 10px; border: 1px solid #1e293b; background: #18181b; box-shadow: 0 4px 20px rgba(0,0,0,0.15);">
            <div style="background: #4c1d95; color: #ffffff; padding: 14px 20px; font-weight: 800; font-size: 15px; display: flex; justify-content: space-between; align-items: center;">
              <span><i class="fa-solid fa-calendar-days" style="margin-right: 8px;"></i> Omset Harian</span>
              <span style="font-size: 11px; background: rgba(255,255,255,0.2); padding: 3px 8px; border-radius: 12px;">7 Hari Terakhir</span>
            </div>
            <div style="padding: 12px 16px; overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse; font-size: 12.5px; color: #e4e4e7;">
                <thead>
                  <tr style="border-bottom: 1px solid #27272a; color: #a1a1aa; font-size: 11px; text-transform: uppercase;">
                    <th style="padding: 8px 6px; text-align: left;">Tanggal</th>
                    <th style="padding: 8px 6px; text-align: center;">Terjual</th>
                    <th style="padding: 8px 6px; text-align: right;">Pemasukan</th>
                  </tr>
                </thead>
                <tbody>
                  ${[...last7Days].reverse().map(d => `
                    <tr style="border-bottom: 1px solid #27272a;">
                      <td style="padding: 10px 6px; color: #fafafa; font-weight: 600;">${d.dayName}</td>
                      <td style="padding: 10px 6px; text-align: center;">
                        <span style="background: ${d.terjual > 0 ? '#065f46' : '#27272a'}; color: ${d.terjual > 0 ? '#6ee7b7' : '#71717a'}; font-size: 11px; padding: 2px 7px; border-radius: 10px; font-weight: 700;">
                          ${d.terjual} Unit
                        </span>
                      </td>
                      <td style="padding: 10px 6px; text-align: right; color: ${d.omset > 0 ? '#34d399' : '#71717a'}; font-weight: 700;">
                        ${this.formatRupiah(d.omset)}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
            <div style="padding: 10px 16px; background: #27272a; text-align: right;">
              <a href="#" onclick="App.navigateTo('laporan-harian'); return false;" style="color: #c084fc; font-size: 11.5px; font-weight: 700; text-decoration: none;">
                Buka Laporan Harian Detail <i class="fa-solid fa-arrow-right"></i>
              </a>
            </div>
          </div>

        </div>

        <!-- 3. CHART OMSET LINE GRAPH (DENGAN OPSI: 7 HARI, SEBULAN, SETAHUN) -->
        <div class="card-box anim-fade-up" style="padding: 0; overflow: hidden; border-radius: 10px; border: 1px solid #1e293b; background: #18181b; box-shadow: 0 4px 20px rgba(0,0,0,0.15); margin-bottom: 24px;">
          <div style="background: #1e1b4b; color: #ffffff; padding: 12px 18px; font-weight: 800; font-size: 14.5px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #312e81; flex-wrap: wrap; gap: 10px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <i class="fa-solid fa-chart-line" style="color: #38bdf8;"></i>
              <span id="chartOmsetTitle">Chart Omset Penjualan (7 Hari Terakhir)</span>
            </div>

            <!-- OPSI FILTER RENTANG WAKTU -->
            <div style="display: inline-flex; background: #0f172a; padding: 3px; border-radius: 8px; border: 1px solid #334155; gap: 3px;">
              <button 
                type="button" 
                id="btnRange7Hari" 
                onclick="App.setChartRange('7hari')" 
                style="padding: 5px 12px; font-size: 11.5px; font-weight: ${this.currentChartRange === '7hari' || !this.currentChartRange ? '700' : '600'}; border: none; border-radius: 6px; cursor: pointer; transition: all 0.2s; background: ${this.currentChartRange === '7hari' || !this.currentChartRange ? '#0284c7' : 'transparent'}; color: ${this.currentChartRange === '7hari' || !this.currentChartRange ? '#ffffff' : '#94a3b8'};"
              >
                7 Hari
              </button>
              <button 
                type="button" 
                id="btnRangeSebulan" 
                onclick="App.setChartRange('sebulan')" 
                style="padding: 5px 12px; font-size: 11.5px; font-weight: ${this.currentChartRange === 'sebulan' ? '700' : '600'}; border: none; border-radius: 6px; cursor: pointer; transition: all 0.2s; background: ${this.currentChartRange === 'sebulan' ? '#0284c7' : 'transparent'}; color: ${this.currentChartRange === 'sebulan' ? '#ffffff' : '#94a3b8'};"
              >
                Sebulan
              </button>
              <button 
                type="button" 
                id="btnRangeSetahun" 
                onclick="App.setChartRange('setahun')" 
                style="padding: 5px 12px; font-size: 11.5px; font-weight: ${this.currentChartRange === 'setahun' ? '700' : '600'}; border: none; border-radius: 6px; cursor: pointer; transition: all 0.2s; background: ${this.currentChartRange === 'setahun' ? '#0284c7' : 'transparent'}; color: ${this.currentChartRange === 'setahun' ? '#ffffff' : '#94a3b8'};"
              >
                Setahun
              </button>
            </div>
          </div>
          <div style="padding: 18px; min-height: 250px; position: relative;">
            <canvas id="dashboardOmsetChart" style="max-height: 280px; width: 100%;"></canvas>
          </div>
        </div>

        <!-- Shortcut Tindakan -->
        <div class="card-box anim-fade-up" style="--delay: 8; margin-top: 20px;">
          <div class="card-title-row">
            <h2 class="card-heading" style="font-size: 14px; color: #475569;">
              ${isManager ? 'Aksi Cepat Manager Toko' : 'Akses Cepat Investor'}
            </h2>
          </div>
          <div style="display: flex; gap: 12px; flex-wrap: wrap;">
            ${isManager ? `
              <button class="btn-cyan" onclick="App.navigateTo('tambah-barang-keluar')">
                <i class="fa-solid fa-cart-shopping"></i> + Input Penjualan HP & Bagi Untung
              </button>
              <button class="btn-primary" onclick="App.navigateTo('tambah-barang')">
                <i class="fa-solid fa-plus"></i> + Input Stok Masuk
              </button>
            ` : ''}
            <button class="btn-cyan" style="background-color: #0284c7;" onclick="App.navigateTo('data-barang')">
              <i class="fa-solid fa-mobile-screen"></i> Cek Stok HP (${financials.totalStok} Unit Ready)
            </button>
            <button class="btn-warning" style="background:#16a34a; color:#fff;" onclick="App.navigateTo('laporan-harian')">
              <i class="fa-solid fa-clipboard-check"></i> Laporan Harian
            </button>
            <button class="btn-warning" style="background:#3b82f6; color:#fff;" onclick="App.navigateTo('laporan-bulanan')">
              <i class="fa-solid fa-calendar-check"></i> Laporan Bulanan
            </button>
          </div>
        </div>
      </div>
    `;

    // Render Chart Omset jika Chart.js tersedia
    setTimeout(() => {
      this.initDashboardOmsetChart();
    }, 50);
  },

  currentChartRange: '7hari',

  getChartDataByRange(range) {
    const raw = DB.getBarangKeluar();
    const activeSales = Array.isArray(raw) ? raw.filter(item => item && item.status !== 'Dibatalkan') : [];
    const now = new Date();

    if (range === 'sebulan') {
      // 30 Hari Terakhir
      const labels = [];
      const dataValues = [];
      const countValues = [];
      const fullTitles = [];

      for (let i = 29; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const dateStr = `${y}-${m}-${day}`;

        const daySales = activeSales.filter(item => item.tanggal === dateStr);
        const omset = daySales.reduce((sum, item) => sum + (Number(item.hargaJual) || 0), 0);

        labels.push(d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }));
        dataValues.push(omset);
        countValues.push(daySales.length);
        fullTitles.push(d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
      }

      return {
        range: 'sebulan',
        title: 'Chart Omset Penjualan (Sebulan Terakhir / 30 Hari)',
        labels,
        dataValues,
        countValues,
        fullTitles
      };
    } else if (range === 'setahun') {
      // 12 Bulan Terakhir
      const labels = [];
      const dataValues = [];
      const countValues = [];
      const fullTitles = [];

      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const monthPrefix = `${y}-${m}`;

        const monthSales = activeSales.filter(item => item.tanggal && item.tanggal.startsWith(monthPrefix));
        const omset = monthSales.reduce((sum, item) => sum + (Number(item.hargaJual) || 0), 0);

        labels.push(d.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' }));
        dataValues.push(omset);
        countValues.push(monthSales.length);
        fullTitles.push(d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }));
      }

      return {
        range: 'setahun',
        title: 'Chart Omset Penjualan (Setahun Terakhir / 12 Bulan)',
        labels,
        dataValues,
        countValues,
        fullTitles
      };
    } else {
      // Default: 7 Hari Terakhir
      const labels = [];
      const dataValues = [];
      const countValues = [];
      const fullTitles = [];

      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const dateStr = `${y}-${m}-${day}`;

        const daySales = activeSales.filter(item => item.tanggal === dateStr);
        const omset = daySales.reduce((sum, item) => sum + (Number(item.hargaJual) || 0), 0);

        labels.push(d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }));
        dataValues.push(omset);
        countValues.push(daySales.length);
        fullTitles.push(d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
      }

      return {
        range: '7hari',
        title: 'Chart Omset Penjualan (7 Hari Terakhir)',
        labels,
        dataValues,
        countValues,
        fullTitles
      };
    }
  },

  setChartRange(range) {
    this.currentChartRange = range;

    const btn7 = document.getElementById('btnRange7Hari');
    const btnBulan = document.getElementById('btnRangeSebulan');
    const btnTahun = document.getElementById('btnRangeSetahun');
    const titleEl = document.getElementById('chartOmsetTitle');

    const updateBtn = (btn, active) => {
      if (!btn) return;
      if (active) {
        btn.style.background = '#0284c7';
        btn.style.color = '#ffffff';
        btn.style.fontWeight = '700';
      } else {
        btn.style.background = 'transparent';
        btn.style.color = '#94a3b8';
        btn.style.fontWeight = '600';
      }
    };

    updateBtn(btn7, range === '7hari');
    updateBtn(btnBulan, range === 'sebulan');
    updateBtn(btnTahun, range === 'setahun');

    const chartData = this.getChartDataByRange(range);
    if (titleEl) {
      titleEl.textContent = chartData.title;
    }

    this.renderChartInstance(chartData);
  },

  renderChartInstance(chartData) {
    const canvas = document.getElementById('dashboardOmsetChart');
    if (!canvas || typeof Chart === 'undefined') return;

    // Bersihkan instance chart lama bila ada
    if (window._omsetChartInstance) {
      window._omsetChartInstance.destroy();
      window._omsetChartInstance = null;
    }

    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 250);
    gradient.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
    gradient.addColorStop(1, 'rgba(56, 189, 248, 0.0)');

    window._omsetChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: chartData.labels,
        datasets: [{
          label: 'Omset Penjualan (Rp)',
          data: chartData.dataValues,
          borderColor: '#38bdf8',
          borderWidth: chartData.range === 'sebulan' ? 2 : 3,
          backgroundColor: gradient,
          fill: true,
          tension: 0.35,
          pointBackgroundColor: '#38bdf8',
          pointBorderColor: '#0f172a',
          pointBorderWidth: 2,
          pointRadius: chartData.range === 'sebulan' ? 3 : 5,
          pointHoverRadius: chartData.range === 'sebulan' ? 6 : 7
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: '#09090b',
            titleColor: '#f4f4f5',
            bodyColor: '#34d399',
            borderColor: '#27272a',
            borderWidth: 1,
            padding: 10,
            displayColors: false,
            callbacks: {
              title: (items) => {
                if (!items || !items.length) return '';
                const idx = items[0].dataIndex;
                return chartData.fullTitles ? chartData.fullTitles[idx] : items[0].label;
              },
              label: (context) => {
                const idx = context.dataIndex;
                const terjual = chartData.countValues ? chartData.countValues[idx] : 0;
                return [
                  `Omset: ${App.formatRupiah(context.parsed.y)}`,
                  terjual > 0 ? `Terjual: ${terjual} unit HP` : 'Belum ada transaksi'
                ];
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              color: 'rgba(255, 255, 255, 0.05)'
            },
            ticks: {
              color: '#a1a1aa',
              font: { size: chartData.range === 'sebulan' ? 10 : 11 },
              maxRotation: chartData.range === 'sebulan' ? 45 : 0,
              autoSkip: chartData.range === 'sebulan',
              maxTicksLimit: chartData.range === 'sebulan' ? 15 : undefined
            }
          },
          y: {
            grid: {
              color: 'rgba(255, 255, 255, 0.05)'
            },
            ticks: {
              color: '#a1a1aa',
              font: { size: 11 },
              callback: function(val) {
                if (val >= 1000000) return (val / 1000000).toFixed(1) + ' Jt';
                if (val >= 1000) return (val / 1000).toFixed(0) + ' Rb';
                return val;
              }
            }
          }
        }
      }
    });
  },

  initDashboardOmsetChart() {
    this.setChartRange(this.currentChartRange || '7hari');
  },

  // --------------------------------------------------------------------------
  // KELOLA USER (Screenshot 2)
  // --------------------------------------------------------------------------
  renderKelolaUser(container) {
    const users = DB.getUsers();
    
    // Filtering
    const filtered = users.filter(u => {
      const q = this.userSearchTerm.toLowerCase();
      return (
        u.nama.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.noHp.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });

    const totalEntries = filtered.length;
    const startIndex = (this.userPageNumber - 1) * this.userPageSize;
    const paginated = filtered.slice(startIndex, startIndex + this.userPageSize);
    const endIndex = Math.min(startIndex + this.userPageSize, totalEntries);
    const totalPages = Math.ceil(totalEntries / this.userPageSize) || 1;

    container.innerHTML = `
      <div class="page-title-box">
        <h1 class="page-title">Kelola User</h1>
        <div class="breadcrumb">
          <a href="#" onclick="App.navigateTo('dashboard')">Dashboard</a> / Kelola User
        </div>
      </div>

      <div class="card-box">
        <div class="card-title-row">
          <h2 class="card-heading">Data User</h2>
          <button class="btn-cyan" onclick="App.navigateTo('tambah-user')">
            <i class="fa-solid fa-plus"></i> Tambah Data
          </button>
        </div>

        <div class="table-controls">
          <div class="entries-select">
            <span>Show</span>
            <select id="userEntriesSelect" onchange="App.handleUserPageSize(this.value)">
              <option value="10" ${this.userPageSize === 10 ? 'selected' : ''}>10</option>
              <option value="25" ${this.userPageSize === 25 ? 'selected' : ''}>25</option>
              <option value="50" ${this.userPageSize === 50 ? 'selected' : ''}>50</option>
            </select>
            <span>entries</span>
          </div>
          <div class="search-box">
            <span>Search:</span>
            <input type="text" id="userSearchInput" value="${this.userSearchTerm}" onkeyup="App.handleUserSearch(this.value)" placeholder="">
          </div>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th class="col-num">#</th>
                <th>Nama</th>
                <th>Username</th>
                <th>No. HP</th>
                <th>Role</th>
                <th class="col-action" style="text-align: center;">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${paginated.length > 0 ? paginated.map((user, idx) => `
                <tr>
                  <td class="col-num">${startIndex + idx + 1}</td>
                  <td><strong>${this.escapeHtml(user.nama)}</strong></td>
                  <td><code>${this.escapeHtml(user.username)}</code></td>
                  <td>${this.escapeHtml(user.noHp || '-')}</td>
                  <td>
                    ${user.role === 'Owner' || user.role === 'Administrator' ? '<span style="background:#fef2f2; color:#ef4444; border:1px solid #fecaca; padding:2px 8px; border-radius:12px; font-size:11px; font-weight:700;">👑 Owner</span>' : 
                      (user.role === 'Admin' || user.role === 'Manager' ? '<span style="background:#fffbeb; color:#d97706; border:1px solid #fde68a; padding:2px 8px; border-radius:12px; font-size:11px; font-weight:700;">👔 Admin / Manager</span>' : 
                      '<span style="background:#f0fdf4; color:#16a34a; border:1px solid #bbf7d0; padding:2px 8px; border-radius:12px; font-size:11px; font-weight:700;">🧑‍💼 ' + this.escapeHtml(user.role || 'User') + '</span>')}
                  </td>
                  <td class="col-action" style="text-align: center;">
                    <div class="action-buttons">
                      <button class="btn-cyan" onclick="App.editUser(${user.id})">
                        <i class="fa-regular fa-pen-to-square"></i> Edit
                      </button>
                      <button class="btn-danger" onclick="App.deleteUser(${user.id})">
                        <i class="fa-solid fa-trash-can"></i> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('') : `
                <tr>
                  <td colspan="6" style="text-align: center; padding: 20px; color: #94a3b8;">
                    Tidak ada data user yang ditemukan.
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>

        <div class="table-footer">
          <div>
            Showing ${totalEntries === 0 ? 0 : startIndex + 1} to ${endIndex} of ${totalEntries} entries
          </div>
          <ul class="pagination">
            <li class="page-item ${this.userPageNumber <= 1 ? 'disabled' : ''}">
              <button class="page-btn" ${this.userPageNumber <= 1 ? 'disabled' : ''} onclick="App.changeUserPage(${this.userPageNumber - 1})">Previous</button>
            </li>
            ${Array.from({ length: totalPages }, (_, i) => i + 1).map(page => `
              <li class="page-item ${page === this.userPageNumber ? 'active' : ''}">
                <button class="page-btn" onclick="App.changeUserPage(${page})">${page}</button>
              </li>
            `).join('')}
            <li class="page-item ${this.userPageNumber >= totalPages ? 'disabled' : ''}">
              <button class="page-btn" ${this.userPageNumber >= totalPages ? 'disabled' : ''} onclick="App.changeUserPage(${this.userPageNumber + 1})">Next</button>
            </li>
          </ul>
        </div>
      </div>
    `;
  },

  handleUserSearch(query) {
    this.userSearchTerm = query;
    this.userPageNumber = 1;
    this.renderKelolaUser(document.getElementById('appContent'));
    const input = document.getElementById('userSearchInput');
    if (input) {
      input.focus();
      input.setSelectionRange(query.length, query.length);
    }
  },

  handleUserPageSize(val) {
    this.userPageSize = Number(val);
    this.userPageNumber = 1;
    this.render();
  },

  changeUserPage(newPage) {
    this.userPageNumber = newPage;
    this.render();
  },

  editUser(id) {
    this.navigateTo('edit-user', { userId: id });
  },

  deleteUser(id, name) {
    const current = this.getCurrentUser();
    if (current && current.id === id) {
      this.showToast("Anda tidak dapat menghapus akun Anda sendiri yang sedang aktif!", "danger");
      return;
    }
    const users = DB.getUsers();
    const target = users.find(u => u.id === id);
    const displayName = name || (target ? target.nama : 'user ini');
    this.showConfirmModal("Konfirmasi Hapus", `Apakah Anda yakin ingin menghapus user "${this.escapeHtml(displayName)}"?`, () => {
      const updated = users.filter(u => u.id !== id);
      DB.saveUsers(updated);
      this.showToast(`User "${displayName}" berhasil dihapus.`, "success");
      this.render();
    });
  },

  // --------------------------------------------------------------------------
  // FORM TAMBAH / EDIT USER (Screenshot 3)
  // --------------------------------------------------------------------------
  renderFormUser(container, isEdit) {
    let user = {
      nama: '',
      noHp: '',
      email: '',
      username: '',
      role: 'Pegawai'
    };

    if (isEdit && this.editingUserId) {
      const found = DB.getUsers().find(u => u.id === this.editingUserId);
      if (found) user = found;
    }

    const currentRole = user.role || 'Pegawai';
    const isOwnerRole = currentRole === 'Owner' || currentRole === 'Administrator';
    const isAdminRole = currentRole === 'Admin' || currentRole === 'Manager';
    const isPegawaiRole = currentRole === 'Pegawai' || (!isOwnerRole && !isAdminRole);

    container.innerHTML = `
      <div class="page-title-box">
        <h1 class="page-title">${isEdit ? 'Edit User' : 'Tambah User'}</h1>
        <div class="breadcrumb">
          <a href="#" onclick="App.navigateTo('kelola-user')">Kelola User</a> / ${isEdit ? 'Edit User' : 'Tambah User'}
        </div>
      </div>

      <div class="card-box">
        <h2 class="card-heading" style="margin-bottom: 24px;">
          ${isEdit ? 'Form Edit User' : 'Form Tambah User'}
        </h2>

        <form id="userForm" onsubmit="App.saveUserForm(event, ${isEdit})" class="form-container">
          <div class="form-group">
            <label for="inputNama">Nama</label>
            <input type="text" id="inputNama" class="form-control" value="${user.nama || ''}" required>
          </div>

          <div class="form-group">
            <label for="inputNoHp">No Handphone</label>
            <input type="text" id="inputNoHp" class="form-control" value="${user.noHp || ''}" required>
          </div>

          <div class="form-group">
            <label for="inputEmail">Email</label>
            <input type="email" id="inputEmail" class="form-control" value="${user.email || ''}">
          </div>

          <div class="form-group">
            <label for="inputUsername">Username</label>
            <input type="text" id="inputUsername" class="form-control" value="${user.username || ''}" required>
          </div>

          <div class="form-group">
            <label for="inputPassword">Password</label>
            <input type="password" id="inputPassword" class="form-control" placeholder="${isEdit ? 'Kosongkan jika tidak ingin mengubah password' : ''}" ${isEdit ? '' : 'required'}>
          </div>

          <div class="form-group">
            <label for="inputKonfirmasiPassword">Konfirmasi Password</label>
            <input type="password" id="inputKonfirmasiPassword" class="form-control" placeholder="${isEdit ? 'Kosongkan jika tidak ingin mengubah password' : ''}" ${isEdit ? '' : 'required'}>
          </div>

          <div class="form-group">
            <label>Role / Hak Akses</label>
            <div class="radio-group" style="gap: 18px;">
              <label class="radio-label">
                <input type="radio" name="role" value="Owner" ${isOwnerRole ? 'checked' : ''}>
                👑 <strong>Owner</strong> (Akses Penuh & Finansial)
              </label>
              <label class="radio-label">
                <input type="radio" name="role" value="Admin" ${isAdminRole ? 'checked' : ''}>
                👔 <strong>Admin</strong> (Kelola Stok & Pembukuan)
              </label>
              <label class="radio-label">
                <input type="radio" name="role" value="Pegawai" ${isPegawaiRole ? 'checked' : ''}>
                🧑‍💼 <strong>Pegawai</strong> (Kasir & Servis HP)
              </label>
            </div>
          </div>

          <div class="form-actions">
            <button type="button" class="btn-outline-back" onclick="App.navigateTo('kelola-user')">
              <i class="fa-solid fa-arrow-left"></i> Kembali
            </button>
            <button type="reset" class="btn-danger">
              <i class="fa-solid fa-rotate-right"></i> Reset
            </button>
            <button type="submit" class="btn-primary">
              <i class="fa-regular fa-floppy-disk"></i> Simpan
            </button>
          </div>
        </form>
      </div>
    `;
  },

  saveUserForm(e, isEdit) {
    e.preventDefault();
    const nama = document.getElementById('inputNama').value.trim();
    const noHp = document.getElementById('inputNoHp').value.trim();
    const email = document.getElementById('inputEmail').value.trim();
    const username = document.getElementById('inputUsername').value.trim();
    const password = document.getElementById('inputPassword').value;
    const konfirmasi = document.getElementById('inputKonfirmasiPassword').value;
    const roleEl = document.querySelector('input[name="role"]:checked');
    const role = roleEl ? roleEl.value : 'Pegawai';

    if (!isEdit && !password) {
      this.showToast("Silakan tentukan password untuk akun baru!", "danger");
      return;
    }

    if (password && password !== konfirmasi) {
      this.showToast("Konfirmasi password tidak cocok!", "danger");
      return;
    }

    const users = DB.getUsers();

    if (isEdit && this.editingUserId) {
      const idx = users.findIndex(u => u.id === this.editingUserId);
      if (idx !== -1) {
        users[idx] = {
          ...users[idx],
          nama,
          noHp,
          email,
          username,
          role
        };
        if (password) {
          users[idx].password = String(password);
        }
        DB.saveUsers(users);
        this.showToast("Data user berhasil diperbarui!", "success");
      }
    } else {
      const newId = users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1;
      users.push({
        id: newId,
        nama,
        noHp,
        email,
        username,
        password: String(password),
        role
      });
      DB.saveUsers(users);
      this.showToast("User baru berhasil ditambahkan!", "success");
    }

    this.navigateTo('kelola-user');
  },

  // --------------------------------------------------------------------------
  // DATA BARANG (Stok Produk Ready & Produk Terjual)
  // --------------------------------------------------------------------------
  barangActiveTab: 'ready', // 'ready' atau 'terjual'

  renderDataBarang(container) {
    this.renderBarangMasuk(container, false);
  },

  switchBarangTab(tab) {
    this.switchBmTab(tab);
  },

  jualUnitLangsung(barangId) {
    const barang = DB.getBarang().find(b => b.id === barangId);
    if (!barang) return;
    this.navigateTo('tambah-barang-keluar', { selectedBarangId: barangId });
  },

  handleBarangSearch(query) {
    this.barangSearchTerm = query;
    this.barangPageNumber = 1;
    this.renderDataBarang(document.getElementById('appContent'));
    const input = document.getElementById('barangSearchInput');
    if (input) {
      input.focus();
      input.setSelectionRange(query.length, query.length);
    }
  },

  handleBarangPageSize(val) {
    this.barangPageSize = Number(val);
    this.barangPageNumber = 1;
    this.render();
  },

  changeBarangPage(page) {
    this.barangPageNumber = page;
    this.render();
  },

  editBarang(id) {
    this.navigateTo('edit-barang', { barangId: id });
  },

  deleteBarang(id, name) {
    this.showConfirmModal("Konfirmasi Hapus", `Apakah Anda yakin ingin menghapus data barang "${name}"?`, () => {
      const barang = DB.getBarang();
      const updated = barang.filter(b => b.id !== id);
      DB.saveBarang(updated);
      this.showToast(`Barang "${name}" berhasil dihapus.`, "success");
      this.render();
    });
  },

  // --------------------------------------------------------------------------
  // FORM EDIT / TAMBAH BARANG (Screenshot 5)
  // --------------------------------------------------------------------------
  renderFormBarang(container, isEdit) {
    let item = {
      merk: '',
      tipe: '',
      imei: '',
      hargaBeli: '',
      keterangan: ''
    };

    if (isEdit && this.editingBarangId) {
      const found = DB.getBarang().find(b => b.id === this.editingBarangId);
      if (found) item = found;
    }

    container.innerHTML = `
      <div class="page-title-box">
        <h1 class="page-title">Data Barang</h1>
        <div class="breadcrumb">
          <a href="#" onclick="App.navigateTo('data-barang')">Data Barang</a> / ${isEdit ? 'Edit Barang' : 'Tambah Barang'}
        </div>
      </div>

      <div class="card-box">
        <h2 class="card-heading" style="margin-bottom: 24px;">
          ${isEdit ? 'Form Edit Barang' : 'Form Tambah Barang'}
        </h2>

        <form id="barangForm" onsubmit="App.saveBarangForm(event, ${isEdit})" class="form-container">
          <div class="form-group">
            <label for="inputMerk">Merk HP</label>
            <input type="text" id="inputMerk" class="form-control" value="${item.merk || ''}" placeholder="Contoh: Oppo, Samsung, iPhone" required>
          </div>

          <div class="form-group">
            <label for="inputTipe">Tipe HP</label>
            <input type="text" id="inputTipe" class="form-control" value="${item.tipe || ''}" placeholder="Contoh: A51 4/128, 12 ProMax 256" required>
          </div>

          <div class="form-group">
            <label for="inputImei">No. IMEI / Serial Number (Opsional)</label>
            <input type="text" id="inputImei" class="form-control" value="${item.imei || ''}" placeholder="15 digit nomor IMEI unit HP">
          </div>

          <div class="form-group">
            <label for="inputHargaBeli">Harga Beli (Modal Unit)</label>
            <input type="text" inputmode="numeric" id="inputHargaBeli" class="form-control" value="${item.hargaBeli ? this.formatRibuan(item.hargaBeli) : ''}" placeholder="Contoh: 1.500.000" oninput="App.handleInputRibuan(this)" required>
          </div>

          <div class="form-group">
            <label for="inputKeterangan">Keterangan</label>
            <textarea id="inputKeterangan" class="form-control" rows="4" placeholder="Contoh: Full 6096">${item.keterangan || ''}</textarea>
          </div>

          <div class="form-actions">
            <button type="button" class="btn-outline-back" onclick="App.navigateTo('data-barang')">
              <i class="fa-solid fa-arrow-left"></i> Kembali
            </button>
            <button type="reset" class="btn-danger">
              <i class="fa-solid fa-rotate-right"></i> Reset
            </button>
            <button type="submit" class="btn-primary">
              <i class="fa-regular fa-floppy-disk"></i> Simpan
            </button>
          </div>
        </form>
      </div>
    `;
  },

  saveBarangForm(e, isEdit) {
    e.preventDefault();
    const merk = document.getElementById('inputMerk').value.trim();
    const tipe = document.getElementById('inputTipe').value.trim();
    const imei = document.getElementById('inputImei')?.value.trim() || '';
    const hargaBeli = this.parseRibuan(document.getElementById('inputHargaBeli')?.value);
    const keterangan = document.getElementById('inputKeterangan').value.trim();

    const barang = DB.getBarang();

    if (isEdit && this.editingBarangId) {
      const idx = barang.findIndex(b => b.id === this.editingBarangId);
      if (idx !== -1) {
        barang[idx] = {
          ...barang[idx],
          merk,
          tipe,
          imei,
          hargaBeli,
          keterangan
        };
        DB.saveBarang(barang);
        this.showToast("Data barang berhasil diperbarui!", "success");
      }
    } else {
      const newId = barang.length > 0 ? Math.max(...barang.map(b => b.id)) + 1 : 1;
      barang.unshift({
        id: newId,
        merk,
        tipe,
        imei,
        hargaBeli,
        keterangan,
        stok: 1,
        status: 'Tersedia',
        tanggalMasuk: new Date().toISOString().split('T')[0]
      });
      DB.saveBarang(barang);
      this.showToast("Barang baru berhasil ditambahkan!", "success");
    }

    this.navigateTo('data-barang');
  },

  // --------------------------------------------------------------------------
  // BARANG MASUK & REKAP STOK (Stok Ready vs Produk Terjual + Cetak PDF)
  // --------------------------------------------------------------------------
  switchBmTab(tab) {
    this.bmActiveTab = tab;
    this.bmPageNumber = 1;
    this.render();
  },

  jualUnitLangsungFromBm(bmId) {
    const bmList = DB.getBarangMasuk();
    const item = bmList.find(b => b.id === bmId);
    if (!item) return;
    const barang = DB.getBarang();
    let bMatch = null;
    if (item.imei) {
      bMatch = barang.find(b => b.imei && b.imei === item.imei);
    }
    if (!bMatch) {
      bMatch = barang.find(b => 
        b.merk.toLowerCase() === item.merk.toLowerCase() && 
        b.tipe.toLowerCase() === item.tipe.toLowerCase() && 
        (b.status || 'Tersedia') === 'Tersedia'
      );
    }
    const selectedBarangId = bMatch ? bMatch.id : item.id;
    this.navigateTo('tambah-barang-keluar', { selectedBarangId });
  },

  renderBarangMasuk(container, isAll = false) {
    let list = DB.getBarangMasuk();
    const pageTitle = isAll ? 'Barang Masuk All' : 'Data Barang Masuk & Rekap Stok';

    // Pastikan unit yang sudah terjual otomatis tidak tampil di Data Barang Masuk
    try {
      const activeKeluar = DB.getBarangKeluar().filter(bk => (bk.status || 'Aktif') !== 'Dibatalkan');
      if (activeKeluar.length > 0) {
        const soldImeis = new Set(activeKeluar.filter(bk => bk.imei).map(bk => bk.imei));
        const filteredList = list.filter(item => {
          if (item.imei && soldImeis.has(item.imei)) return false;
          return true;
        });
        if (filteredList.length !== list.length) {
          list = filteredList;
          DB.saveBarangMasuk(list);
        }
      }
    } catch (e) {
      console.warn("Sinkronisasi proteksi barang masuk:", e);
    }

    const readyList = list;
    const soldList = DB.getBarangKeluar().filter(item => (item.status || 'Aktif') !== 'Dibatalkan');
    const totalModalReady = readyList.reduce((sum, item) => sum + (Number(item.hargaBeli) || 0), 0);
    const totalUnitReady = readyList.length;
    const totalUnitTerjual = soldList.length;

    const isReadyTab = this.bmActiveTab !== 'terjual';
    let dataList = isReadyTab ? readyList : soldList;

    // Filter by month if not 'isAll'
    if (!isAll && this.bmFilterMonth) {
      dataList = dataList.filter(item => item.tanggal && item.tanggal.startsWith(this.bmFilterMonth));
    }

    // Search filter
    if (this.bmSearchTerm) {
      const q = this.bmSearchTerm.toLowerCase();
      dataList = dataList.filter(item => (
        (item.merk && item.merk.toLowerCase().includes(q)) ||
        (item.tipe && item.tipe.toLowerCase().includes(q)) ||
        (item.imei && item.imei.toLowerCase().includes(q)) ||
        (item.keterangan && item.keterangan.toLowerCase().includes(q)) ||
        String(item.hargaBeli).includes(q) ||
        (item.hargaJual && String(item.hargaJual).includes(q)) ||
        (item.tanggal && item.tanggal.includes(q))
      ));
    }

    const totalEntries = dataList.length;
    const startIndex = (this.bmPageNumber - 1) * this.bmPageSize;
    const paginated = dataList.slice(startIndex, startIndex + this.bmPageSize);
    const endIndex = Math.min(startIndex + this.bmPageSize, totalEntries);
    const totalPages = Math.ceil(totalEntries / this.bmPageSize) || 1;
    const isManager = this.isManager();

    container.innerHTML = `
      <!-- KOP & TABEL KHUSUS CETAK A4 / PDF (Hanya Muncul Saat Cetak Dokumen) -->
      <div class="print-only">
        <div style="margin-bottom: 12px; border-bottom: 2.5px solid #0f172a; padding-bottom: 8px;">
          <div style="display: flex; justify-content: space-between; align-items: flex-end;">
            <div>
              <div style="font-size: 16pt; font-weight: 800; color: #0f172a; letter-spacing: 1px;">DIJEY CELL</div>
              <div style="font-size: 8.5pt; color: #475569; font-weight: 600;">Point of Sale & Toko Handphone • Rekapitulasi Stok Fisik</div>
            </div>
            <div style="text-align: right; font-size: 8.5pt; color: #334155;">
              <div style="font-weight: 800; font-size: 10pt; color: #0f172a;">REKAP DATA STOK READY</div>
              <div>Total Unit Ready: <strong>${readyList.length} Unit</strong></div>
              <div>Tanggal Cetak: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
            </div>
          </div>
        </div>

        <table class="data-table" style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="background: #f1f5f9;">
              <th style="width: 7%; text-align: center; border: 1px solid #cbd5e1; padding: 6px;">No.</th>
              <th style="width: 28%; text-align: left; border: 1px solid #cbd5e1; padding: 6px;">Merek HP</th>
              <th style="width: 35%; text-align: left; border: 1px solid #cbd5e1; padding: 6px;">Tipe HP</th>
              <th style="width: 30%; text-align: left; border: 1px solid #cbd5e1; padding: 6px;">No. IMEI</th>
            </tr>
          </thead>
          <tbody>
            ${readyList.length > 0 ? readyList.map((item, idx) => `
              <tr>
                <td style="text-align: center; border: 1px solid #cbd5e1; padding: 5px;">${idx + 1}</td>
                <td style="font-weight: 700; border: 1px solid #cbd5e1; padding: 5px;">${this.escapeHtml(item.merk || '-')}</td>
                <td style="border: 1px solid #cbd5e1; padding: 5px;">${this.escapeHtml(item.tipe || '-')}</td>
                <td style="border: 1px solid #cbd5e1; padding: 5px; font-family: monospace; font-weight: 700;">${this.escapeHtml(item.imei || '-')}</td>
              </tr>
            `).join('') : `
              <tr>
                <td colspan="4" style="text-align: center; padding: 20px; border: 1px solid #cbd5e1;">Tidak ada stok unit ready.</td>
              </tr>
            `}
          </tbody>
          ${readyList.length > 0 ? `
            <tfoot>
              <tr style="background: #f8fafc; font-weight: 800;">
                <td colspan="3" style="text-align: right; padding: 6px; border: 1px solid #cbd5e1;">TOTAL UNIT READY:</td>
                <td style="padding: 6px; border: 1px solid #cbd5e1; color: #0284c7;">${readyList.length} Unit</td>
              </tr>
            </tfoot>
          ` : ''}
        </table>
      </div>

      <div class="page-title-box no-print">
        <h1 class="page-title">${pageTitle}</h1>
        <div class="breadcrumb">
          <a href="#" onclick="App.navigateTo('dashboard')">Dashboard</a> / ${pageTitle}
        </div>
      </div>

      <div class="card-box no-print">
        <div class="card-title-row" style="flex-wrap: wrap; gap: 10px;">
          <h2 class="card-heading">Data Produk Handphone & Rekap Stok</h2>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button class="btn-cyan" style="background:#0284c7;" onclick="window.print()">
              <i class="fa-solid fa-print"></i> Cetak Rekap Stok A4 / PDF
            </button>
            <button class="btn-cyan" onclick="App.navigateTo('tambah-barang-masuk')">
              <i class="fa-solid fa-plus"></i> + Tambah Stok Baru
            </button>
            <button class="btn-cyan" style="background:#10b981;" onclick="App.navigateTo('tambah-barang-keluar')">
              <i class="fa-solid fa-cart-shopping"></i> + Jual Unit Ini
            </button>
          </div>
        </div>

        <!-- TAB PILIHAN: STOK READY VS PRODUK TERJUAL -->
        <div style="display: flex; gap: 8px; margin-bottom: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; flex-wrap: wrap;">
          <button type="button" class="btn" style="padding: 8px 18px; border-radius: 6px; font-weight: 700; cursor: pointer; border: none; font-size: 13px; background:${isReadyTab ? '#0284c7' : '#f1f5f9'}; color:${isReadyTab ? '#ffffff' : '#64748b'};" onclick="App.switchBmTab('ready')">
            <i class="fa-solid fa-boxes-stacked" style="margin-right: 6px;"></i> Stok Ready (${readyList.length} Unit)
          </button>
          <button type="button" class="btn" style="padding: 8px 18px; border-radius: 6px; font-weight: 700; cursor: pointer; border: none; font-size: 13px; background:${!isReadyTab ? '#10b981' : '#f1f5f9'}; color:${!isReadyTab ? '#ffffff' : '#64748b'};" onclick="App.switchBmTab('terjual')">
            <i class="fa-solid fa-circle-check" style="margin-right: 6px;"></i> Produk Terjual (${soldList.length} Unit)
          </button>
        </div>

        <div class="sub-meta-stats">
          <div class="meta-line">
            <span>Total Modal di Stok Ready</span>
            <span>:</span>
            <span class="meta-val">${this.formatRupiah(totalModalReady, true)}</span>
          </div>
          <div class="meta-line">
            <span>Unit Siap Jual</span>
            <span>:</span>
            <span class="meta-val">${totalUnitReady} Unit</span>
          </div>
          <div class="meta-line">
            <span>Total Unit Sukses Terjual</span>
            <span>:</span>
            <span class="meta-val" style="color:#10b981;">${totalUnitTerjual} Unit</span>
          </div>
        </div>

        ${!isAll ? `
          <div class="filter-month-box">
            <span class="filter-month-label">Pilih Bulan</span>
            <div class="filter-month-row">
              <select class="filter-month-select" id="bmMonthSelect">
                ${this.getMonthOptions(this.bmFilterMonth, isReadyTab ? list : soldList)}
              </select>
              <button class="btn-filter" onclick="App.filterBarangMasukMonth()">
                <i class="fa-solid fa-filter"></i> Filter
              </button>
            </div>
          </div>
        ` : ''}

        <div class="table-controls">
          <div class="entries-select">
            <span>Show</span>
            <select id="bmEntriesSelect" onchange="App.handleBmPageSize(this.value, ${isAll})">
              <option value="10" ${this.bmPageSize === 10 ? 'selected' : ''}>10</option>
              <option value="25" ${this.bmPageSize === 25 ? 'selected' : ''}>25</option>
              <option value="50" ${this.bmPageSize === 50 ? 'selected' : ''}>50</option>
            </select>
            <span>entries</span>
          </div>
          <div class="search-box">
            <span>Search:</span>
            <input type="text" id="bmSearchInput" value="${this.bmSearchTerm}" onkeyup="App.handleBmSearch(this.value, ${isAll})" placeholder="Cari merk / tipe / imei...">
          </div>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th class="col-num">#</th>
                <th>${isReadyTab ? 'Tanggal Masuk' : 'Tanggal Terjual'}</th>
                <th>Merk HP</th>
                <th>Tipe HP</th>
                <th>No. IMEI</th>
                <th>Harga Beli (Modal)</th>
                ${!isReadyTab ? '<th>Harga Jual</th><th>Untung</th>' : ''}
                <th>Status</th>
                <th>Keterangan</th>
                <th class="col-action" style="text-align: center;">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${paginated.length > 0 ? paginated.map((item, idx) => {
                const untung = (Number(item.hargaJual) || 0) - (Number(item.hargaBeli) || 0);
                return `
                  <tr>
                    <td class="col-num">${startIndex + idx + 1}</td>
                    <td>${this.formatTanggalIndo(item.tanggal)}</td>
                    <td><strong>${this.escapeHtml(item.merk)}</strong></td>
                    <td>${this.escapeHtml(item.tipe)}</td>
                    <td><code style="background:#f1f5f9; padding:2px 6px; border-radius:4px; color:#0284c7; font-size:12px;">${this.escapeHtml(item.imei || '-')}</code></td>
                    <td style="font-weight: 700; color: #b91c1c;">${this.formatRupiah(item.hargaBeli, true)}</td>
                    ${!isReadyTab ? `
                      <td style="font-weight: 700; color: #166534;">${this.formatRupiah(item.hargaJual, true)}</td>
                      <td style="font-weight: 800; color: #15803d;">+${this.formatRupiah(untung, true)}</td>
                    ` : ''}
                    <td>
                      ${isReadyTab ? `
                        <span class="badge" style="background: #e0f2fe; color: #0369a1; font-weight: 700;">Tersedia (Ready)</span>
                      ` : `
                        <span class="badge" style="background: #dcfce7; color: #15803d; font-weight: 700;">Terjual</span>
                      `}
                    </td>
                    <td>${this.escapeHtml(item.keterangan || '-')}</td>
                    <td class="col-action" style="text-align: center;">
                      ${isReadyTab ? `
                        <div class="action-buttons" style="justify-content: center; gap: 4px;">
                          ${isManager ? `
                            <button class="btn-cyan" style="background:#10b981; padding: 4px 8px; font-size: 11.5px;" title="Jual unit ini sekarang" onclick="App.jualUnitLangsungFromBm(${item.id})">
                              <i class="fa-solid fa-cart-shopping"></i> Jual
                            </button>
                          ` : ''}
                          <button class="btn-cyan" style="padding: 4px 8px; font-size: 11.5px;" onclick="App.editBarangMasuk(${item.id})">
                            <i class="fa-regular fa-pen-to-square"></i> Edit
                          </button>
                          ${isManager ? `
                            <button class="btn-danger" style="padding: 4px 8px; font-size: 11.5px;" onclick="App.deleteBarangMasuk(${item.id})">
                              <i class="fa-solid fa-trash-can"></i>
                            </button>
                          ` : ''}
                        </div>
                      ` : `
                        <div class="action-buttons" style="justify-content: center; gap: 4px;">
                          <button class="btn-cyan" style="background:#475569; padding: 4px 8px; font-size: 11.5px;" title="Lihat Struk Thermal" onclick="App.cetakStrukPenjualan(${item.id}, true)">
                            <i class="fa-solid fa-receipt"></i> Struk
                          </button>
                          ${isManager ? `
                            <button class="btn-danger" style="padding: 4px 8px; font-size: 11.5px;" title="Hapus transaksi (kembalikan ke barang masuk)" onclick="App.deleteBarangKeluar(${item.id})">
                              <i class="fa-solid fa-rotate-left"></i> Batal / Hapus
                            </button>
                          ` : ''}
                        </div>
                      `}
                    </td>
                  </tr>
                `;
              }).join('') : `
                <tr>
                  <td colspan="${isReadyTab ? 9 : 11}" style="text-align: center; padding: 25px; color: #94a3b8;">
                    Tidak ada data barang pada kategori ini.
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>

        <div class="table-footer">
          <div>
            Showing ${totalEntries === 0 ? 0 : startIndex + 1} to ${endIndex} of ${totalEntries} entries
          </div>
          <ul class="pagination">
            <li class="page-item ${this.bmPageNumber <= 1 ? 'disabled' : ''}">
              <button class="page-btn" ${this.bmPageNumber <= 1 ? 'disabled' : ''} onclick="App.changeBmPage(${this.bmPageNumber - 1}, ${isAll})">Previous</button>
            </li>
            ${Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map(page => `
              <li class="page-item ${page === this.bmPageNumber ? 'active' : ''}">
                <button class="page-btn" onclick="App.changeBmPage(${page}, ${isAll})">${page}</button>
              </li>
            `).join('')}
            ${totalPages > 5 ? `<li class="page-item"><span class="page-btn" style="border:none;">...</span></li><li class="page-item ${totalPages === this.bmPageNumber ? 'active' : ''}"><button class="page-btn" onclick="App.changeBmPage(${totalPages}, ${isAll})">${totalPages}</button></li>` : ''}
            <li class="page-item ${this.bmPageNumber >= totalPages ? 'disabled' : ''}">
              <button class="page-btn" ${this.bmPageNumber >= totalPages ? 'disabled' : ''} onclick="App.changeBmPage(${this.bmPageNumber + 1}, ${isAll})">Next</button>
            </li>
          </ul>
        </div>
      </div>
    `;
  },

  filterBarangMasukMonth() {
    const sel = document.getElementById('bmMonthSelect');
    if (sel) {
      this.bmFilterMonth = sel.value;
      this.bmPageNumber = 1;
      this.render();
      this.showToast(`Memfilter data bulan: ${sel.options[sel.selectedIndex].text}`, "success");
    }
  },

  handleBmSearch(q, isAll) {
    this.bmSearchTerm = q;
    this.bmPageNumber = 1;
    this.renderBarangMasuk(document.getElementById('appContent'), isAll);
    const input = document.getElementById('bmSearchInput');
    if (input) {
      input.focus();
      input.setSelectionRange(q.length, q.length);
    }
  },

  handleBmPageSize(val, isAll) {
    this.bmPageSize = Number(val);
    this.bmPageNumber = 1;
    this.renderBarangMasuk(document.getElementById('appContent'), isAll);
  },

  changeBmPage(page, isAll) {
    this.bmPageNumber = page;
    this.renderBarangMasuk(document.getElementById('appContent'), isAll);
  },

  editBarangMasuk(id) {
    this.navigateTo('edit-barang-masuk', { bmId: id });
  },

  deleteBarangMasuk(id, name) {
    const list = DB.getBarangMasuk();
    const itemToDelete = list.find(item => item.id === id);
    const displayName = name || (itemToDelete ? `${itemToDelete.merk} ${itemToDelete.tipe}` : 'unit ini');
    this.showConfirmModal("Konfirmasi Hapus", `Apakah Anda yakin ingin menghapus data barang masuk "${this.escapeHtml(displayName)}"?`, () => {
      const updated = list.filter(item => item.id !== id);
      DB.saveBarangMasuk(updated);

      if (itemToDelete) {
        try {
          const barang = DB.getBarang();
          let bIdx = -1;
          if (itemToDelete.imei) {
            bIdx = barang.findIndex(b => b.imei && b.imei === itemToDelete.imei && (b.status || 'Tersedia') === 'Tersedia');
          }
          if (bIdx === -1) {
            bIdx = barang.findIndex(b => b.merk.toLowerCase() === itemToDelete.merk.toLowerCase() && b.tipe.toLowerCase() === itemToDelete.tipe.toLowerCase() && (b.status || 'Tersedia') === 'Tersedia');
          }
          if (bIdx !== -1) {
            barang.splice(bIdx, 1);
            DB.saveBarang(barang);
          }
        } catch (e) {}
      }

      this.showToast(`Data barang masuk "${name}" berhasil dihapus.`, "success");
      this.render();
    });
  },

  // Form Tambah/Edit Barang Masuk
  renderFormBarangMasuk(container, isEdit) {
    let item = {
      tanggal: new Date().toISOString().split('T')[0],
      merk: '',
      tipe: '',
      imei: '',
      hargaBeli: '',
      keterangan: ''
    };

    if (isEdit && this.editingBmId) {
      const found = DB.getBarangMasuk().find(b => b.id === this.editingBmId);
      if (found) item = found;
    }

    container.innerHTML = `
      <div class="page-title-box">
        <h1 class="page-title">${isEdit ? 'Edit Barang Masuk' : 'Tambah Barang Masuk'}</h1>
        <div class="breadcrumb">
          <a href="#" onclick="App.navigateTo('barang-masuk')">Data Barang Masuk</a> / ${isEdit ? 'Edit Barang Masuk' : 'Tambah Barang Masuk'}
        </div>
      </div>

      <div class="card-box">
        <h2 class="card-heading" style="margin-bottom: 24px;">
          ${isEdit ? 'Form Edit Barang Masuk' : 'Form Tambah Barang Masuk'}
        </h2>

        <form onsubmit="App.saveBarangMasukForm(event, ${isEdit})" class="form-container">
          <div class="form-group">
            <label for="inputBmTanggal">Tanggal Masuk</label>
            <input type="date" id="inputBmTanggal" class="form-control" value="${item.tanggal || ''}" required>
          </div>

          <div class="form-group">
            <label for="inputBmMerk">Merk HP</label>
            <input type="text" id="inputBmMerk" class="form-control" value="${item.merk || ''}" placeholder="Contoh: Oppo, iPhone, Samsung" required>
          </div>

          <div class="form-group">
            <label for="inputBmTipe">Tipe HP</label>
            <input type="text" id="inputBmTipe" class="form-control" value="${item.tipe || ''}" placeholder="Contoh: A51 4/128, 14 Pro 128" required>
          </div>

          <div class="form-group">
            <label for="inputBmImei">No. IMEI / Serial Number (Opsional)</label>
            <input type="text" id="inputBmImei" class="form-control" value="${item.imei || ''}" placeholder="15 digit nomor IMEI unit HP">
          </div>

          <div class="form-group">
            <label for="inputBmHargaBeli">Harga Beli (Modal Unit)</label>
            <input type="text" inputmode="numeric" id="inputBmHargaBeli" class="form-control" value="${item.hargaBeli ? this.formatRibuan(item.hargaBeli) : ''}" placeholder="Contoh: 1.500.000" oninput="App.handleInputRibuan(this)" required>
          </div>

          <div class="form-group">
            <label for="inputBmKeterangan">Keterangan</label>
            <textarea id="inputBmKeterangan" class="form-control" rows="4" placeholder="Contoh: Full 6096">${item.keterangan || ''}</textarea>
          </div>

          <div class="form-actions">
            <button type="button" class="btn-outline-back" onclick="App.navigateTo('barang-masuk')">
              <i class="fa-solid fa-arrow-left"></i> Kembali
            </button>
            <button type="reset" class="btn-danger">
              <i class="fa-solid fa-rotate-right"></i> Reset
            </button>
            <button type="submit" class="btn-primary">
              <i class="fa-regular fa-floppy-disk"></i> Simpan
            </button>
          </div>
        </form>
      </div>
    `;
  },

  saveBarangMasukForm(e, isEdit) {
    e.preventDefault();
    const tanggal = document.getElementById('inputBmTanggal').value;
    const merk = document.getElementById('inputBmMerk').value.trim();
    const tipe = document.getElementById('inputBmTipe').value.trim();
    const imei = document.getElementById('inputBmImei')?.value.trim() || '';
    const hargaBeli = this.parseRibuan(document.getElementById('inputBmHargaBeli')?.value);
    const keterangan = document.getElementById('inputBmKeterangan').value.trim();

    const list = DB.getBarangMasuk();

    if (isEdit && this.editingBmId) {
      const idx = list.findIndex(b => b.id === this.editingBmId);
      if (idx !== -1) {
        list[idx] = { ...list[idx], tanggal, merk, tipe, imei, hargaBeli, keterangan };
        DB.saveBarangMasuk(list);
        this.showToast("Data barang masuk berhasil diperbarui!", "success");
      }
    } else {
      const newId = list.length > 0 ? Math.max(...list.map(b => b.id)) + 1 : 1;
      list.unshift({ id: newId, tanggal, merk, tipe, imei, hargaBeli, keterangan });
      DB.saveBarangMasuk(list);

      // Also add to active stock with IMEI
      const barang = DB.getBarang();
      barang.unshift({
        id: barang.length > 0 ? Math.max(...barang.map(b => b.id)) + 1 : 1,
        merk,
        tipe,
        imei,
        hargaBeli,
        keterangan,
        stok: 1,
        status: 'Tersedia',
        tanggalMasuk: tanggal
      });
      DB.saveBarang(barang);

      this.showToast("Data barang masuk berhasil ditambahkan ke stok!", "success");
    }

    this.navigateTo('barang-masuk');
  },

  // --------------------------------------------------------------------------
  // BARANG KELUAR (Screenshots 3 & 4: Data Barang Keluar & Barang Keluar All)
  // --------------------------------------------------------------------------
  renderBarangKeluar(container, isAll = false) {
    const list = DB.getBarangKeluar();
    const pageTitle = isAll ? 'Barang Keluar All' : 'Data Barang Keluar';

    // Filter by month if not 'isAll'
    let dataList = list;
    if (!isAll && this.bkFilterMonth) {
      dataList = dataList.filter(item => item.tanggal && item.tanggal.startsWith(this.bkFilterMonth));
    }

    // Search filter
    if (this.bkSearchTerm) {
      const q = this.bkSearchTerm.toLowerCase();
      dataList = dataList.filter(item => (
        item.merk.toLowerCase().includes(q) ||
        item.tipe.toLowerCase().includes(q) ||
        (item.keterangan && item.keterangan.toLowerCase().includes(q)) ||
        String(item.hargaBeli).includes(q) ||
        String(item.hargaJual).includes(q) ||
        item.tanggal.includes(q)
      ));
    }

    const totalEntries = dataList.length;
    const startIndex = (this.bkPageNumber - 1) * this.bkPageSize;
    const paginated = dataList.slice(startIndex, startIndex + this.bkPageSize);
    const endIndex = Math.min(startIndex + this.bkPageSize, totalEntries);
    const totalPages = Math.ceil(totalEntries / this.bkPageSize) || 1;

    container.innerHTML = `
      <div class="page-title-box">
        <h1 class="page-title">${pageTitle}</h1>
        <div class="breadcrumb">
          Data Barang Keluar
        </div>
      </div>

      <div class="card-box">
        <div class="card-title-row">
          <h2 class="card-heading">Data Barang Keluar</h2>
          <div style="display: flex; gap: 8px;">
            ${list.length > 0 && this.isManager() ? `
              <button class="btn-danger" style="font-size: 12px; padding: 6px 12px;" onclick="App.hapusSemuaPenjualan()">
                <i class="fa-solid fa-trash-can"></i> Hapus Semua Penjualan
              </button>
            ` : ''}
            <button class="btn-cyan" onclick="App.navigateTo('tambah-barang-keluar')">
              <i class="fa-solid fa-plus"></i> Tambah Data
            </button>
          </div>
        </div>

        ${!isAll ? `
          <div class="filter-month-box">
            <span class="filter-month-label">Pilih Bulan</span>
            <div class="filter-month-row">
              <select class="filter-month-select" id="bkMonthSelect">
                ${this.getMonthOptions(this.bkFilterMonth, list)}
              </select>
              <button class="btn-filter" onclick="App.filterBarangKeluarMonth()">
                <i class="fa-solid fa-filter"></i> Filter
              </button>
            </div>
          </div>
        ` : ''}

        <div class="table-controls">
          <div class="entries-select">
            <span>Show</span>
            <select id="bkEntriesSelect" onchange="App.handleBkPageSize(this.value, ${isAll})">
              <option value="10" ${this.bkPageSize === 10 ? 'selected' : ''}>10</option>
              <option value="25" ${this.bkPageSize === 25 ? 'selected' : ''}>25</option>
              <option value="50" ${this.bkPageSize === 50 ? 'selected' : ''}>50</option>
            </select>
            <span>entries</span>
          </div>
          <div class="search-box">
            <span>Search:</span>
            <input type="text" id="bkSearchInput" value="${this.bkSearchTerm}" onkeyup="App.handleBkSearch(this.value, ${isAll})" placeholder="">
          </div>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th class="col-num">#</th>
                <th>Tanggal Keluar</th>
                <th>Merk HP</th>
                <th>Tipe HP</th>
                <th>No. IMEI</th>
                <th>Harga Beli</th>
                <th>Harga Jual</th>
                <th>Keuntungan</th>
                <th>Porsi Manager</th>
                <th>Porsi Investor</th>
                <th>Keterangan</th>
                <th class="col-action" style="text-align: center; width: 220px;">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${paginated.length > 0 ? paginated.map((item, idx) => {
                const untung = (Number(item.hargaJual) || 0) - (Number(item.hargaBeli) || 0);
                const manager = item.shareManager !== undefined ? Number(item.shareManager) : Math.round(untung * 0.5);
                const investor = item.shareInvestor !== undefined ? Number(item.shareInvestor) : (untung - manager);

                return `
                <tr style="${item.status === 'Dibatalkan' ? 'opacity: 0.6; text-decoration: line-through;' : ''}">
                  <td class="col-num">${startIndex + idx + 1}</td>
                  <td>${this.formatTanggalIndo(item.tanggal)}</td>
                  <td><strong>${this.escapeHtml(item.merk)}</strong></td>
                  <td>${this.escapeHtml(item.tipe)}</td>
                  <td><code style="background:#f1f5f9; padding:2px 6px; border-radius:4px; color:#0284c7; font-size:12px;">${this.escapeHtml(item.imei || '-')}</code></td>
                  <td style="color: #b91c1c; font-weight: 600;">${this.formatRupiah(item.hargaBeli, true)}</td>
                  <td style="color: #15803d; font-weight: 700;">${this.formatRupiah(item.hargaJual, true)}</td>
                  <td style="color: #16a34a; font-weight: 800;">+${this.formatRupiah(untung, true)}</td>
                  <td style="color: #0369a1; font-weight: 700;">${this.formatRupiah(manager, true)}</td>
                  <td style="color: #7c3aed; font-weight: 700;">${this.formatRupiah(investor, true)}</td>
                  <td>${this.escapeHtml(item.keterangan || '-')}</td>
                  <td class="col-action" style="text-align: center;">
                    <div class="action-buttons" style="flex-wrap: wrap; justify-content: center; gap: 4px;">
                      <button class="btn-cyan" style="background:#475569;" title="Cetak Struk Thermal Kasir (58mm)" onclick="App.cetakStrukPenjualan(${item.id}, true)">
                        <i class="fa-solid fa-receipt"></i> Struk
                      </button>
                      ${this.isManager() ? `
                        <button class="btn-cyan" onclick="App.editBarangKeluar(${item.id})">
                          <i class="fa-regular fa-pen-to-square"></i> Edit
                        </button>
                        <button class="btn-danger" onclick="App.deleteBarangKeluar(${item.id})">
                          <i class="fa-solid fa-trash-can"></i>
                        </button>
                        <button class="btn-warning" onclick="App.cancelBarangKeluar(${item.id})">
                          <i class="fa-solid fa-xmark"></i> Batal
                        </button>
                      ` : ''}
                    </div>
                  </td>
                </tr>
              `}).join('') : `
                <tr>
                  <td colspan="12" style="text-align: center; padding: 20px; color: #94a3b8;">
                    Tidak ada data barang keluar.
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>

        <div class="table-footer">
          <div>
            Showing ${totalEntries === 0 ? 0 : startIndex + 1} to ${endIndex} of ${totalEntries} entries
          </div>
          <ul class="pagination">
            <li class="page-item ${this.bkPageNumber <= 1 ? 'disabled' : ''}">
              <button class="page-btn" ${this.bkPageNumber <= 1 ? 'disabled' : ''} onclick="App.changeBkPage(${this.bkPageNumber - 1}, ${isAll})">Previous</button>
            </li>
            ${Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map(page => `
              <li class="page-item ${page === this.bkPageNumber ? 'active' : ''}">
                <button class="page-btn" onclick="App.changeBkPage(${page}, ${isAll})">${page}</button>
              </li>
            `).join('')}
            ${totalPages > 5 ? `<li class="page-item"><span class="page-btn" style="border:none;">...</span></li><li class="page-item ${totalPages === this.bkPageNumber ? 'active' : ''}"><button class="page-btn" onclick="App.changeBkPage(${totalPages}, ${isAll})">${totalPages}</button></li>` : ''}
            <li class="page-item ${this.bkPageNumber >= totalPages ? 'disabled' : ''}">
              <button class="page-btn" ${this.bkPageNumber >= totalPages ? 'disabled' : ''} onclick="App.changeBkPage(${this.bkPageNumber + 1}, ${isAll})">Next</button>
            </li>
          </ul>
        </div>
      </div>
    `;
  },

  filterBarangKeluarMonth() {
    const sel = document.getElementById('bkMonthSelect');
    if (sel) {
      this.bkFilterMonth = sel.value;
      this.bkPageNumber = 1;
      this.render();
      this.showToast(`Memfilter data barang keluar: ${sel.options[sel.selectedIndex].text}`, "success");
    }
  },

  handleBkSearch(q, isAll) {
    this.bkSearchTerm = q;
    this.bkPageNumber = 1;
    this.renderBarangKeluar(document.getElementById('appContent'), isAll);
    const input = document.getElementById('bkSearchInput');
    if (input) {
      input.focus();
      input.setSelectionRange(q.length, q.length);
    }
  },

  handleBkPageSize(val, isAll) {
    this.bkPageSize = Number(val);
    this.bkPageNumber = 1;
    this.renderBarangKeluar(document.getElementById('appContent'), isAll);
  },

  changeBkPage(page, isAll) {
    this.bkPageNumber = page;
    this.renderBarangKeluar(document.getElementById('appContent'), isAll);
  },

  editBarangKeluar(id) {
    this.navigateTo('edit-barang-keluar', { bkId: id });
  },

  deleteBarangKeluar(id, name) {
    if (!this.canEdit()) {
      this.showToast("Akses ditolak: Hanya Manager yang diizinkan menghapus data transaksi!", "danger");
      return;
    }
    const list = DB.getBarangKeluar();
    const itemToDelete = list.find(item => item.id === id);
    const displayName = name || (itemToDelete ? `${itemToDelete.merk} ${itemToDelete.tipe}` : 'transaksi ini');
    this.showConfirmModal("Konfirmasi Hapus", `Apakah Anda yakin ingin menghapus transaksi keluar "${this.escapeHtml(displayName)}"? Unit HP akan otomatis dikembalikan ke Data Barang Masuk & Stok Ready.`, () => {
      const updated = list.filter(item => item.id !== id);
      DB.saveBarangKeluar(updated);

      if (itemToDelete) {
        // 1. Kembalikan unit ke Data Barang Masuk
        try {
          const bmList = DB.getBarangMasuk();
          const newBmId = bmList.length > 0 ? Math.max(...bmList.map(b => Number(b.id) || 0)) + 1 : 1;
          bmList.unshift({
            id: newBmId,
            tanggal: itemToDelete.tanggal || new Date().toISOString().split('T')[0],
            merk: itemToDelete.merk,
            tipe: itemToDelete.tipe,
            imei: itemToDelete.imei || '',
            hargaBeli: itemToDelete.hargaBeli,
            keterangan: itemToDelete.keterangan ? `${itemToDelete.keterangan} (Kembali Batal Beli)` : 'Kembali Batal Beli'
          });
          DB.saveBarangMasuk(bmList);
        } catch (e) {
          console.error("Gagal mengembalikan ke barang masuk:", e);
        }

        // 2. Kembalikan unit ke Data Barang (Stok Ready)
        try {
          const barang = DB.getBarang();
          let restored = false;
          if (itemToDelete.imei) {
            const bMatch = barang.find(b => b.imei && b.imei === itemToDelete.imei);
            if (bMatch) {
              bMatch.status = 'Tersedia';
              bMatch.stok = (bMatch.stok || 0) + 1;
              restored = true;
            }
          }
          if (!restored) {
            const bMatch = barang.find(b => 
              b.merk.toLowerCase() === itemToDelete.merk.toLowerCase() &&
              b.tipe.toLowerCase() === itemToDelete.tipe.toLowerCase() &&
              b.status === 'Terjual'
            );
            if (bMatch) {
              bMatch.status = 'Tersedia';
              bMatch.stok = 1;
              restored = true;
            }
          }
          if (!restored) {
            const newBId = barang.length > 0 ? Math.max(...barang.map(b => Number(b.id) || 0)) + 1 : 1;
            barang.unshift({
              id: newBId,
              merk: itemToDelete.merk,
              tipe: itemToDelete.tipe,
              imei: itemToDelete.imei || '',
              hargaBeli: itemToDelete.hargaBeli,
              keterangan: 'Kembali dari Batal Transaksi',
              stok: 1,
              status: 'Tersedia',
              tanggalMasuk: itemToDelete.tanggal || new Date().toISOString().split('T')[0]
            });
          }
          DB.saveBarang(barang);
        } catch (e) {
          console.error("Gagal mengembalikan ke stok barang:", e);
        }

        // 3. Batalkan catatan omset penjualan dari Kas Toko jika ada
        try {
          const cash = DB.getCashFlow();
          const targetKeterangan = `Jual ${itemToDelete.merk} ${itemToDelete.tipe}`;
          const cIdx = cash.findIndex(c => 
            c.kategori === 'Penjualan Handphone' && 
            c.keterangan && c.keterangan.includes(targetKeterangan) && 
            Number(c.pemasukan) === Number(itemToDelete.hargaJual)
          );
          if (cIdx !== -1) {
            cash.splice(cIdx, 1);
            DB.saveCashFlow(cash);
          }
        } catch (e) {
          console.error("Gagal sinkron kas toko:", e);
        }
      }

      this.showToast(`Transaksi "${name}" berhasil dihapus & unit kembali ke Data Barang Masuk!`, "success");
      this.render();
    });
  },

  hapusSemuaPenjualan() {
    this.showConfirmModal("Konfirmasi Kosongkan Penjualan", "Apakah Anda yakin ingin menghapus SEMUA data dummy penjualan? Unit akan otomatis kembali ke Data Barang Masuk & Stok Ready.", () => {
      const soldList = DB.getBarangKeluar().filter(item => (item.status || 'Aktif') !== 'Dibatalkan');
      DB.saveBarangKeluar([]);
      try {
        // Kembalikan ke Data Barang Masuk jika belum ada
        const bmList = DB.getBarangMasuk();
        soldList.forEach(sold => {
          const exists = bmList.some(b => (sold.imei && b.imei === sold.imei) || (b.merk.toLowerCase() === sold.merk.toLowerCase() && b.tipe.toLowerCase() === sold.tipe.toLowerCase()));
          if (!exists) {
            const newBmId = bmList.length > 0 ? Math.max(...bmList.map(b => Number(b.id) || 0)) + 1 : 1;
            bmList.unshift({
              id: newBmId,
              tanggal: sold.tanggal || new Date().toISOString().split('T')[0],
              merk: sold.merk,
              tipe: sold.tipe,
              imei: sold.imei || '',
              hargaBeli: sold.hargaBeli,
              keterangan: 'Kembali dari Reset Penjualan'
            });
          }
        });
        DB.saveBarangMasuk(bmList);

        const barang = DB.getBarang();
        barang.forEach(b => {
          if (b.status === 'Terjual') {
            b.status = 'Tersedia';
            b.stok = 1;
          }
        });
        DB.saveBarang(barang);
      } catch (e) {}
      this.showToast("Semua data transaksi penjualan berhasil dikosongkan dan unit kembali ke Barang Masuk!", "success");
      this.render();
    });
  },

  cancelBarangKeluar(id, name) {
    if (!this.canEdit()) {
      this.showToast("Akses ditolak: Hanya Manager yang diizinkan membatalkan transaksi!", "danger");
      return;
    }
    const list = DB.getBarangKeluar();
    const item = list.find(b => b.id === id);
    const displayName = name || (item ? `${item.merk} ${item.tipe}` : 'transaksi ini');
    this.showConfirmModal("Konfirmasi Pembatalan (Cancel)", `Batalkan transaksi "${this.escapeHtml(displayName)}" dan kembalikan unit ke Data Barang Masuk & Stok Ready?`, () => {
      const list = DB.getBarangKeluar();
      const item = list.find(b => b.id === id);
      if (item) {
        item.status = 'Dibatalkan';
        DB.saveBarangKeluar(list);

        // 1. Kembalikan unit ke Data Barang Masuk
        try {
          const bmList = DB.getBarangMasuk();
          const newBmId = bmList.length > 0 ? Math.max(...bmList.map(b => Number(b.id) || 0)) + 1 : 1;
          bmList.unshift({
            id: newBmId,
            tanggal: item.tanggal || new Date().toISOString().split('T')[0],
            merk: item.merk,
            tipe: item.tipe,
            imei: item.imei || '',
            hargaBeli: item.hargaBeli,
            keterangan: `${item.keterangan || ''} (Batal Transaksi)`.trim()
          });
          DB.saveBarangMasuk(bmList);
        } catch (e) {}

        // 2. Kembalikan unit ke Data Barang
        try {
          const barang = DB.getBarang();
          let restored = false;
          if (item.imei) {
            const bMatch = barang.find(b => b.imei && b.imei === item.imei);
            if (bMatch) {
              bMatch.status = 'Tersedia';
              bMatch.stok = (bMatch.stok || 0) + 1;
              restored = true;
            }
          }
          if (!restored) {
            const bMatch = barang.find(b => 
              b.merk.toLowerCase() === item.merk.toLowerCase() &&
              b.tipe.toLowerCase() === item.tipe.toLowerCase() &&
              b.status === 'Terjual'
            );
            if (bMatch) {
              bMatch.status = 'Tersedia';
              bMatch.stok = 1;
              restored = true;
            }
          }
          if (!restored) {
            barang.unshift({
              id: barang.length > 0 ? Math.max(...barang.map(b => Number(b.id) || 0)) + 1 : 1,
              merk: item.merk,
              tipe: item.tipe,
              imei: item.imei || '',
              hargaBeli: item.hargaBeli,
              keterangan: `${item.keterangan || ''} (Batal Transaksi)`.trim(),
              stok: 1,
              status: 'Tersedia',
              tanggalMasuk: new Date().toISOString().split('T')[0]
            });
          }
          DB.saveBarang(barang);
        } catch (e) {}

        this.showToast(`Transaksi "${name}" telah dibatalkan & unit dikembalikan ke Data Barang Masuk!`, "success");
        this.render();
      }
    });
  },

  // Form Tambah/Edit Barang Keluar (Dengan Pemilihan Stok Ready & Pembagian Profit Manager vs Investor)
  renderFormBarangKeluar(container, isEdit) {
    const readyBarang = DB.getBarang().filter(b => (b.status || 'Tersedia') === 'Tersedia' && (b.stok || 1) > 0);
    this.readyBarangCache = readyBarang;
    const currentUser = this.getCurrentUser();
    const defaultKasir = currentUser.nama || currentUser.username || 'Manager';

    let item = {
      tanggal: new Date().toISOString().split('T')[0],
      barangId: '',
      merk: '',
      tipe: '',
      imei: '',
      hargaBeli: '',
      hargaJual: '',
      keuntungan: 0,
      shareType: '50-50', // '50-50', '60-40', '40-60', 'custom'
      shareManager: 0,
      shareInvestor: 0,
      kasir: defaultKasir,
      keterangan: '',
      metode: 'Cash'
    };

    if (isEdit && this.editingBkId) {
      const found = DB.getBarangKeluar().find(b => b.id === this.editingBkId);
      if (found) item = found;
    } else if (this.currentNavParams && this.currentNavParams.selectedBarangId) {
      const found = readyBarang.find(b => b.id === this.currentNavParams.selectedBarangId);
      if (found) {
        item.barangId = found.id;
        item.merk = found.merk;
        item.tipe = found.tipe;
        item.imei = found.imei || '';
        item.hargaBeli = found.hargaBeli;
        item.keterangan = found.keterangan || '';
      }
    }

    const isUnitSelected = Boolean(item.barangId || (isEdit && item.merk));

    container.innerHTML = `
      <div class="page-title-box">
        <h1 class="page-title">${isEdit ? 'Edit Transaksi Penjualan' : 'Input Penjualan HP & Bagi Untung'}</h1>
        <div class="breadcrumb">
          <a href="#" onclick="App.navigateTo('data-barang')">Data Barang</a> / ${isEdit ? 'Edit Penjualan' : 'Input Penjualan'}
        </div>
      </div>

      <div class="card-box">
        <h2 class="card-heading" style="margin-bottom: 24px;">
          ${isEdit ? 'Form Edit Transaksi Penjualan' : 'Form Input Penjualan Unit HP (Otomatis Pindah dari Stok)'}
        </h2>

        <form onsubmit="App.saveBarangKeluarForm(event, ${isEdit})" class="form-container">
          <div class="form-group">
            <label for="inputBkTanggal">Tanggal Penjualan</label>
            <input type="date" id="inputBkTanggal" class="form-control" value="${item.tanggal || ''}" required>
          </div>

          ${!isEdit ? `
            <div class="form-group" style="background: #f0fdf4; border: 1.5px solid #86efac; padding: 16px; border-radius: 8px;">
              <label style="font-weight: 700; color: #166534; font-size: 14px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px; margin-bottom: 8px;">
                <span><i class="fa-solid fa-mobile-screen"></i> Pilih Unit Dari Stok Tersedia (Ready Stock):</span>
                <span style="font-size: 12px; font-weight: 600; color: #059669; background: #dcfce7; padding: 2px 8px; border-radius: 12px;">
                  ${readyBarang.length} Unit Siap Jual
                </span>
              </label>

              <!-- INPUT PENCARIAN BY KEYWORD -->
              <div style="display: flex; gap: 8px; margin-bottom: 8px;">
                <div style="position: relative; flex: 1;">
                  <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #64748b; font-size: 13px;"></i>
                  <input 
                    type="text" 
                    id="inputSearchStokUnit" 
                    class="form-control" 
                    style="padding-left: 36px; font-size: 13px; background: #ffffff; border-color: #86efac;" 
                    placeholder="🔍 Ketik kata kunci (contoh: 13 Pro, Samsung, IMEI 359..., atau ketik apapun)..." 
                    oninput="App.filterSelectStokUnit(this.value)"
                    autofocus
                  >
                </div>
                <button type="button" class="btn" style="background: #e2e8f0; color: #475569; font-size: 12px; padding: 6px 12px; font-weight: 600;" onclick="App.clearSearchStokUnit()">
                  <i class="fa-solid fa-rotate-left"></i> Reset
                </button>
              </div>

              <!-- DROPDOWN HASIL PILIHAN -->
              <select id="selectStokUnit" class="form-control" onchange="App.onSelectUnitStok(this.value)" style="font-size: 13.5px; font-weight: 600; background: #ffffff;">
                <option value="">-- Pilih Unit HP yang Terjual (${readyBarang.length} unit ready) --</option>
                ${readyBarang.map(b => `
                  <option value="${b.id}" ${item.barangId == b.id ? 'selected' : ''}>
                    [${b.merk}] ${b.tipe} (Modal: ${this.formatRupiah(b.hargaBeli)}) ${b.imei ? '- IMEI: ' + b.imei : ''} ${b.keterangan ? '- ' + b.keterangan : ''}
                  </option>
                `).join('')}
              </select>

              <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 6px; flex-wrap: wrap; gap: 4px;">
                <span id="searchStokCount" style="color: #15803d; font-size: 11.5px; font-weight: 600;">
                  Menampilkan semua <strong>${readyBarang.length} unit</strong> ready stock
                </span>
                <span style="color: #64748b; font-size: 11px; font-style: italic;">
                  *Memilih unit otomatis mengisi Merk, Tipe, Modal Beli, & memindahkan stok ke Terjual.
                </span>
              </div>
            </div>
          ` : ''}

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px;">
            <div class="form-group">
              <label for="inputBkMerk">Merk HP</label>
              <input type="text" id="inputBkMerk" class="form-control" value="${item.merk || ''}" placeholder="Contoh: iPhone, Oppo, Samsung" ${isUnitSelected ? 'readonly style="background-color: #f1f5f9; cursor: not-allowed;"' : ''} required>
            </div>

            <div class="form-group">
              <label for="inputBkTipe">Tipe HP</label>
              <input type="text" id="inputBkTipe" class="form-control" value="${item.tipe || ''}" placeholder="Contoh: 13 Pro 256, A54 4/128" ${isUnitSelected ? 'readonly style="background-color: #f1f5f9; cursor: not-allowed;"' : ''} required>
            </div>
          </div>

          <div class="form-group">
            <label for="inputBkImei">No. IMEI / Serial Number Unit (Opsional)</label>
            <input type="text" id="inputBkImei" class="form-control" value="${item.imei || ''}" placeholder="15 digit IMEI unit HP" ${isUnitSelected ? 'readonly style="background-color: #f1f5f9; cursor: not-allowed;"' : ''}>
          </div>

          <!-- FINANSIAL: HARGA BELI & HARGA JUAL -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px;">
            <div class="form-group">
              <label for="inputBkHargaBeli" style="color: #b91c1c; font-weight: 700;">Harga Beli (Modal Unit)</label>
              <input type="text" inputmode="numeric" id="inputBkHargaBeli" class="form-control" value="${item.hargaBeli ? this.formatRibuan(item.hargaBeli) : ''}" placeholder="Contoh: 6.300.000" oninput="App.handleInputRibuan(this, () => App.kalkulasiProfitPenjualan())" required ${isUnitSelected ? 'readonly style="background-color: #f1f5f9; cursor: not-allowed; border-color: #cbd5e1; font-weight: 700;"' : 'style="border-color: #fca5a5; font-weight: 700;"'}>
            </div>

            <div class="form-group">
              <label for="inputBkHargaJual" style="color: #15803d; font-weight: 700;">Harga Jual Konsumen</label>
              <input type="text" inputmode="numeric" id="inputBkHargaJual" class="form-control" value="${item.hargaJual ? this.formatRibuan(item.hargaJual) : ''}" placeholder="Contoh: 6.650.000" oninput="App.handleInputRibuan(this, () => App.kalkulasiProfitPenjualan())" required style="border-color: #86efac; font-weight: 700; background-color: #f0fdf4;">
            </div>
          </div>

          <!-- KOTAK KALKULASI KEUNTUNGAN & OPSI PEMBAGIAN BAGI HASIL -->
          <div style="background: #f8fafc; border: 2px solid #38bdf8; border-radius: 8px; padding: 16px; margin: 16px 0;">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 12px;">
              <h3 style="font-size: 15px; font-weight: 800; color: #0369a1; margin: 0;">
                <i class="fa-solid fa-scale-balanced" style="color: #0284c7; margin-right: 6px;"></i> Perhitungan Keuntungan & Opsi Bagi Hasil
              </h3>
              <div style="font-size: 14px;">
                Total Keuntungan: <strong id="labelTotalKeuntungan" style="color: #15803d; font-size: 16px;">Rp 0</strong>
              </div>
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label style="font-weight: 700; color: #334155; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap;">
                <span>Pilih Opsi Rasio Pembagian Untung (Manager Lebih Besar):</span>
                <span style="font-size: 11.5px; color: #0369a1; font-weight: 600;">*Bisa langsung pilih preset atau ketik manual</span>
              </label>
              <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 6px;">
                <button type="button" class="btn" id="btnRatio6040" style="padding: 7px 14px; border-radius: 4px; font-size: 12.5px; font-weight: 700; background: #0284c7; color: #fff; border: none; cursor: pointer;" onclick="App.setRasioBagiHasil('60-40')">
                  60% Manager : 40% Investor
                </button>
                <button type="button" class="btn" id="btnRatio7030" style="padding: 7px 14px; border-radius: 4px; font-size: 12.5px; font-weight: 700; background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; cursor: pointer;" onclick="App.setRasioBagiHasil('70-30')">
                  70% Manager : 30% Investor
                </button>
                <button type="button" class="btn" id="btnRatio8020" style="padding: 7px 14px; border-radius: 4px; font-size: 12.5px; font-weight: 700; background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; cursor: pointer;" onclick="App.setRasioBagiHasil('80-20')">
                  80% Manager : 20% Investor
                </button>
                <button type="button" class="btn" id="btnRatio5050" style="padding: 7px 14px; border-radius: 4px; font-size: 12.5px; font-weight: 700; background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; cursor: pointer;" onclick="App.setRasioBagiHasil('50-50')">
                  50% Manager : 50% Investor
                </button>
                <button type="button" class="btn" id="btnRatioCustom" style="padding: 7px 14px; border-radius: 4px; font-size: 12.5px; font-weight: 700; background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; cursor: pointer;" onclick="App.setRasioBagiHasil('custom')">
                  <i class="fa-solid fa-pen-to-square"></i> Input Manual Bebas
                </button>
              </div>
              <input type="hidden" id="inputShareType" value="${item.shareType || '60-40'}">
            </div>

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px;">
              <div class="form-group" style="margin-bottom: 0;">
                <label for="inputShareManager" style="color: #0369a1; font-weight: 700; display: flex; justify-content: space-between; align-items: center;">
                  <span><i class="fa-solid fa-user-tie"></i> Porsi Keuntungan Manager (Rp):</span>
                  <span id="badgePersenManager" style="font-size: 12px; font-weight: 800; background: #e0f2fe; color: #0284c7; padding: 2px 8px; border-radius: 10px;">60%</span>
                </label>
                <input type="text" inputmode="numeric" id="inputShareManager" class="form-control" value="${item.shareManager ? this.formatRibuan(item.shareManager) : '0'}" oninput="App.handleInputRibuan(this, () => App.onManualShareChange('manager'))" style="font-weight: 800; color: #0369a1; font-size: 15px; border-color: #7dd3fc;">
                <small style="color: #64748b; font-size: 11px;">Bisa diketik manual bebas kapan saja</small>
              </div>

              <div class="form-group" style="margin-bottom: 0;">
                <label for="inputShareInvestor" style="color: #7c3aed; font-weight: 700; display: flex; justify-content: space-between; align-items: center;">
                  <span><i class="fa-solid fa-hand-holding-dollar"></i> Porsi Keuntungan Investor (Rp):</span>
                  <span id="badgePersenInvestor" style="font-size: 12px; font-weight: 800; background: #ede9fe; color: #7c3aed; padding: 2px 8px; border-radius: 10px;">40%</span>
                </label>
                <input type="text" inputmode="numeric" id="inputShareInvestor" class="form-control" value="${item.shareInvestor ? this.formatRibuan(item.shareInvestor) : '0'}" oninput="App.handleInputRibuan(this, () => App.onManualShareChange('investor'))" style="font-weight: 800; color: #7c3aed; font-size: 15px; border-color: #c4b5fd;">
                <small style="color: #64748b; font-size: 11px;">Otomatis sinkron saat porsi manager diubah</small>
              </div>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px;">
            <div class="form-group">
              <label for="inputBkMetode">Metode Pembayaran Konsumen</label>
              <select id="inputBkMetode" class="form-control" required>
                <option value="Cash" ${item.metode === 'Cash' || !item.metode ? 'selected' : ''}>Cash / Tunai Fisik (Masuk Kas Laci)</option>
                <option value="Transfer" ${item.metode === 'Transfer' ? 'selected' : ''}>Transfer Bank (BCA, BRI, Mandiri, dll)</option>
                <option value="QRIS" ${item.metode === 'QRIS' ? 'selected' : ''}>QRIS / E-Wallet</option>
              </select>
            </div>

            <div class="form-group">
              <label for="inputBkKasir">Manager / Petugas yang Menginput</label>
              <input type="text" id="inputBkKasir" class="form-control" value="${item.kasir || defaultKasir}" readonly style="background-color: #f1f5f9; cursor: not-allowed; font-weight: 600;" required>
            </div>
          </div>

          <div class="form-group">
            <label for="inputBkKeterangan">Keterangan / Catatan Tambahan</label>
            <textarea id="inputBkKeterangan" class="form-control" rows="3" placeholder="Contoh: Fullset mulus garansi, pembeli Pak Ahmad">${item.keterangan || ''}</textarea>
          </div>

          <input type="hidden" id="inputBkBarangId" value="${item.barangId || ''}">

          <div class="form-actions">
            <button type="button" class="btn-outline-back" onclick="App.navigateTo('data-barang')">
              <i class="fa-solid fa-arrow-left"></i> Kembali
            </button>
            <button type="reset" class="btn-danger" onclick="setTimeout(() => { App.setUnitFieldsLocked(false); App.kalkulasiProfitPenjualan(); }, 50);">
              <i class="fa-solid fa-rotate-right"></i> Reset
            </button>
            <button type="submit" class="btn-primary" style="background:#10b981; border-color:#10b981;">
              <i class="fa-solid fa-check"></i> Simpan Penjualan & Pindahkan Stok
            </button>
          </div>
        </form>
      </div>
    `;

    // Trigger initial calculation
    setTimeout(() => {
      this.kalkulasiProfitPenjualan();
      if (isUnitSelected) {
        this.setUnitFieldsLocked(true);
      }
    }, 50);
  },

  readyBarangCache: [],

  filterSelectStokUnit(query) {
    const q = (query || '').toLowerCase().trim();
    const select = document.getElementById('selectStokUnit');
    const countEl = document.getElementById('searchStokCount');
    if (!select) return;

    const list = this.readyBarangCache || [];
    const matched = list.filter(b => {
      if (!q) return true;
      const text = `${b.merk || ''} ${b.tipe || ''} ${b.imei || ''} ${b.keterangan || ''} ${b.hargaBeli || ''}`.toLowerCase();
      return text.includes(q);
    });

    select.innerHTML = `
      <option value="">-- ${matched.length > 0 ? `Pilih Unit HP (${matched.length} unit cocok)` : 'Tidak ada unit HP yang cocok'} --</option>
      ${matched.map(b => `
        <option value="${b.id}">
          [${b.merk}] ${b.tipe} (Modal: ${this.formatRupiah(b.hargaBeli)}) ${b.imei ? '- IMEI: ' + b.imei : ''} ${b.keterangan ? '- ' + b.keterangan : ''}
        </option>
      `).join('')}
    `;

    if (countEl) {
      if (q) {
        countEl.innerHTML = `<i class="fa-solid fa-filter" style="color:#0284c7;"></i> Ditemukan <strong>${matched.length} unit</strong> cocok dengan "<em>${query}</em>"`;
      } else {
        countEl.innerHTML = `Menampilkan semua <strong>${list.length} unit</strong> ready stock`;
      }
    }

    // Jika kata kunci menemukan tepat 1 unit, otomatis pilih dan isi form
    if (matched.length === 1 && q.length >= 2) {
      select.value = matched[0].id;
      this.onSelectUnitStok(matched[0].id);
    }
  },

  clearSearchStokUnit() {
    const input = document.getElementById('inputSearchStokUnit');
    if (input) {
      input.value = '';
      input.focus();
    }
    this.filterSelectStokUnit('');
  },

  setUnitFieldsLocked(locked) {
    const ids = ['inputBkMerk', 'inputBkTipe', 'inputBkImei', 'inputBkHargaBeli'];
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.readOnly = locked;
        if (locked) {
          el.style.backgroundColor = '#f1f5f9';
          el.style.cursor = 'not-allowed';
          if (id === 'inputBkHargaBeli') {
            el.style.borderColor = '#cbd5e1';
          }
        } else {
          el.style.backgroundColor = '#ffffff';
          el.style.cursor = 'text';
          if (id === 'inputBkHargaBeli') {
            el.style.borderColor = '#fca5a5';
          }
        }
      }
    });
  },

  onSelectUnitStok(barangId) {
    const hiddenId = document.getElementById('inputBkBarangId');
    if (hiddenId) hiddenId.value = barangId || '';

    if (!barangId) {
      this.setUnitFieldsLocked(false);
      this.kalkulasiProfitPenjualan();
      return;
    }
    const found = DB.getBarang().find(b => b.id == barangId);
    if (!found) return;

    const inputMerk = document.getElementById('inputBkMerk');
    const inputTipe = document.getElementById('inputBkTipe');
    const inputImei = document.getElementById('inputBkImei');
    const inputHargaBeli = document.getElementById('inputBkHargaBeli');
    const inputKeterangan = document.getElementById('inputBkKeterangan');
    const inputHargaJual = document.getElementById('inputBkHargaJual');

    if (inputMerk) inputMerk.value = found.merk;
    if (inputTipe) inputTipe.value = found.tipe;
    if (inputImei) inputImei.value = found.imei || '';
    if (inputHargaBeli) inputHargaBeli.value = this.formatRibuan(found.hargaBeli);
    if (inputKeterangan && !inputKeterangan.value) inputKeterangan.value = found.keterangan || '';

    // Kunci data unit (Merk, Tipe, IMEI, Modal Beli) agar hanya Harga Jual Konsumen yang bisa dirubah
    this.setUnitFieldsLocked(true);

    this.kalkulasiProfitPenjualan();

    // Otomatis arahkan fokus kursor ke Harga Jual Konsumen
    if (inputHargaJual) {
      inputHargaJual.focus();
      inputHargaJual.select();
    }
  },

  setRasioBagiHasil(ratio) {
    const inputType = document.getElementById('inputShareType');
    if (inputType) inputType.value = ratio;

    const btn60 = document.getElementById('btnRatio6040');
    const btn70 = document.getElementById('btnRatio7030');
    const btn80 = document.getElementById('btnRatio8020');
    const btn50 = document.getElementById('btnRatio5050');
    const btnCustom = document.getElementById('btnRatioCustom');

    [btn60, btn70, btn80, btn50, btnCustom].forEach(b => {
      if (!b) return;
      b.style.background = '#f1f5f9';
      b.style.color = '#475569';
      b.style.border = '1px solid #cbd5e1';
    });

    const activeBtn = ratio === '60-40' ? btn60
      : ratio === '70-30' ? btn70
      : ratio === '80-20' ? btn80
      : ratio === '50-50' ? btn50
      : btnCustom;

    if (activeBtn) {
      activeBtn.style.background = '#0284c7';
      activeBtn.style.color = '#fff';
      activeBtn.style.border = 'none';
    }

    this.kalkulasiProfitPenjualan();
  },

  kalkulasiProfitPenjualan() {
    const beli = this.parseRibuan(document.getElementById('inputBkHargaBeli')?.value);
    const jual = this.parseRibuan(document.getElementById('inputBkHargaJual')?.value);
    const untung = jual - beli;

    const labelUntung = document.getElementById('labelTotalKeuntungan');
    if (labelUntung) {
      labelUntung.textContent = (untung >= 0 ? '+' : '') + this.formatRupiah(untung);
      labelUntung.style.color = untung >= 0 ? '#15803d' : '#dc2626';
    }

    const shareType = document.getElementById('inputShareType')?.value || '60-40';
    const inputInvestor = document.getElementById('inputShareInvestor');
    const inputManager = document.getElementById('inputShareManager');

    if (!inputInvestor || !inputManager) return;

    if (shareType === '60-40') {
      const managerShare = Math.round(untung * 0.6);
      const investorShare = untung - managerShare;
      inputManager.value = this.formatRibuan(managerShare);
      inputInvestor.value = this.formatRibuan(investorShare);
    } else if (shareType === '70-30') {
      const managerShare = Math.round(untung * 0.7);
      const investorShare = untung - managerShare;
      inputManager.value = this.formatRibuan(managerShare);
      inputInvestor.value = this.formatRibuan(investorShare);
    } else if (shareType === '80-20') {
      const managerShare = Math.round(untung * 0.8);
      const investorShare = untung - managerShare;
      inputManager.value = this.formatRibuan(managerShare);
      inputInvestor.value = this.formatRibuan(investorShare);
    } else if (shareType === '50-50') {
      const managerShare = Math.round(untung * 0.5);
      const investorShare = untung - managerShare;
      inputManager.value = this.formatRibuan(managerShare);
      inputInvestor.value = this.formatRibuan(investorShare);
    }

    this.updatePersenBadges(untung, this.parseRibuan(inputManager.value), this.parseRibuan(inputInvestor.value));
  },

  updatePersenBadges(totalUntung, managerRp, investorRp) {
    const badgeMgr = document.getElementById('badgePersenManager');
    const badgeInv = document.getElementById('badgePersenInvestor');
    if (!badgeMgr || !badgeInv) return;

    if (totalUntung > 0) {
      const pMgr = Math.round((managerRp / totalUntung) * 100);
      const pInv = 100 - pMgr;
      badgeMgr.textContent = `${pMgr}%`;
      badgeInv.textContent = `${pInv}%`;
    } else {
      badgeMgr.textContent = `0%`;
      badgeInv.textContent = `0%`;
    }
  },

  onManualShareChange(changedBy) {
    const inputType = document.getElementById('inputShareType');
    if (inputType) inputType.value = 'custom';

    // Highlight tombol Custom
    const btn60 = document.getElementById('btnRatio6040');
    const btn70 = document.getElementById('btnRatio7030');
    const btn80 = document.getElementById('btnRatio8020');
    const btn50 = document.getElementById('btnRatio5050');
    const btnCustom = document.getElementById('btnRatioCustom');
    [btn60, btn70, btn80, btn50].forEach(b => {
      if (b) { b.style.background = '#f1f5f9'; b.style.color = '#475569'; b.style.border = '1px solid #cbd5e1'; }
    });
    if (btnCustom) {
      btnCustom.style.background = '#0284c7';
      btnCustom.style.color = '#fff';
      btnCustom.style.border = 'none';
    }

    const beli = this.parseRibuan(document.getElementById('inputBkHargaBeli')?.value);
    const jual = this.parseRibuan(document.getElementById('inputBkHargaJual')?.value);
    const untung = jual - beli;

    const inputInvestor = document.getElementById('inputShareInvestor');
    const inputManager = document.getElementById('inputShareManager');

    if (changedBy === 'manager' && inputInvestor && inputManager) {
      const val = this.parseRibuan(inputManager.value);
      inputInvestor.value = this.formatRibuan(untung - val);
    } else if (changedBy === 'investor' && inputInvestor && inputManager) {
      const val = this.parseRibuan(inputInvestor.value);
      inputManager.value = this.formatRibuan(untung - val);
    }

    this.updatePersenBadges(untung, this.parseRibuan(inputManager?.value), this.parseRibuan(inputInvestor?.value));
  },

  saveBarangKeluarForm(e, isEdit) {
    e.preventDefault();
    const tanggal = document.getElementById('inputBkTanggal').value;
    const kasir = document.getElementById('inputBkKasir')?.value || 'Manager';
    const merk = document.getElementById('inputBkMerk').value.trim();
    const tipe = document.getElementById('inputBkTipe').value.trim();
    const imei = document.getElementById('inputBkImei')?.value.trim() || '';
    const hargaBeli = this.parseRibuan(document.getElementById('inputBkHargaBeli').value);
    const hargaJual = this.parseRibuan(document.getElementById('inputBkHargaJual').value);
    const keuntungan = hargaJual - hargaBeli;
    const shareInvestor = this.parseRibuan(document.getElementById('inputShareInvestor')?.value);
    const shareManager = this.parseRibuan(document.getElementById('inputShareManager')?.value);
    const shareType = document.getElementById('inputShareType')?.value || '50-50';
    const metode = document.getElementById('inputBkMetode')?.value || 'Cash';
    const keterangan = document.getElementById('inputBkKeterangan').value.trim();
    const selectedBarangId = document.getElementById('inputBkBarangId')?.value;

    const list = DB.getBarangKeluar();

    if (isEdit && this.editingBkId) {
      const idx = list.findIndex(b => b.id === this.editingBkId);
      if (idx !== -1) {
        list[idx] = { 
          ...list[idx], 
          tanggal, 
          kasir, 
          merk, 
          tipe, 
          imei, 
          hargaBeli, 
          hargaJual, 
          keuntungan, 
          shareInvestor, 
          shareManager, 
          shareType, 
          metode, 
          keterangan 
        };
        DB.saveBarangKeluar(list);
        this.showToast("Data transaksi berhasil diperbarui!", "success");
      }
    } else {
      const newId = list.length > 0 ? Math.max(...list.map(b => b.id)) + 1 : 1;
      list.unshift({ 
        id: newId, 
        tanggal, 
        kasir, 
        merk, 
        tipe, 
        imei, 
        hargaBeli, 
        hargaJual, 
        keuntungan, 
        shareInvestor, 
        shareManager, 
        shareType, 
        metode, 
        keterangan, 
        status: 'Aktif' 
      });
      DB.saveBarangKeluar(list);

      // Otomatis kurangi stok & pindahkan unit ke Produk Terjual
      const barang = DB.getBarang();
      let matchedIdx = -1;
      if (selectedBarangId) {
        matchedIdx = barang.findIndex(b => String(b.id) === String(selectedBarangId));
      }
      if (matchedIdx === -1 && imei) {
        matchedIdx = barang.findIndex(b => b.imei && b.imei === imei && (b.status || 'Tersedia') === 'Tersedia');
      }
      if (matchedIdx === -1) {
        matchedIdx = barang.findIndex(b =>
          b.merk.toLowerCase() === merk.toLowerCase() &&
          b.tipe.toLowerCase() === tipe.toLowerCase() &&
          (b.status || 'Tersedia') === 'Tersedia' &&
          (Number(b.stok) || 0) > 0
        );
      }

      let matchedImei = imei;
      if (matchedIdx !== -1) {
        matchedImei = matchedImei || barang[matchedIdx].imei;
        const curStok = Number(barang[matchedIdx].stok) || 1;
        if (curStok <= 1) {
          barang[matchedIdx].status = 'Terjual';
          barang[matchedIdx].stok = 0;
        } else {
          barang[matchedIdx].stok = curStok - 1;
        }
        DB.saveBarang(barang);
      }

      // Otomatis hapus unit dari Data Barang Masuk (karena unit sudah terjual)
      try {
        const bmList = DB.getBarangMasuk();
        let bmIdx = -1;
        if (matchedImei) {
          bmIdx = bmList.findIndex(b => b.imei && b.imei === matchedImei);
        }
        if (bmIdx === -1) {
          bmIdx = bmList.findIndex(b => 
            b.merk.toLowerCase() === merk.toLowerCase() && 
            b.tipe.toLowerCase() === tipe.toLowerCase()
          );
        }
        if (bmIdx !== -1) {
          bmList.splice(bmIdx, 1);
          DB.saveBarangMasuk(bmList);
        }
      } catch (e) {
        console.error("Gagal sinkron barang masuk saat penjualan:", e);
      }

      // Catat omset ke Kas Toko
      const cash = DB.getCashFlow();
      const cashId = cash.length > 0 ? Math.max(...cash.map(c => typeof c.id === 'number' ? c.id : 0)) + 1 : 1;
      cash.unshift({
        id: cashId,
        tanggal,
        jenis: 'Masuk',
        kategori: 'Penjualan Handphone',
        metode: metode,
        pemasukan: hargaJual,
        pengeluaran: 0,
        keterangan: `Jual ${merk} ${tipe} [${metode}] (Untung: ${this.formatRupiah(keuntungan)})`,
        catatan: `Bagi Untung: Manager Rp ${shareManager.toLocaleString()} | Investor Rp ${shareInvestor.toLocaleString()}`
      });
      DB.saveCashFlow(cash);

      this.showToast(`Penjualan berhasil dicatat! Untung: ${this.formatRupiah(keuntungan)} (Investor: ${this.formatRupiah(shareInvestor)} | Manager: ${this.formatRupiah(shareManager)})`, "success");
    }

    this.navigateTo('laporan-harian');
  },

  // --------------------------------------------------------------------------
  // CASH (Screenshot 1: Data Cash & Cash All)
  // --------------------------------------------------------------------------
  renderCash(container, isAll = false) {
    const list = DB.getCashFlow();
    const summary = DB.getCashSummary(isAll ? null : this.cashFilterMonth);
    const pageTitle = isAll ? 'Cash All' : 'Data Cash';

    let dataList = list;
    if (!isAll && this.cashFilterMonth) {
      dataList = dataList.filter(item => item.tanggal && item.tanggal.startsWith(this.cashFilterMonth));
    }

    if (this.cashSearchTerm) {
      const q = this.cashSearchTerm.toLowerCase();
      dataList = dataList.filter(item => (
        item.keterangan.toLowerCase().includes(q) ||
        (item.catatan && item.catatan.toLowerCase().includes(q)) ||
        item.tanggal.includes(q) ||
        String(item.pemasukan).includes(q) ||
        String(item.pengeluaran).includes(q)
      ));
    }

    const totalEntries = dataList.length;
    const startIndex = (this.cashPageNumber - 1) * this.cashPageSize;
    const paginated = dataList.slice(startIndex, startIndex + this.cashPageSize);
    const endIndex = Math.min(startIndex + this.cashPageSize, totalEntries);
    const totalPages = Math.ceil(totalEntries / this.cashPageSize) || 1;

    container.innerHTML = `
      <div class="page-title-box">
        <h1 class="page-title">${pageTitle}</h1>
        <div class="breadcrumb">
          Kelola Cash
        </div>
      </div>

      <div class="card-box">
        <div class="card-title-row">
          <h2 class="card-heading">Data Cash</h2>
          <button class="btn-cyan" onclick="App.navigateTo('tambah-cash')">
            <i class="fa-solid fa-plus"></i> Tambah Data
          </button>
        </div>

        <div class="sub-meta-stats" style="margin-bottom: 20px;">
          <div class="meta-line">
            <span style="min-width: 140px;">Total Pemasukan</span>
            <span>:</span>
            <span class="meta-val">${this.formatRupiah(summary.totalPemasukan, true)}</span>
          </div>
          <div class="meta-line">
            <span style="min-width: 140px;">Total Pengeluaran</span>
            <span>:</span>
            <span class="meta-val">${this.formatRupiah(summary.totalPengeluaran, true)}</span>
          </div>
          <div class="meta-line">
            <span style="min-width: 140px;">Saldo Terakhir</span>
            <span>:</span>
            <span class="meta-val">${this.formatRupiah(summary.saldoTerakhir, true)}</span>
          </div>
        </div>

        ${!isAll ? `
          <div class="filter-month-box">
            <span class="filter-month-label">Pilih Bulan</span>
            <div class="filter-month-row">
              <select class="filter-month-select" id="cashMonthSelect">
                ${this.getMonthOptions(this.cashFilterMonth, list)}
              </select>
              <button class="btn-filter" onclick="App.filterCashMonth()">
                <i class="fa-solid fa-filter"></i> Filter
              </button>
            </div>
          </div>
        ` : ''}

        <div class="table-controls">
          <div class="entries-select">
            <span>Show</span>
            <select id="cashEntriesSelect" onchange="App.handleCashPageSize(this.value, ${isAll})">
              <option value="10" ${this.cashPageSize === 10 ? 'selected' : ''}>10</option>
              <option value="25" ${this.cashPageSize === 25 ? 'selected' : ''}>25</option>
              <option value="50" ${this.cashPageSize === 50 ? 'selected' : ''}>50</option>
            </select>
            <span>entries</span>
          </div>
          <div class="search-box">
            <span>Search:</span>
            <input type="text" id="cashSearchInput" value="${this.cashSearchTerm}" onkeyup="App.handleCashSearch(this.value, ${isAll})" placeholder="">
          </div>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th class="col-num">#</th>
                <th>Tanggal</th>
                <th>Keterangan</th>
                <th>Pemasukan</th>
                <th>Pengeluaran</th>
                <th>Catatan</th>
                <th class="col-action" style="text-align: center;">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${paginated.length > 0 ? paginated.map((item, idx) => `
                <tr>
                  <td class="col-num">${startIndex + idx + 1}</td>
                  <td>${this.formatTanggalIndo(item.tanggal)}</td>
                  <td><strong>${this.escapeHtml(item.keterangan)}</strong></td>
                  <td style="${item.pemasukan > 0 ? 'font-weight: 700; color: #2e7d32;' : ''}">${this.formatRupiah(item.pemasukan, true)}</td>
                  <td style="${item.pengeluaran > 0 ? 'font-weight: 700; color: #c62828;' : ''}">${this.formatRupiah(item.pengeluaran, true)}</td>
                  <td>${this.escapeHtml(item.catatan || '-')}</td>
                  <td class="col-action" style="text-align: center;">
                    <div class="action-buttons">
                      <button class="btn-cyan" onclick="App.editCash(${item.id})">
                        <i class="fa-regular fa-pen-to-square"></i> Edit
                      </button>
                      <button class="btn-danger" onclick="App.deleteCash(${item.id})">
                        <i class="fa-solid fa-trash-can"></i> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('') : `
                <tr>
                  <td colspan="7" style="text-align: center; padding: 20px; color: #94a3b8;">
                    Tidak ada data cash.
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>

        <div class="table-footer">
          <div>
            Showing ${totalEntries === 0 ? 0 : startIndex + 1} to ${endIndex} of ${totalEntries} entries
          </div>
          <ul class="pagination">
            <li class="page-item ${this.cashPageNumber <= 1 ? 'disabled' : ''}">
              <button class="page-btn" ${this.cashPageNumber <= 1 ? 'disabled' : ''} onclick="App.changeCashPage(${this.cashPageNumber - 1}, ${isAll})">Previous</button>
            </li>
            ${Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map(page => `
              <li class="page-item ${page === this.cashPageNumber ? 'active' : ''}">
                <button class="page-btn" onclick="App.changeCashPage(${page}, ${isAll})">${page}</button>
              </li>
            `).join('')}
            ${totalPages > 5 ? `<li class="page-item"><span class="page-btn" style="border:none;">...</span></li><li class="page-item ${totalPages === this.cashPageNumber ? 'active' : ''}"><button class="page-btn" onclick="App.changeCashPage(${totalPages}, ${isAll})">${totalPages}</button></li>` : ''}
            <li class="page-item ${this.cashPageNumber >= totalPages ? 'disabled' : ''}">
              <button class="page-btn" ${this.cashPageNumber >= totalPages ? 'disabled' : ''} onclick="App.changeCashPage(${this.cashPageNumber + 1}, ${isAll})">Next</button>
            </li>
          </ul>
        </div>
      </div>
    `;
  },

  filterCashMonth() {
    const sel = document.getElementById('cashMonthSelect');
    if (sel) {
      this.cashFilterMonth = sel.value;
      this.cashPageNumber = 1;
      this.render();
      this.showToast(`Memfilter cash bulan: ${sel.options[sel.selectedIndex].text}`, "success");
    }
  },

  handleCashSearch(q, isAll) {
    this.cashSearchTerm = q;
    this.cashPageNumber = 1;
    this.renderCash(document.getElementById('appContent'), isAll);
    const input = document.getElementById('cashSearchInput');
    if (input) {
      input.focus();
      input.setSelectionRange(q.length, q.length);
    }
  },

  handleCashPageSize(val, isAll) {
    this.cashPageSize = Number(val);
    this.cashPageNumber = 1;
    this.renderCash(document.getElementById('appContent'), isAll);
  },

  changeCashPage(page, isAll) {
    this.cashPageNumber = page;
    this.renderCash(document.getElementById('appContent'), isAll);
  },

  editCash(id) {
    this.navigateTo('edit-cash', { cashId: id });
  },

  deleteCash(id, name) {
    const list = DB.getCashFlow();
    const item = list.find(c => c.id === id);
    const displayName = name || (item ? item.keterangan : 'catatan kas ini');
    this.showConfirmModal("Konfirmasi Hapus", `Apakah Anda yakin ingin menghapus catatan cash "${this.escapeHtml(displayName)}"?`, () => {
      const updated = list.filter(item => item.id !== id);
      DB.saveCashFlow(updated);
      this.showToast(`Catatan cash berhasil dihapus.`, "success");
      this.render();
    });
  },

  // Form Tambah/Edit Cash
  renderFormCash(container, isEdit) {
    let item = {
      tanggal: new Date().toISOString().split('T')[0],
      keterangan: '',
      pemasukan: 0,
      pengeluaran: 0,
      catatan: '-'
    };

    if (isEdit && this.editingCashId) {
      const found = DB.getCashFlow().find(c => c.id === this.editingCashId);
      if (found) item = found;
    }

    container.innerHTML = `
      <div class="page-title-box">
        <h1 class="page-title">${isEdit ? 'Edit Data Cash' : 'Tambah Data Cash'}</h1>
        <div class="breadcrumb">
          <a href="#" onclick="App.navigateTo('cash')">Data Cash</a> / ${isEdit ? 'Edit Data Cash' : 'Tambah Data Cash'}
        </div>
      </div>

      <div class="card-box">
        <h2 class="card-heading" style="margin-bottom: 24px;">
          ${isEdit ? 'Form Edit Data Cash' : 'Form Tambah Data Cash'}
        </h2>

        <form onsubmit="App.saveCashForm(event, ${isEdit})" class="form-container">
          <div class="form-group">
            <label for="inputCashTanggal">Tanggal</label>
            <input type="date" id="inputCashTanggal" class="form-control" value="${item.tanggal || ''}" required>
          </div>

          <div class="form-group">
            <label for="inputCashKeterangan">Keterangan</label>
            <input type="text" id="inputCashKeterangan" class="form-control" value="${item.keterangan || ''}" placeholder="Contoh: Beli Oppo A51 4/128, Jual iPhone 13 Pro 256, Ambil Uang" required>
          </div>

          <div class="form-group">
            <label for="inputCashPemasukan">Pemasukan (Rp)</label>
            <input type="text" inputmode="numeric" id="inputCashPemasukan" class="form-control" value="${item.pemasukan ? this.formatRibuan(item.pemasukan) : '0'}" placeholder="0 jika pengeluaran" oninput="App.handleInputRibuan(this)">
          </div>

          <div class="form-group">
            <label for="inputCashPengeluaran">Pengeluaran (Rp)</label>
            <input type="text" inputmode="numeric" id="inputCashPengeluaran" class="form-control" value="${item.pengeluaran ? this.formatRibuan(item.pengeluaran) : '0'}" placeholder="0 jika pemasukan" oninput="App.handleInputRibuan(this)">
          </div>

          <div class="form-group">
            <label for="inputCashCatatan">Catatan</label>
            <input type="text" id="inputCashCatatan" class="form-control" value="${item.catatan || '-'}" placeholder="Contoh: Pengembalian Barang, Byr Mbl Ayla 3x, atau -">
          </div>

          <div class="form-actions">
            <button type="button" class="btn-outline-back" onclick="App.navigateTo('cash')">
              <i class="fa-solid fa-arrow-left"></i> Kembali
            </button>
            <button type="reset" class="btn-danger">
              <i class="fa-solid fa-rotate-right"></i> Reset
            </button>
            <button type="submit" class="btn-primary">
              <i class="fa-regular fa-floppy-disk"></i> Simpan
            </button>
          </div>
        </form>
      </div>
    `;
  },

  saveCashForm(e, isEdit) {
    e.preventDefault();
    const tanggal = document.getElementById('inputCashTanggal').value;
    const keterangan = document.getElementById('inputCashKeterangan').value.trim();
    const pemasukan = this.parseRibuan(document.getElementById('inputCashPemasukan')?.value);
    const pengeluaran = this.parseRibuan(document.getElementById('inputCashPengeluaran')?.value);
    const catatan = document.getElementById('inputCashCatatan').value.trim() || '-';

    const list = DB.getCashFlow();

    if (isEdit && this.editingCashId) {
      const idx = list.findIndex(c => c.id === this.editingCashId);
      if (idx !== -1) {
        list[idx] = { ...list[idx], tanggal, keterangan, pemasukan, pengeluaran, catatan };
        DB.saveCashFlow(list);
        this.showToast("Data cash berhasil diperbarui!", "success");
      }
    } else {
      const newId = list.length > 0 ? Math.max(...list.map(c => typeof c.id === 'number' ? c.id : 0)) + 1 : 1;
      list.unshift({ id: newId, tanggal, keterangan, pemasukan, pengeluaran, catatan });
      DB.saveCashFlow(list);
      this.showToast("Data cash baru berhasil ditambahkan!", "success");
    }

    this.navigateTo('cash');
  },

  // --------------------------------------------------------------------------
  // LAPORAN BARANG MASUK (Screenshot 2)
  // --------------------------------------------------------------------------
  renderLaporanBarangMasuk(container) {
    const list = DB.getBarangMasuk();
    const todayStr = new Date().toISOString().split('T')[0];

    let dataList = list;
    let labelInfoPeriode = '';

    if (this.lapBmFilterMode === 'hari') {
      const d = this.lapBmFilterDate || todayStr;
      labelInfoPeriode = `Hari: ${this.formatTanggalIndo(d)}`;
      dataList = dataList.filter(item => item.tanggal === d);
    } else if (this.lapBmFilterMode === 'minggu') {
      const endD = new Date(this.lapBmFilterDate || todayStr);
      const startD = new Date(endD);
      startD.setDate(endD.getDate() - 6);
      const sStr = startD.toISOString().split('T')[0];
      const eStr = endD.toISOString().split('T')[0];
      labelInfoPeriode = `1 Minggu: ${this.formatTanggalIndo(sStr)} s/d ${this.formatTanggalIndo(eStr)}`;
      dataList = dataList.filter(item => {
        if (!item.tanggal) return false;
        return item.tanggal >= sStr && item.tanggal <= eStr;
      });
    } else if (this.lapBmFilterMode === 'range') {
      const start = this.lapBmDateStart;
      const end = this.lapBmDateEnd;
      labelInfoPeriode = `Rentang: ${this.formatTanggalIndo(start)} s/d ${this.formatTanggalIndo(end)}`;
      dataList = dataList.filter(item => {
        if (!item.tanggal) return false;
        return item.tanggal >= start && item.tanggal <= end;
      });
    } else {
      // Default: 'bulan'
      const mVal = this.lapBmFilterMonth || todayStr.slice(0, 7);
      const [y, m] = mVal.split('-');
      const monthsName = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      const mIdx = parseInt(m, 10) - 1;
      labelInfoPeriode = `Bulan: ${monthsName[mIdx] || m} ${y}`;
      if (mVal) {
        dataList = dataList.filter(item => item.tanggal && item.tanggal.startsWith(mVal));
      }
    }

    if (this.lapBmSearchTerm) {
      const q = this.lapBmSearchTerm.toLowerCase();
      dataList = dataList.filter(item => (
        item.merk.toLowerCase().includes(q) ||
        item.tipe.toLowerCase().includes(q) ||
        (item.keterangan && item.keterangan.toLowerCase().includes(q)) ||
        String(item.hargaBeli).includes(q) ||
        item.tanggal.includes(q)
      ));
    }

    const totalEntries = dataList.length;
    const startIndex = (this.lapBmPageNumber - 1) * this.lapBmPageSize;
    const paginated = dataList.slice(startIndex, startIndex + this.lapBmPageSize);
    const endIndex = Math.min(startIndex + this.lapBmPageSize, totalEntries);
    const totalPages = Math.ceil(totalEntries / this.lapBmPageSize) || 1;
    const totalModalFilter = dataList.reduce((sum, item) => sum + (Number(item.hargaBeli) || 0), 0);

    container.innerHTML = `
      <!-- KOP & TABEL KHUSUS CETAK A4 / PDF (Mencakup SELURUH data sesuai filter, bukan cuma halaman aktif) -->
      <div class="print-only">
        <div style="margin-bottom: 12px; border-bottom: 2.5px solid #0f172a; padding-bottom: 8px;">
          <div style="display: flex; justify-content: space-between; align-items: flex-end;">
            <div>
              <div style="font-size: 16pt; font-weight: 800; color: #0f172a; letter-spacing: 1px;">DIJEY CELL</div>
              <div style="font-size: 8.5pt; color: #475569; font-weight: 600;">Point of Sale & Toko Handphone • Pembukuan & Laporan Stok Masuk</div>
            </div>
            <div style="text-align: right; font-size: 8.5pt; color: #334155;">
              <div style="font-weight: 800; font-size: 10pt; color: #0f172a;">LAPORAN BARANG MASUK</div>
              <div>Periode: <strong>${labelInfoPeriode}</strong></div>
              <div>Total Masuk: <strong>${totalEntries} Unit</strong> (${this.formatRupiah(totalModalFilter, true)})</div>
              <div>Tanggal Cetak: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
            </div>
          </div>
        </div>

        <table class="data-table" style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="background: #f1f5f9;">
              <th style="width: 5%; text-align: center; border: 1px solid #cbd5e1; padding: 6px;">No.</th>
              <th style="width: 14%; text-align: left; border: 1px solid #cbd5e1; padding: 6px;">Tanggal Masuk</th>
              <th style="width: 18%; text-align: left; border: 1px solid #cbd5e1; padding: 6px;">Merek HP</th>
              <th style="width: 25%; text-align: left; border: 1px solid #cbd5e1; padding: 6px;">Tipe HP</th>
              <th style="width: 18%; text-align: left; border: 1px solid #cbd5e1; padding: 6px;">No. IMEI</th>
              <th style="width: 20%; text-align: right; border: 1px solid #cbd5e1; padding: 6px;">Harga Beli (Modal)</th>
            </tr>
          </thead>
          <tbody>
            ${dataList.length > 0 ? dataList.map((item, idx) => `
              <tr>
                <td style="text-align: center; border: 1px solid #cbd5e1; padding: 5px;">${idx + 1}</td>
                <td style="border: 1px solid #cbd5e1; padding: 5px;">${this.formatTanggalIndo(item.tanggal)}</td>
                <td style="font-weight: 700; border: 1px solid #cbd5e1; padding: 5px;">${this.escapeHtml(item.merk || '-')}</td>
                <td style="border: 1px solid #cbd5e1; padding: 5px;">${this.escapeHtml(item.tipe || '-')}</td>
                <td style="border: 1px solid #cbd5e1; padding: 5px; font-family: monospace; font-size: 8.5pt;">${this.escapeHtml(item.imei || '-')}</td>
                <td style="text-align: right; font-weight: 700; border: 1px solid #cbd5e1; padding: 5px;">${this.formatRupiah(item.hargaBeli, true)}</td>
              </tr>
            `).join('') : `
              <tr>
                <td colspan="6" style="text-align: center; padding: 20px; border: 1px solid #cbd5e1;">Tidak ada data barang masuk pada periode ini.</td>
              </tr>
            `}
          </tbody>
          ${dataList.length > 0 ? `
            <tfoot>
              <tr style="background: #f8fafc; font-weight: 800;">
                <td colspan="5" style="text-align: right; padding: 6px; border: 1px solid #cbd5e1;">TOTAL (${totalEntries} UNIT):</td>
                <td style="text-align: right; padding: 6px; border: 1px solid #cbd5e1; color: #0284c7;">${this.formatRupiah(totalModalFilter, true)}</td>
              </tr>
            </tfoot>
          ` : ''}
        </table>
      </div>

      <div class="page-title-box no-print">
        <h1 class="page-title">Laporan Barang Masuk</h1>
        <div class="breadcrumb">
          Laporan Barang Masuk
        </div>
      </div>

      <div class="card-box no-print">
        <div class="card-title-row" style="flex-wrap: wrap; gap: 10px;">
          <div>
            <h2 class="card-heading" style="margin: 0;">Data Barang Masuk</h2>
            <div style="font-size: 11px; color: #64748b; margin-top: 3px;">${labelInfoPeriode}</div>
          </div>
          <button class="btn-primary" onclick="window.print()">
            <i class="fa-solid fa-print"></i> Cetak A4 / PDF
          </button>
        </div>

        <!-- Filter Fleksibel: Per Hari, Per Minggu, Per Bulan, ATAU Rentang Tanggal Bebas -->
        <div class="filter-month-box" style="margin-bottom: 20px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 18px;">
          <div style="display: flex; gap: 8px; margin-bottom: 12px; flex-wrap: wrap;">
            <button type="button" class="btn" style="padding: 6px 14px; font-size: 12px; font-weight: 700; border-radius: 6px; cursor: pointer; border: 1px solid ${this.lapBmFilterMode === 'hari' ? '#0284c7' : '#cbd5e1'}; background: ${this.lapBmFilterMode === 'hari' ? '#0284c7' : '#ffffff'}; color: ${this.lapBmFilterMode === 'hari' ? '#ffffff' : '#475569'};" onclick="App.setLapBmFilterMode('hari')">
              <i class="fa-regular fa-calendar-check" style="margin-right: 4px;"></i> Per Hari
            </button>
            <button type="button" class="btn" style="padding: 6px 14px; font-size: 12px; font-weight: 700; border-radius: 6px; cursor: pointer; border: 1px solid ${this.lapBmFilterMode === 'minggu' ? '#0284c7' : '#cbd5e1'}; background: ${this.lapBmFilterMode === 'minggu' ? '#0284c7' : '#ffffff'}; color: ${this.lapBmFilterMode === 'minggu' ? '#ffffff' : '#475569'};" onclick="App.setLapBmFilterMode('minggu')">
              <i class="fa-solid fa-calendar-week" style="margin-right: 4px;"></i> Per Minggu (7 Hari)
            </button>
            <button type="button" class="btn" style="padding: 6px 14px; font-size: 12px; font-weight: 700; border-radius: 6px; cursor: pointer; border: 1px solid ${this.lapBmFilterMode === 'bulan' ? '#0284c7' : '#cbd5e1'}; background: ${this.lapBmFilterMode === 'bulan' ? '#0284c7' : '#ffffff'}; color: ${this.lapBmFilterMode === 'bulan' ? '#ffffff' : '#475569'};" onclick="App.setLapBmFilterMode('bulan')">
              <i class="fa-regular fa-calendar" style="margin-right: 4px;"></i> Filter Per Bulan
            </button>
            <button type="button" class="btn" style="padding: 6px 14px; font-size: 12px; font-weight: 700; border-radius: 6px; cursor: pointer; border: 1px solid ${this.lapBmFilterMode === 'range' ? '#0284c7' : '#cbd5e1'}; background: ${this.lapBmFilterMode === 'range' ? '#0284c7' : '#ffffff'}; color: ${this.lapBmFilterMode === 'range' ? '#ffffff' : '#475569'};" onclick="App.setLapBmFilterMode('range')">
              <i class="fa-solid fa-calendar-days" style="margin-right: 4px;"></i> Rentang Tanggal Bebas
            </button>
          </div>

          ${this.lapBmFilterMode === 'hari' ? `
            <div style="display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap;">
              <div>
                <label style="font-size: 11.5px; font-weight: 600; color: #334155; display: block; margin-bottom: 4px;">Pilih Tanggal:</label>
                <input type="date" id="lapBmDateDay" class="form-control" style="padding: 5px 10px; border-radius: 6px; border: 1px solid #cbd5e1;" value="${this.lapBmFilterDate}">
              </div>
              <button class="btn-filter" style="padding: 7px 16px; border-radius: 6px;" onclick="App.filterLapBmDay()">
                <i class="fa-solid fa-filter"></i> Terapkan
              </button>
              <button type="button" class="btn" style="padding: 7px 14px; border-radius: 6px; background: #e2e8f0; color: #334155; font-size: 12px; font-weight: 600;" onclick="App.setLapBmToday()">
                Hari Ini
              </button>
            </div>
          ` : ''}

          ${this.lapBmFilterMode === 'minggu' ? `
            <div style="display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap;">
              <div>
                <label style="font-size: 11.5px; font-weight: 600; color: #334155; display: block; margin-bottom: 4px;">Sampai Tanggal (Mundur 7 Hari):</label>
                <input type="date" id="lapBmDateWeek" class="form-control" style="padding: 5px 10px; border-radius: 6px; border: 1px solid #cbd5e1;" value="${this.lapBmFilterDate}">
              </div>
              <button class="btn-filter" style="padding: 7px 16px; border-radius: 6px;" onclick="App.filterLapBmWeek()">
                <i class="fa-solid fa-filter"></i> Terapkan
              </button>
              <button type="button" class="btn" style="padding: 7px 14px; border-radius: 6px; background: #e2e8f0; color: #334155; font-size: 12px; font-weight: 600;" onclick="App.setLapBmThisWeek()">
                7 Hari Terakhir
              </button>
            </div>
          ` : ''}

          ${this.lapBmFilterMode === 'bulan' ? `
            <div class="filter-month-row" style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
              <span class="filter-month-label" style="font-size: 12.5px; font-weight: 600; color: #334155;">Pilih Bulan:</span>
              <select class="filter-month-select" id="lapBmMonthSelect" style="min-width: 200px; padding: 6px 10px; border-radius: 6px; border: 1px solid #cbd5e1;">
                ${this.getMonthOptions(this.lapBmFilterMonth, list)}
              </select>
              <button class="btn-filter" style="padding: 6px 14px; border-radius: 6px;" onclick="App.filterLapBmMonth()">
                <i class="fa-solid fa-filter"></i> Terapkan
              </button>
            </div>
          ` : ''}

          ${this.lapBmFilterMode === 'range' ? `
            <div style="display: flex; align-items: flex-end; gap: 12px; flex-wrap: wrap;">
              <div>
                <label style="font-size: 11.5px; font-weight: 600; color: #334155; display: block; margin-bottom: 4px;">Dari Tanggal:</label>
                <input type="date" id="lapBmDateStart" class="form-control" style="padding: 5px 10px; border-radius: 6px; border: 1px solid #cbd5e1;" value="${this.lapBmDateStart}">
              </div>
              <div>
                <label style="font-size: 11.5px; font-weight: 600; color: #334155; display: block; margin-bottom: 4px;">Sampai Tanggal:</label>
                <input type="date" id="lapBmDateEnd" class="form-control" style="padding: 5px 10px; border-radius: 6px; border: 1px solid #cbd5e1;" value="${this.lapBmDateEnd}">
              </div>
              <button class="btn-filter" style="padding: 7px 16px; border-radius: 6px;" onclick="App.filterLapBmDateRange()">
                <i class="fa-solid fa-filter"></i> Terapkan Rentang
              </button>
            </div>
          ` : ''}
        </div>

        <div class="table-controls">
          <div class="entries-select">
            <span>Show</span>
            <select id="lapBmEntriesSelect" onchange="App.handleLapBmPageSize(this.value)">
              <option value="10" ${this.lapBmPageSize === 10 ? 'selected' : ''}>10</option>
              <option value="25" ${this.lapBmPageSize === 25 ? 'selected' : ''}>25</option>
              <option value="50" ${this.lapBmPageSize === 50 ? 'selected' : ''}>50</option>
            </select>
            <span>entries</span>
          </div>
          <div class="search-box">
            <span>Search:</span>
            <input type="text" id="lapBmSearchInput" value="${this.lapBmSearchTerm}" onkeyup="App.handleLapBmSearch(this.value)" placeholder="">
          </div>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th class="col-num">#</th>
                <th>Tanggal Masuk</th>
                <th>Merk HP</th>
                <th>Tipe HP</th>
                <th>Harga Beli</th>
                <th>Keterangan</th>
              </tr>
            </thead>
            <tbody>
              ${paginated.length > 0 ? paginated.map((item, idx) => `
                <tr>
                  <td class="col-num">${startIndex + idx + 1}</td>
                  <td>${this.formatTanggalIndo(item.tanggal)}</td>
                  <td><strong>${this.escapeHtml(item.merk)}</strong></td>
                  <td>${this.escapeHtml(item.tipe)}</td>
                  <td>${this.formatRupiah(item.hargaBeli, true)}</td>
                  <td>${this.escapeHtml(item.keterangan || '-')}</td>
                </tr>
              `).join('') : `
                <tr>
                  <td colspan="6" style="text-align: center; padding: 20px; color: #94a3b8;">
                    Tidak ada data pada periode ini.
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>

        <div class="table-footer">
          <div>
            Showing ${totalEntries === 0 ? 0 : startIndex + 1} to ${endIndex} of ${totalEntries} entries
          </div>
          <ul class="pagination">
            <li class="page-item ${this.lapBmPageNumber <= 1 ? 'disabled' : ''}">
              <button class="page-btn" ${this.lapBmPageNumber <= 1 ? 'disabled' : ''} onclick="App.changeLapBmPage(${this.lapBmPageNumber - 1})">Previous</button>
            </li>
            ${Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map(page => `
              <li class="page-item ${page === this.lapBmPageNumber ? 'active' : ''}">
                <button class="page-btn" onclick="App.changeLapBmPage(${page})">${page}</button>
              </li>
            `).join('')}
            ${totalPages > 5 ? `<li class="page-item"><span class="page-btn" style="border:none;">...</span></li><li class="page-item ${totalPages === this.lapBmPageNumber ? 'active' : ''}"><button class="page-btn" onclick="App.changeLapBmPage(${totalPages})">${totalPages}</button></li>` : ''}
            <li class="page-item ${this.lapBmPageNumber >= totalPages ? 'disabled' : ''}">
              <button class="page-btn" ${this.lapBmPageNumber >= totalPages ? 'disabled' : ''} onclick="App.changeLapBmPage(${this.lapBmPageNumber + 1})">Next</button>
            </li>
          </ul>
        </div>
      </div>
    `;
  },

  setLapBmFilterMode(mode) {
    this.lapBmFilterMode = mode;
    this.lapBmPageNumber = 1;
    this.render();
  },

  setLapBmToday() {
    this.lapBmFilterDate = new Date().toISOString().split('T')[0];
    this.lapBmPageNumber = 1;
    this.render();
    this.showToast(`Filter hari ini diterapkan: ${this.formatTanggalIndo(this.lapBmFilterDate)}`, "success");
  },

  filterLapBmDay() {
    const el = document.getElementById('lapBmDateDay');
    if (el && el.value) {
      this.lapBmFilterDate = el.value;
      this.lapBmPageNumber = 1;
      this.render();
      this.showToast(`Filter hari diterapkan: ${this.formatTanggalIndo(el.value)}`, "success");
    }
  },

  setLapBmThisWeek() {
    this.lapBmFilterDate = new Date().toISOString().split('T')[0];
    this.lapBmPageNumber = 1;
    this.render();
    this.showToast("Filter 7 hari terakhir diterapkan.", "success");
  },

  filterLapBmWeek() {
    const el = document.getElementById('lapBmDateWeek');
    if (el && el.value) {
      this.lapBmFilterDate = el.value;
      this.lapBmPageNumber = 1;
      this.render();
      this.showToast("Filter 7 hari diterapkan.", "success");
    }
  },

  filterLapBmDateRange() {
    const s = document.getElementById('lapBmDateStart');
    const e = document.getElementById('lapBmDateEnd');
    if (s && e) {
      if (s.value > e.value) {
        this.showToast("Tanggal awal tidak boleh lebih besar dari tanggal akhir!", "danger");
        return;
      }
      this.lapBmDateStart = s.value;
      this.lapBmDateEnd = e.value;
      this.lapBmPageNumber = 1;
      this.render();
      this.showToast(`Filter rentang diterapkan: ${this.formatTanggalIndo(s.value)} s/d ${this.formatTanggalIndo(e.value)}`, "success");
    }
  },

  filterLapBmMonth() {
    const sel = document.getElementById('lapBmMonthSelect');
    if (sel) {
      this.lapBmFilterMonth = sel.value;
      this.lapBmPageNumber = 1;
      this.render();
      this.showToast(`Laporan difilter: ${sel.options[sel.selectedIndex].text}`, "success");
    }
  },

  handleLapBmSearch(q) {
    this.lapBmSearchTerm = q;
    this.lapBmPageNumber = 1;
    this.renderLaporanBarangMasuk(document.getElementById('appContent'));
    const input = document.getElementById('lapBmSearchInput');
    if (input) {
      input.focus();
      input.setSelectionRange(q.length, q.length);
    }
  },

  handleLapBmPageSize(val) {
    this.lapBmPageSize = Number(val);
    this.lapBmPageNumber = 1;
    this.render();
  },

  changeLapBmPage(page) {
    this.lapBmPageNumber = page;
    this.render();
  },

  // --------------------------------------------------------------------------
  // LAPORAN BARANG KELUAR (Screenshot 3)
  // --------------------------------------------------------------------------
  renderLaporanBarangKeluar(container) {
    const list = DB.getBarangKeluar();
    const todayStr = new Date().toISOString().split('T')[0];

    let dataList = list;
    let labelInfoPeriode = '';

    if (this.lapBkFilterMode === 'hari') {
      const d = this.lapBkFilterDate || todayStr;
      labelInfoPeriode = `Hari: ${this.formatTanggalIndo(d)}`;
      dataList = dataList.filter(item => item.tanggal === d);
    } else if (this.lapBkFilterMode === 'minggu') {
      const endD = new Date(this.lapBkFilterDate || todayStr);
      const startD = new Date(endD);
      startD.setDate(endD.getDate() - 6);
      const sStr = startD.toISOString().split('T')[0];
      const eStr = endD.toISOString().split('T')[0];
      labelInfoPeriode = `1 Minggu: ${this.formatTanggalIndo(sStr)} s/d ${this.formatTanggalIndo(eStr)}`;
      dataList = dataList.filter(item => {
        if (!item.tanggal) return false;
        return item.tanggal >= sStr && item.tanggal <= eStr;
      });
    } else if (this.lapBkFilterMode === 'range') {
      const start = this.lapBkDateStart;
      const end = this.lapBkDateEnd;
      labelInfoPeriode = `Rentang: ${this.formatTanggalIndo(start)} s/d ${this.formatTanggalIndo(end)}`;
      dataList = dataList.filter(item => {
        if (!item.tanggal) return false;
        return item.tanggal >= start && item.tanggal <= end;
      });
    } else {
      // Default: 'bulan'
      const mVal = this.lapBkFilterMonth || todayStr.slice(0, 7);
      const [y, m] = mVal.split('-');
      const monthsName = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      const mIdx = parseInt(m, 10) - 1;
      labelInfoPeriode = `Bulan: ${monthsName[mIdx] || m} ${y}`;
      if (mVal) {
        dataList = dataList.filter(item => item.tanggal && item.tanggal.startsWith(mVal));
      }
    }

    if (this.lapBkSearchTerm) {
      const q = this.lapBkSearchTerm.toLowerCase();
      dataList = dataList.filter(item => (
        item.merk.toLowerCase().includes(q) ||
        item.tipe.toLowerCase().includes(q) ||
        (item.keterangan && item.keterangan.toLowerCase().includes(q)) ||
        String(item.hargaBeli).includes(q) ||
        String(item.hargaJual).includes(q) ||
        item.tanggal.includes(q)
      ));
    }

    const totalEntries = dataList.length;
    const startIndex = (this.lapBkPageNumber - 1) * this.lapBkPageSize;
    const paginated = dataList.slice(startIndex, startIndex + this.lapBkPageSize);
    const endIndex = Math.min(startIndex + this.lapBkPageSize, totalEntries);
    const totalPages = Math.ceil(totalEntries / this.lapBkPageSize) || 1;
    const totalOmsetFilter = dataList.reduce((sum, item) => sum + (Number(item.hargaJual) || 0), 0);
    const totalModalFilter = dataList.reduce((sum, item) => sum + (Number(item.hargaBeli) || 0), 0);
    const totalUntungFilter = totalOmsetFilter - totalModalFilter;

    container.innerHTML = `
      <!-- KOP & TABEL KHUSUS CETAK A4 / PDF (Mencakup SELURUH data sesuai filter, bukan cuma halaman aktif) -->
      <div class="print-only">
        <div style="margin-bottom: 12px; border-bottom: 2.5px solid #0f172a; padding-bottom: 8px;">
          <div style="display: flex; justify-content: space-between; align-items: flex-end;">
            <div>
              <div style="font-size: 16pt; font-weight: 800; color: #0f172a; letter-spacing: 1px;">DIJEY CELL</div>
              <div style="font-size: 8.5pt; color: #475569; font-weight: 600;">Point of Sale & Toko Handphone • Laporan Penjualan & Transaksi Keluar</div>
            </div>
            <div style="text-align: right; font-size: 8.5pt; color: #334155;">
              <div style="font-weight: 800; font-size: 10pt; color: #0f172a;">LAPORAN BARANG KELUAR</div>
              <div>Periode: <strong>${labelInfoPeriode}</strong></div>
              <div>Total Terjual: <strong>${totalEntries} Unit</strong> | Laba: <strong>${this.formatRupiah(totalUntungFilter, true)}</strong></div>
              <div>Tanggal Cetak: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
            </div>
          </div>
        </div>

        <table class="data-table" style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="background: #f1f5f9;">
              <th style="width: 5%; text-align: center; border: 1px solid #cbd5e1; padding: 6px;">No.</th>
              <th style="width: 13%; text-align: left; border: 1px solid #cbd5e1; padding: 6px;">Tanggal</th>
              <th style="width: 18%; text-align: left; border: 1px solid #cbd5e1; padding: 6px;">Merek HP</th>
              <th style="width: 22%; text-align: left; border: 1px solid #cbd5e1; padding: 6px;">Tipe HP</th>
              <th style="width: 14%; text-align: right; border: 1px solid #cbd5e1; padding: 6px;">Harga Beli</th>
              <th style="width: 14%; text-align: right; border: 1px solid #cbd5e1; padding: 6px;">Harga Jual</th>
              <th style="width: 14%; text-align: right; border: 1px solid #cbd5e1; padding: 6px;">Keuntungan</th>
            </tr>
          </thead>
          <tbody>
            ${dataList.length > 0 ? dataList.map((item, idx) => {
              const untung = (Number(item.hargaJual) || 0) - (Number(item.hargaBeli) || 0);
              return `
                <tr>
                  <td style="text-align: center; border: 1px solid #cbd5e1; padding: 5px;">${idx + 1}</td>
                  <td style="border: 1px solid #cbd5e1; padding: 5px;">${this.formatTanggalIndo(item.tanggal)}</td>
                  <td style="font-weight: 700; border: 1px solid #cbd5e1; padding: 5px;">${this.escapeHtml(item.merk || '-')}</td>
                  <td style="border: 1px solid #cbd5e1; padding: 5px;">${this.escapeHtml(item.tipe || '-')}</td>
                  <td style="text-align: right; border: 1px solid #cbd5e1; padding: 5px;">${this.formatRupiah(item.hargaBeli, true)}</td>
                  <td style="text-align: right; font-weight: 700; border: 1px solid #cbd5e1; padding: 5px;">${this.formatRupiah(item.hargaJual, true)}</td>
                  <td style="text-align: right; font-weight: 800; color: #15803d; border: 1px solid #cbd5e1; padding: 5px;">+${this.formatRupiah(untung, true)}</td>
                </tr>
              `;
            }).join('') : `
              <tr>
                <td colspan="7" style="text-align: center; padding: 20px; border: 1px solid #cbd5e1;">Tidak ada data barang keluar pada periode ini.</td>
              </tr>
            `}
          </tbody>
          ${dataList.length > 0 ? `
            <tfoot>
              <tr style="background: #f8fafc; font-weight: 800;">
                <td colspan="4" style="text-align: right; padding: 6px; border: 1px solid #cbd5e1;">TOTAL (${totalEntries} UNIT):</td>
                <td style="text-align: right; padding: 6px; border: 1px solid #cbd5e1;">${this.formatRupiah(totalModalFilter, true)}</td>
                <td style="text-align: right; padding: 6px; border: 1px solid #cbd5e1; color: #0284c7;">${this.formatRupiah(totalOmsetFilter, true)}</td>
                <td style="text-align: right; padding: 6px; border: 1px solid #cbd5e1; color: #15803d;">+${this.formatRupiah(totalUntungFilter, true)}</td>
              </tr>
            </tfoot>
          ` : ''}
        </table>
      </div>

      <div class="page-title-box no-print">
        <h1 class="page-title">Laporan Barang Keluar</h1>
        <div class="breadcrumb">
          Laporan Barang Keluar
        </div>
      </div>

      <div class="card-box no-print">
        <div class="card-title-row" style="flex-wrap: wrap; gap: 10px;">
          <div>
            <h2 class="card-heading" style="margin: 0;">Data Barang Keluar</h2>
            <div style="font-size: 11px; color: #64748b; margin-top: 3px;">${labelInfoPeriode}</div>
          </div>
          <button class="btn-primary" onclick="window.print()">
            <i class="fa-solid fa-print"></i> Cetak A4 / PDF
          </button>
        </div>

        <!-- Filter Fleksibel: Per Hari, Per Minggu, Per Bulan, ATAU Rentang Tanggal Bebas -->
        <div class="filter-month-box" style="margin-bottom: 20px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 18px;">
          <div style="display: flex; gap: 8px; margin-bottom: 12px; flex-wrap: wrap;">
            <button type="button" class="btn" style="padding: 6px 14px; font-size: 12px; font-weight: 700; border-radius: 6px; cursor: pointer; border: 1px solid ${this.lapBkFilterMode === 'hari' ? '#0284c7' : '#cbd5e1'}; background: ${this.lapBkFilterMode === 'hari' ? '#0284c7' : '#ffffff'}; color: ${this.lapBkFilterMode === 'hari' ? '#ffffff' : '#475569'};" onclick="App.setLapBkFilterMode('hari')">
              <i class="fa-regular fa-calendar-check" style="margin-right: 4px;"></i> Per Hari
            </button>
            <button type="button" class="btn" style="padding: 6px 14px; font-size: 12px; font-weight: 700; border-radius: 6px; cursor: pointer; border: 1px solid ${this.lapBkFilterMode === 'minggu' ? '#0284c7' : '#cbd5e1'}; background: ${this.lapBkFilterMode === 'minggu' ? '#0284c7' : '#ffffff'}; color: ${this.lapBkFilterMode === 'minggu' ? '#ffffff' : '#475569'};" onclick="App.setLapBkFilterMode('minggu')">
              <i class="fa-solid fa-calendar-week" style="margin-right: 4px;"></i> Per Minggu (7 Hari)
            </button>
            <button type="button" class="btn" style="padding: 6px 14px; font-size: 12px; font-weight: 700; border-radius: 6px; cursor: pointer; border: 1px solid ${this.lapBkFilterMode === 'bulan' ? '#0284c7' : '#cbd5e1'}; background: ${this.lapBkFilterMode === 'bulan' ? '#0284c7' : '#ffffff'}; color: ${this.lapBkFilterMode === 'bulan' ? '#ffffff' : '#475569'};" onclick="App.setLapBkFilterMode('bulan')">
              <i class="fa-regular fa-calendar" style="margin-right: 4px;"></i> Filter Per Bulan
            </button>
            <button type="button" class="btn" style="padding: 6px 14px; font-size: 12px; font-weight: 700; border-radius: 6px; cursor: pointer; border: 1px solid ${this.lapBkFilterMode === 'range' ? '#0284c7' : '#cbd5e1'}; background: ${this.lapBkFilterMode === 'range' ? '#0284c7' : '#ffffff'}; color: ${this.lapBkFilterMode === 'range' ? '#ffffff' : '#475569'};" onclick="App.setLapBkFilterMode('range')">
              <i class="fa-solid fa-calendar-days" style="margin-right: 4px;"></i> Rentang Tanggal Bebas
            </button>
          </div>

          ${this.lapBkFilterMode === 'hari' ? `
            <div style="display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap;">
              <div>
                <label style="font-size: 11.5px; font-weight: 600; color: #334155; display: block; margin-bottom: 4px;">Pilih Tanggal:</label>
                <input type="date" id="lapBkDateDay" class="form-control" style="padding: 5px 10px; border-radius: 6px; border: 1px solid #cbd5e1;" value="${this.lapBkFilterDate}">
              </div>
              <button class="btn-filter" style="padding: 7px 16px; border-radius: 6px;" onclick="App.filterLapBkDay()">
                <i class="fa-solid fa-filter"></i> Terapkan
              </button>
              <button type="button" class="btn" style="padding: 7px 14px; border-radius: 6px; background: #e2e8f0; color: #334155; font-size: 12px; font-weight: 600;" onclick="App.setLapBkToday()">
                Hari Ini
              </button>
            </div>
          ` : ''}

          ${this.lapBkFilterMode === 'minggu' ? `
            <div style="display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap;">
              <div>
                <label style="font-size: 11.5px; font-weight: 600; color: #334155; display: block; margin-bottom: 4px;">Sampai Tanggal (Mundur 7 Hari):</label>
                <input type="date" id="lapBkDateWeek" class="form-control" style="padding: 5px 10px; border-radius: 6px; border: 1px solid #cbd5e1;" value="${this.lapBkFilterDate}">
              </div>
              <button class="btn-filter" style="padding: 7px 16px; border-radius: 6px;" onclick="App.filterLapBkWeek()">
                <i class="fa-solid fa-filter"></i> Terapkan
              </button>
              <button type="button" class="btn" style="padding: 7px 14px; border-radius: 6px; background: #e2e8f0; color: #334155; font-size: 12px; font-weight: 600;" onclick="App.setLapBkThisWeek()">
                7 Hari Terakhir
              </button>
            </div>
          ` : ''}

          ${this.lapBkFilterMode === 'bulan' ? `
            <div class="filter-month-row" style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
              <span class="filter-month-label" style="font-size: 12.5px; font-weight: 600; color: #334155;">Pilih Bulan:</span>
              <select class="filter-month-select" id="lapBkMonthSelect" style="min-width: 200px; padding: 6px 10px; border-radius: 6px; border: 1px solid #cbd5e1;">
                ${this.getMonthOptions(this.lapBkFilterMonth, list)}
              </select>
              <button class="btn-filter" style="padding: 6px 14px; border-radius: 6px;" onclick="App.filterLapBkMonth()">
                <i class="fa-solid fa-filter"></i> Terapkan
              </button>
            </div>
          ` : ''}

          ${this.lapBkFilterMode === 'range' ? `
            <div style="display: flex; align-items: flex-end; gap: 12px; flex-wrap: wrap;">
              <div>
                <label style="font-size: 11.5px; font-weight: 600; color: #334155; display: block; margin-bottom: 4px;">Dari Tanggal:</label>
                <input type="date" id="lapBkDateStart" class="form-control" style="padding: 5px 10px; border-radius: 6px; border: 1px solid #cbd5e1;" value="${this.lapBkDateStart}">
              </div>
              <div>
                <label style="font-size: 11.5px; font-weight: 600; color: #334155; display: block; margin-bottom: 4px;">Sampai Tanggal:</label>
                <input type="date" id="lapBkDateEnd" class="form-control" style="padding: 5px 10px; border-radius: 6px; border: 1px solid #cbd5e1;" value="${this.lapBkDateEnd}">
              </div>
              <button class="btn-filter" style="padding: 7px 16px; border-radius: 6px;" onclick="App.filterLapBkDateRange()">
                <i class="fa-solid fa-filter"></i> Terapkan Rentang
              </button>
            </div>
          ` : ''}
        </div>

        <div class="table-controls">
          <div class="entries-select">
            <span>Show</span>
            <select id="lapBkEntriesSelect" onchange="App.handleLapBkPageSize(this.value)">
              <option value="10" ${this.lapBkPageSize === 10 ? 'selected' : ''}>10</option>
              <option value="25" ${this.lapBkPageSize === 25 ? 'selected' : ''}>25</option>
              <option value="50" ${this.lapBkPageSize === 50 ? 'selected' : ''}>50</option>
            </select>
            <span>entries</span>
          </div>
          <div class="search-box">
            <span>Search:</span>
            <input type="text" id="lapBkSearchInput" value="${this.lapBkSearchTerm}" onkeyup="App.handleLapBkSearch(this.value)" placeholder="">
          </div>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th class="col-num">#</th>
                <th>Tanggal Keluar</th>
                <th>Pegawai / Kasir</th>
                <th>Merk HP</th>
                <th>Tipe HP</th>
                <th>Harga Beli</th>
                <th>Harga Jual</th>
                <th>Keterangan</th>
              </tr>
            </thead>
            <tbody>
              ${paginated.length > 0 ? paginated.map((item, idx) => `
                <tr>
                  <td class="col-num">${startIndex + idx + 1}</td>
                  <td>${this.formatTanggalIndo(item.tanggal)}</td>
                  <td><span style="font-weight:700; color:#0284c7;"><i class="fa-solid fa-user-tag" style="font-size:11px;"></i> ${this.escapeHtml(item.kasir || 'Kasir Toko')}</span></td>
                  <td><strong>${this.escapeHtml(item.merk)}</strong></td>
                  <td>${this.escapeHtml(item.tipe)}</td>
                  <td>${this.formatRupiah(item.hargaBeli, true)}</td>
                  <td><strong>${this.formatRupiah(item.hargaJual, true)}</strong></td>
                  <td>${this.escapeHtml(item.keterangan || '-')}</td>
                </tr>
              `).join('') : `
                <tr>
                  <td colspan="8" style="text-align: center; padding: 20px; color: #94a3b8;">
                    Tidak ada data pada periode ini.
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>

        <div class="table-footer">
          <div>
            Showing ${totalEntries === 0 ? 0 : startIndex + 1} to ${endIndex} of ${totalEntries} entries
          </div>
          <ul class="pagination">
            <li class="page-item ${this.lapBkPageNumber <= 1 ? 'disabled' : ''}">
              <button class="page-btn" ${this.lapBkPageNumber <= 1 ? 'disabled' : ''} onclick="App.changeLapBkPage(${this.lapBkPageNumber - 1})">Previous</button>
            </li>
            ${Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map(page => `
              <li class="page-item ${page === this.lapBkPageNumber ? 'active' : ''}">
                <button class="page-btn" onclick="App.changeLapBkPage(${page})">${page}</button>
              </li>
            `).join('')}
            ${totalPages > 5 ? `<li class="page-item"><span class="page-btn" style="border:none;">...</span></li><li class="page-item ${totalPages === this.lapBkPageNumber ? 'active' : ''}"><button class="page-btn" onclick="App.changeLapBkPage(${totalPages})">${totalPages}</button></li>` : ''}
            <li class="page-item ${this.lapBkPageNumber >= totalPages ? 'disabled' : ''}">
              <button class="page-btn" ${this.lapBkPageNumber >= totalPages ? 'disabled' : ''} onclick="App.changeLapBkPage(${this.lapBkPageNumber + 1})">Next</button>
            </li>
          </ul>
        </div>
      </div>
    `;
  },

  setLapBkFilterMode(mode) {
    this.lapBkFilterMode = mode;
    this.lapBkPageNumber = 1;
    this.render();
  },

  setLapBkToday() {
    this.lapBkFilterDate = new Date().toISOString().split('T')[0];
    this.lapBkPageNumber = 1;
    this.render();
    this.showToast(`Filter hari ini diterapkan: ${this.formatTanggalIndo(this.lapBkFilterDate)}`, "success");
  },

  filterLapBkDay() {
    const el = document.getElementById('lapBkDateDay');
    if (el && el.value) {
      this.lapBkFilterDate = el.value;
      this.lapBkPageNumber = 1;
      this.render();
      this.showToast(`Filter hari diterapkan: ${this.formatTanggalIndo(el.value)}`, "success");
    }
  },

  setLapBkThisWeek() {
    this.lapBkFilterDate = new Date().toISOString().split('T')[0];
    this.lapBkPageNumber = 1;
    this.render();
    this.showToast("Filter 7 hari terakhir diterapkan.", "success");
  },

  filterLapBkWeek() {
    const el = document.getElementById('lapBkDateWeek');
    if (el && el.value) {
      this.lapBkFilterDate = el.value;
      this.lapBkPageNumber = 1;
      this.render();
      this.showToast("Filter 7 hari diterapkan.", "success");
    }
  },

  filterLapBkDateRange() {
    const s = document.getElementById('lapBkDateStart');
    const e = document.getElementById('lapBkDateEnd');
    if (s && e) {
      if (s.value > e.value) {
        this.showToast("Tanggal awal tidak boleh lebih besar dari tanggal akhir!", "danger");
        return;
      }
      this.lapBkDateStart = s.value;
      this.lapBkDateEnd = e.value;
      this.lapBkPageNumber = 1;
      this.render();
      this.showToast(`Filter rentang diterapkan: ${this.formatTanggalIndo(s.value)} s/d ${this.formatTanggalIndo(e.value)}`, "success");
    }
  },

  filterLapBkMonth() {
    const sel = document.getElementById('lapBkMonthSelect');
    if (sel) {
      this.lapBkFilterMonth = sel.value;
      this.lapBkPageNumber = 1;
      this.render();
      this.showToast(`Laporan difilter: ${sel.options[sel.selectedIndex].text}`, "success");
    }
  },

  handleLapBkSearch(q) {
    this.lapBkSearchTerm = q;
    this.lapBkPageNumber = 1;
    this.renderLaporanBarangKeluar(document.getElementById('appContent'));
    const input = document.getElementById('lapBkSearchInput');
    if (input) {
      input.focus();
      input.setSelectionRange(q.length, q.length);
    }
  },

  handleLapBkPageSize(val) {
    this.lapBkPageSize = Number(val);
    this.lapBkPageNumber = 1;
    this.render();
  },

  changeLapBkPage(page) {
    this.lapBkPageNumber = page;
    this.render();
  },

  // --------------------------------------------------------------------------
  // LAPORAN TRANSAKSI (Filter Hari, Minggu, Bulan, Tahun, & Custom Tanggal)
  // --------------------------------------------------------------------------
  renderLaporanTransaksi(container) {
    const allBk = DB.getBarangKeluar().filter(item => item.status !== 'Dibatalkan');
    const allServis = DB.getServis().filter(item => item.status === 'Selesai');

    const todayStr = new Date().toISOString().split('T')[0];
    let labelPeriode = '';

    // Hitung tanggal awal & akhir sesuai tipe filter
    let startDate = this.lapTrxDateStart;
    let endDate = this.lapTrxDateEnd;

    if (this.lapTrxFilterType === 'hari') {
      startDate = this.lapTrxDateStart || todayStr;
      endDate = startDate;
      labelPeriode = `Hari Ini (${this.formatTanggalIndo(startDate)})`;
    } else if (this.lapTrxFilterType === 'minggu') {
      // 7 hari terakhir dari tanggal acuan
      const d = new Date(this.lapTrxDateStart || todayStr);
      const endD = new Date(d);
      const startD = new Date(d);
      startD.setDate(d.getDate() - 6);
      startDate = startD.toISOString().split('T')[0];
      endDate = endD.toISOString().split('T')[0];
      labelPeriode = `1 Minggu (${this.formatTanggalIndo(startDate)} s/d ${this.formatTanggalIndo(endDate)})`;
    } else if (this.lapTrxFilterType === 'bulan') {
      const monthVal = this.lapTrxMonth || '2026-11';
      startDate = `${monthVal}-01`;
      endDate = `${monthVal}-31`;
      labelPeriode = `Bulan ${monthVal}`;
    } else if (this.lapTrxFilterType === 'tahun') {
      const yearVal = this.lapTrxYear || '2026';
      startDate = `${yearVal}-01-01`;
      endDate = `${yearVal}-12-31`;
      labelPeriode = `Tahun ${yearVal}`;
    } else if (this.lapTrxFilterType === 'custom') {
      labelPeriode = `Periode ${this.formatTanggalIndo(startDate)} s/d ${this.formatTanggalIndo(endDate)}`;
    }

    // Filter data penjualan HP berdasarkan rentang tanggal
    const filteredBk = allBk.filter(item => {
      if (!item.tanggal) return false;
      return item.tanggal >= startDate && item.tanggal <= endDate;
    });

    // Filter data jasa servis selesai berdasarkan rentang tanggal
    const filteredServis = allServis.filter(item => {
      const tgl = item.tanggalSelesai || item.tanggalMasuk;
      if (!tgl) return false;
      return tgl >= startDate && tgl <= endDate;
    });

    // Kalkulasi Total Penjualan HP
    const omsetJual = filteredBk.reduce((sum, item) => sum + (Number(item.hargaJual) || 0), 0);
    const modalJual = filteredBk.reduce((sum, item) => sum + (Number(item.hargaBeli) || 0), 0);
    const labaJual = omsetJual - modalJual;

    // Kalkulasi Total Jasa Servis
    const omsetServis = filteredServis.reduce((sum, item) => sum + (Number(item.totalBiaya) || 0), 0);
    const modalServis = filteredServis.reduce((sum, item) => sum + (Number(item.biayaPart) || 0), 0);
    const labaServis = omsetServis - modalServis;

    // Total Gabungan Keseluruhan Toko
    const grandOmset = omsetJual + omsetServis;
    const grandModal = modalJual + modalServis;
    const grandLaba = labaJual + labaServis;

    container.innerHTML = `
      <div class="page-title-box">
        <h1 class="page-title">Laporan Transaksi</h1>
        <div class="breadcrumb">
          <a href="#" onclick="App.navigateTo('dashboard')">Dashboard</a> / Laporan Transaksi
        </div>
      </div>

      <div class="card-box">
        <!-- FORM FILTER FLEKSIBEL (HARI, MINGGU, BULAN, TAHUN, DAN RENTANG TANGGAL) -->
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 18px; border-radius: 8px; margin-bottom: 24px;">
          <h3 style="font-size: 14px; font-weight: 700; color: #1e293b; margin-bottom: 14px;">
            <i class="fa-solid fa-calendar-days" style="color: #3b82f6; margin-right: 6px;"></i> Filter Periode Transaksi
          </h3>

          <!-- Pilihan Tipe Filter Tab/Radio -->
          <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px;">
            <button type="button" class="btn-${this.lapTrxFilterType === 'hari' ? 'primary' : 'outline-back'}" style="padding: 6px 14px; font-size: 12.5px;" onclick="App.setTrxFilterType('hari')">
              Per Hari
            </button>
            <button type="button" class="btn-${this.lapTrxFilterType === 'minggu' ? 'primary' : 'outline-back'}" style="padding: 6px 14px; font-size: 12.5px;" onclick="App.setTrxFilterType('minggu')">
              Per Minggu (7 Hari)
            </button>
            <button type="button" class="btn-${this.lapTrxFilterType === 'bulan' ? 'primary' : 'outline-back'}" style="padding: 6px 14px; font-size: 12.5px;" onclick="App.setTrxFilterType('bulan')">
              Per Bulan
            </button>
            <button type="button" class="btn-${this.lapTrxFilterType === 'tahun' ? 'primary' : 'outline-back'}" style="padding: 6px 14px; font-size: 12.5px;" onclick="App.setTrxFilterType('tahun')">
              Per Tahun
            </button>
            <button type="button" class="btn-${this.lapTrxFilterType === 'custom' ? 'primary' : 'outline-back'}" style="padding: 6px 14px; font-size: 12.5px;" onclick="App.setTrxFilterType('custom')">
              <i class="fa-solid fa-sliders"></i> Atur Tanggal Custom
            </button>
          </div>

          <!-- Dynamic Input Controls based on Filter Type -->
          <div style="display: flex; gap: 14px; align-items: flex-end; flex-wrap: wrap;">
            ${this.lapTrxFilterType === 'hari' ? `
              <div class="form-group" style="margin-bottom: 0; min-width: 200px;">
                <label style="font-size: 12px; font-weight: 600;">Pilih Tanggal:</label>
                <input type="date" id="inputTrxHari" class="form-control" value="${this.lapTrxDateStart}">
              </div>
            ` : ''}

            ${this.lapTrxFilterType === 'minggu' ? `
              <div class="form-group" style="margin-bottom: 0; min-width: 200px;">
                <label style="font-size: 12px; font-weight: 600;">Sampai Dengan Tanggal:</label>
                <input type="date" id="inputTrxMinggu" class="form-control" value="${this.lapTrxDateStart}">
                <small style="color: #64748b;">(Sistem menghitung mundur 7 hari)</small>
              </div>
            ` : ''}

            ${this.lapTrxFilterType === 'bulan' ? `
              <div class="form-group" style="margin-bottom: 0; min-width: 220px;">
                <label style="font-size: 12px; font-weight: 600;">Pilih Bulan:</label>
                <select id="selectTrxBulan" class="form-control">
                  ${this.getMonthOptions(this.lapTrxMonth, [...allBk, ...allServis])}
                </select>
              </div>
            ` : ''}

            ${this.lapTrxFilterType === 'tahun' ? `
              <div class="form-group" style="margin-bottom: 0; min-width: 200px;">
                <label style="font-size: 12px; font-weight: 600;">Pilih Tahun:</label>
                <select id="selectTrxTahun" class="form-control">
                  <option value="2026" ${this.lapTrxYear === '2026' ? 'selected' : ''}>Tahun 2026</option>
                  <option value="2025" ${this.lapTrxYear === '2025' ? 'selected' : ''}>Tahun 2025</option>
                  <option value="2024" ${this.lapTrxYear === '2024' ? 'selected' : ''}>Tahun 2024</option>
                </select>
              </div>
            ` : ''}

            ${this.lapTrxFilterType === 'custom' ? `
              <div class="form-group" style="margin-bottom: 0;">
                <label style="font-size: 12px; font-weight: 600;">Dari Tanggal:</label>
                <input type="date" id="inputTrxStart" class="form-control" value="${this.lapTrxDateStart}">
              </div>
              <div class="form-group" style="margin-bottom: 0;">
                <label style="font-size: 12px; font-weight: 600;">Sampai Tanggal:</label>
                <input type="date" id="inputTrxEnd" class="form-control" value="${this.lapTrxDateEnd}">
              </div>
            ` : ''}

            <div style="display: flex; gap: 8px;">
              <button class="btn-cyan" onclick="App.applyTrxFilter()">
                <i class="fa-solid fa-filter"></i> Terapkan Filter
              </button>
              <button class="btn-primary" onclick="window.print()">
                <i class="fa-solid fa-print"></i> Cetak Laporan
              </button>
            </div>
          </div>
        </div>

        <!-- 3 KARTU SUMMARY KEUANGAN TRANSAKSI -->
        <h3 style="font-size: 15px; font-weight: 700; color: #1e293b; margin-bottom: 14px;">
          Ringkasan Keuangan Transaksi (${labelPeriode})
        </h3>

        <div class="stats-grid" style="margin-bottom: 24px;">
          <div class="stat-card">
            <div class="stat-header">Total Penjualan & Servis</div>
            <div class="stat-body">
              <div class="stat-icon-box" style="background-color: #2ed573;">
                <i class="fa-solid fa-cart-shopping"></i>
              </div>
              <div class="stat-info">
                <div class="stat-label">Omset Kotor</div>
                <div class="stat-value">${this.formatRupiah(grandOmset, true)}</div>
              </div>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-header">Total Modal (Unit + Part)</div>
            <div class="stat-body">
              <div class="stat-icon-box" style="background-color: #ff9800;">
                <i class="fa-solid fa-boxes-packing"></i>
              </div>
              <div class="stat-info">
                <div class="stat-label">Biaya Modal Toko</div>
                <div class="stat-value">${this.formatRupiah(grandModal, true)}</div>
              </div>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-header">Estimasi Laba Bersih</div>
            <div class="stat-body">
              <div class="stat-icon-box" style="background-color: var(--primary-color);">
                <i class="fa-solid fa-chart-line"></i>
              </div>
              <div class="stat-info">
                <div class="stat-label">Keuntungan Bersih</div>
                <div class="stat-value" style="color: #16a34a;">${this.formatRupiah(grandLaba, true)}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- REKAP HASIL: JUAL HP VS SERVIS DALAM PERIODE INI -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; margin-bottom: 24px;">
          <div style="background: #f8fafc; border-left: 4px solid #3b82f6; padding: 14px; border-radius: 6px;">
            <div style="font-weight: 700; color: #1e293b; font-size: 13px; margin-bottom: 6px;">
              <i class="fa-solid fa-mobile-screen" style="color: #3b82f6;"></i> Penjualan HP (${filteredBk.length} unit)
            </div>
            <div style="display:flex; justify-content:space-between; font-size: 12.5px; color:#64748b; margin-bottom: 4px;">
              <span>Omset Jual:</span>
              <strong style="color:#0f172a;">${this.formatRupiah(omsetJual)}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; font-size: 12.5px; color:#16a34a; font-weight:700;">
              <span>Laba Jual HP:</span>
              <span>${this.formatRupiah(labaJual)}</span>
            </div>
          </div>

          <div style="background: #f8fafc; border-left: 4px solid #10b981; padding: 14px; border-radius: 6px;">
            <div style="font-weight: 700; color: #1e293b; font-size: 13px; margin-bottom: 6px;">
              <i class="fa-solid fa-screwdriver-wrench" style="color: #10b981;"></i> Jasa Servis Selesai (${filteredServis.length} servis)
            </div>
            <div style="display:flex; justify-content:space-between; font-size: 12.5px; color:#64748b; margin-bottom: 4px;">
              <span>Omset Servis:</span>
              <strong style="color:#0f172a;">${this.formatRupiah(omsetServis)}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; font-size: 12.5px; color:#16a34a; font-weight:700;">
              <span>Laba Jasa Servis:</span>
              <span>${this.formatRupiah(labaServis)}</span>
            </div>
          </div>
        </div>

        <!-- TABEL RINCIAN TRANSAKSI (PENJUALAN HP & SERVIS) -->
        <h3 style="font-size: 14px; font-weight: 700; color: #1e293b; margin-bottom: 12px;">
          Rincian Transaksi (${labelPeriode})
        </h3>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th class="col-num">#</th>
                <th>Tanggal</th>
                <th>Kategori</th>
                <th>Item / Keterangan</th>
                <th>Pegawai / Kasir</th>
                <th>Metode Bayar</th>
                <th>Harga Modal</th>
                <th>Harga Jual / Biaya</th>
                <th>Keuntungan (Laba)</th>
              </tr>
            </thead>
            <tbody>
              <!-- Transaksi Penjualan HP -->
              ${filteredBk.map((item, idx) => {
                const untung = (Number(item.hargaJual) || 0) - (Number(item.hargaBeli) || 0);
                return `
                  <tr>
                    <td class="col-num">${idx + 1}</td>
                    <td>${this.formatTanggalIndo(item.tanggal)}</td>
                    <td><span class="badge" style="background:#dbeafe; color:#1d4ed8;">Jual HP</span></td>
                    <td><strong>${this.escapeHtml(item.merk)} ${this.escapeHtml(item.tipe)}</strong> <small style="color:#64748b;">(${this.escapeHtml(item.keterangan || '-')})</small></td>
                    <td>
                      <span style="font-weight: 700; color: #0284c7;">
                        <i class="fa-solid fa-user-tag" style="font-size:11px; margin-right:4px;"></i> ${this.escapeHtml(item.kasir || 'Kasir Toko')}
                      </span>
                    </td>
                    <td><span class="badge" style="background:#f1f5f9; color:#475569;">${this.escapeHtml(item.metode || 'Cash')}</span></td>
                    <td>${this.formatRupiah(item.hargaBeli, true)}</td>
                    <td><strong>${this.formatRupiah(item.hargaJual, true)}</strong></td>
                    <td style="color: #16a34a; font-weight: 700;">+ ${this.formatRupiah(untung, true)}</td>
                  </tr>
                `;
              }).join('')}

              <!-- Transaksi Servis Selesai -->
              ${filteredServis.map((item, idx) => {
                const untung = (Number(item.totalBiaya) || 0) - (Number(item.biayaPart) || 0);
                return `
                  <tr>
                    <td class="col-num">${filteredBk.length + idx + 1}</td>
                    <td>${this.formatTanggalIndo(item.tanggalSelesai || item.tanggalMasuk)}</td>
                    <td><span class="badge" style="background:#d1fae5; color:#047857;">Jasa Servis</span></td>
                    <td><strong>${this.escapeHtml(item.tipeHp)}</strong> <small style="color:#64748b;">(Nota: ${this.escapeHtml(item.noNota)} - ${this.escapeHtml(item.kerusakan)})</small></td>
                    <td>
                      <span style="font-weight: 700; color: #10b981;">
                        <i class="fa-solid fa-wrench" style="font-size:11px; margin-right:4px;"></i> Teknisi / ${this.escapeHtml(item.teknisi || 'Pegawai')}
                      </span>
                    </td>
                    <td><span class="badge" style="background:#f1f5f9; color:#475569;">${this.escapeHtml(item.metode || 'Cash')}</span></td>
                    <td>${this.formatRupiah(item.biayaPart, true)}</td>
                    <td><strong>${this.formatRupiah(item.totalBiaya, true)}</strong></td>
                    <td style="color: #16a34a; font-weight: 700;">+ ${this.formatRupiah(untung, true)}</td>
                  </tr>
                `;
              }).join('')}

              ${(filteredBk.length === 0 && filteredServis.length === 0) ? `
                <tr>
                  <td colspan="9" style="text-align: center; padding: 25px; color: #94a3b8;">
                    Tidak ada transaksi penjualan atau servis yang ditemukan pada periode ${labelPeriode}.
                  </td>
                </tr>
              ` : ''}
            </tbody>
            <tfoot>
              <tr style="background: #f8fafc; font-weight: 700; border-top: 2px solid #cbd5e1;">
                <td colspan="6" style="text-align: right; padding-right: 14px;">TOTAL KESELURUHAN:</td>
                <td style="color: #ff9800;">${this.formatRupiah(grandModal, true)}</td>
                <td style="color: #2ed573;">${this.formatRupiah(grandOmset, true)}</td>
                <td style="color: #16a34a; font-size: 14px;">+ ${this.formatRupiah(grandLaba, true)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    `;
  },

  setTrxFilterType(type) {
    this.lapTrxFilterType = type;
    this.render();
  },

  applyTrxFilter() {
    if (this.lapTrxFilterType === 'hari') {
      const el = document.getElementById('inputTrxHari');
      if (el) this.lapTrxDateStart = el.value;
    } else if (this.lapTrxFilterType === 'minggu') {
      const el = document.getElementById('inputTrxMinggu');
      if (el) this.lapTrxDateStart = el.value;
    } else if (this.lapTrxFilterType === 'bulan') {
      const el = document.getElementById('selectTrxBulan');
      if (el) this.lapTrxMonth = el.value;
    } else if (this.lapTrxFilterType === 'tahun') {
      const el = document.getElementById('selectTrxTahun');
      if (el) this.lapTrxYear = el.value;
    } else if (this.lapTrxFilterType === 'custom') {
      const startEl = document.getElementById('inputTrxStart');
      const endEl = document.getElementById('inputTrxEnd');
      if (startEl && endEl) {
        this.lapTrxDateStart = startEl.value;
        this.lapTrxDateEnd = endEl.value;
      }
    }

    this.render();
    this.showToast("Filter laporan transaksi berhasil diperbarui!", "success");
  },

  filterLapTrx() {
    this.applyTrxFilter();
  },

  // --------------------------------------------------------------------------
  // MODUL JASA SERVIS (Screenshot POS Style)
  // --------------------------------------------------------------------------
  renderServis(container, isAll = false) {
    const allServis = DB.getServis();
    const isAuthorized = this.canEdit();
    const servisSummary = DB.getServisSummary(isAll ? null : this.servisFilterMonth);

    let filtered = allServis;
    if (!isAll && this.servisFilterMonth) {
      filtered = filtered.filter(item => item.tanggalMasuk && item.tanggalMasuk.startsWith(this.servisFilterMonth));
    }

    if (this.servisSearchTerm) {
      const q = this.servisSearchTerm.toLowerCase();
      filtered = filtered.filter(item => {
        return (
          (item.noNota && item.noNota.toLowerCase().includes(q)) ||
          (item.pelanggan && item.pelanggan.toLowerCase().includes(q)) ||
          (item.noHp && item.noHp.toLowerCase().includes(q)) ||
          (item.tipeHp && item.tipeHp.toLowerCase().includes(q)) ||
          (item.kerusakan && item.kerusakan.toLowerCase().includes(q)) ||
          (item.status && item.status.toLowerCase().includes(q))
        );
      });
    }

    const totalEntries = filtered.length;
    const startIndex = (this.servisPageNumber - 1) * this.servisPageSize;
    const paginated = filtered.slice(startIndex, startIndex + this.servisPageSize);
    const endIndex = Math.min(startIndex + this.servisPageSize, totalEntries);
    const totalPages = Math.ceil(totalEntries / this.servisPageSize) || 1;

    container.innerHTML = `
      <div class="page-title-box">
        <h1 class="page-title">${isAll ? 'Servis All' : 'Data Servis'}</h1>
        <div class="breadcrumb">
          <a href="#" onclick="App.navigateTo('dashboard')">Dashboard</a> / ${isAll ? 'Servis All' : 'Data Servis'}
        </div>
      </div>

      <div class="card-box">
        <div class="card-title-row">
          <h2 class="card-heading">${isAll ? 'Semua Riwayat Servis' : 'Data Jasa Servis Handphone'}</h2>
          <button class="btn-cyan" onclick="App.navigateTo('tambah-servis')">
            <i class="fa-solid fa-plus"></i> Terima Servis Baru
          </button>
        </div>

        <!-- REKAP HASIL SERVIS KONTENER -->
        <div class="sub-meta-stats" style="margin-bottom: 16px;">
          <div class="meta-line">
            <span>Total Pendapatan Servis</span>
            <span>:</span>
            <span class="meta-val" style="color: #2563eb;">${this.formatRupiah(servisSummary.totalPendapatanServis, true)}</span>
          </div>
          <div class="meta-line">
            <span>Total Modal Sparepart</span>
            <span>:</span>
            <span class="meta-val" style="color: #dc2626;">${this.formatRupiah(servisSummary.totalModalPart, true)}</span>
          </div>
          <div class="meta-line">
            <span>Laba Bersih Jasa Servis</span>
            <span>:</span>
            <span class="meta-val" style="color: #16a34a; font-weight: 700;">${this.formatRupiah(servisSummary.labaServis, true)}</span>
          </div>
          <div class="meta-line">
            <span>Status</span>
            <span>:</span>
            <span class="meta-val">${servisSummary.selesaiCount} Selesai / ${servisSummary.prosesCount} Dikerjakan</span>
          </div>
        </div>

        ${!isAll ? `
          <div class="filter-row">
            <span class="filter-label">Pilih Bulan:</span>
            <select id="servisMonthSelect" class="filter-select">
              ${this.getMonthOptions(this.servisFilterMonth, allServis)}
            </select>
            <button class="btn-secondary" onclick="App.filterServis()">
              Filter
            </button>
          </div>
        ` : ''}

        <div class="table-controls">
          <div class="entries-select">
            <span>Show</span>
            <select id="servisEntriesSelect" onchange="App.handleServisPageSize(this.value)">
              <option value="10" ${this.servisPageSize === 10 ? 'selected' : ''}>10</option>
              <option value="25" ${this.servisPageSize === 25 ? 'selected' : ''}>25</option>
              <option value="50" ${this.servisPageSize === 50 ? 'selected' : ''}>50</option>
            </select>
            <span>entries</span>
          </div>
          <div class="search-box">
            <span>Search:</span>
            <input type="text" id="servisSearchInput" value="${this.servisSearchTerm}" onkeyup="App.handleServisSearch(this.value)" placeholder="Cari nota, pelanggan, tipe...">
          </div>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th class="col-num">#</th>
                <th>No. Nota</th>
                <th>Tanggal</th>
                <th>Pelanggan</th>
                <th>Unit HP</th>
                <th>Kerusakan</th>
                <th>Total Biaya</th>
                <th>Status</th>
                <th class="col-action" style="text-align: center;">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${paginated.length > 0 ? paginated.map((item, idx) => `
                <tr>
                  <td class="col-num">${startIndex + idx + 1}</td>
                  <td><strong>${this.escapeHtml(item.noNota || '-')}</strong></td>
                  <td>${this.formatTanggalIndo(item.tanggalMasuk)}</td>
                  <td>
                    <div><strong>${this.escapeHtml(item.pelanggan)}</strong></div>
                    <small style="color: #64748b;">${this.escapeHtml(item.noHp || '-')}</small>
                  </td>
                  <td>${this.escapeHtml(item.tipeHp)}</td>
                  <td>${this.escapeHtml(item.kerusakan)}</td>
                  <td>
                    <strong>${this.formatRupiah(item.totalBiaya, true)}</strong>
                    <div style="font-size: 11px; color: #64748b;">(Jasa: ${this.formatRupiah(item.biayaJasa, false)}, Part: ${this.formatRupiah(item.biayaPart, false)})</div>
                  </td>
                  <td>
                    <span class="badge badge-${item.status === 'Selesai' ? 'success' : (item.status === 'Batal' ? 'danger' : 'warning')}">
                      ${this.escapeHtml(item.status)}
                    </span>
                    ${item.status !== 'Selesai' && item.status !== 'Batal' ? `
                      <button class="btn-success" style="padding: 2px 6px; font-size: 11px; margin-top: 4px; display: block;" onclick="App.quickBayarServis(${item.id})">
                        <i class="fa-solid fa-check"></i> Selesai & Bayar
                      </button>
                    ` : ''}
                  </td>
                  <td class="col-action" style="text-align: center;">
                    <div class="action-buttons">
                      <button class="btn-cyan" title="Cetak Nota Dokumen" onclick="App.cetakNotaServis(${item.id}, false)">
                        <i class="fa-solid fa-print"></i> Nota
                      </button>
                      <button class="btn-cyan" style="background:#475569;" title="Cetak Struk Thermal Kasir (58mm)" onclick="App.cetakNotaServis(${item.id}, true)">
                        <i class="fa-solid fa-receipt"></i> Struk
                      </button>
                      <button class="btn-cyan" onclick="App.editServis(${item.id})">
                        <i class="fa-regular fa-pen-to-square"></i> Edit
                      </button>
                      ${isAuthorized ? `
                        <button class="btn-danger" onclick="App.deleteServis(${item.id})">
                          <i class="fa-solid fa-trash-can"></i> Delete
                        </button>
                      ` : ''}
                    </div>
                  </td>
                </tr>
              `).join('') : `
                <tr>
                  <td colspan="9" style="text-align: center; padding: 24px; color: #94a3b8;">
                    Belum ada data servis yang tercatat.
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>

        <div class="table-footer">
          <div>
            Showing ${totalEntries === 0 ? 0 : startIndex + 1} to ${endIndex} of ${totalEntries} entries
          </div>
          <ul class="pagination">
            <li class="page-item ${this.servisPageNumber <= 1 ? 'disabled' : ''}">
              <button class="page-btn" ${this.servisPageNumber <= 1 ? 'disabled' : ''} onclick="App.changeServisPage(${this.servisPageNumber - 1})">Previous</button>
            </li>
            ${Array.from({ length: totalPages }, (_, i) => i + 1).map(page => `
              <li class="page-item ${page === this.servisPageNumber ? 'active' : ''}">
                <button class="page-btn" onclick="App.changeServisPage(${page})">${page}</button>
              </li>
            `).join('')}
            <li class="page-item ${this.servisPageNumber >= totalPages ? 'disabled' : ''}">
              <button class="page-btn" ${this.servisPageNumber >= totalPages ? 'disabled' : ''} onclick="App.changeServisPage(${this.servisPageNumber + 1})">Next</button>
            </li>
          </ul>
        </div>
      </div>
    `;
  },

  filterServis() {
    const sel = document.getElementById('servisMonthSelect');
    if (sel) {
      this.servisFilterMonth = sel.value;
      this.servisPageNumber = 1;
      this.render();
      this.showToast(`Data Servis dimuat untuk: ${sel.options[sel.selectedIndex].text}`, "success");
    }
  },

  handleServisSearch(val) {
    this.servisSearchTerm = val;
    this.servisPageNumber = 1;
    this.render();
    const input = document.getElementById('servisSearchInput');
    if (input) {
      input.focus();
      input.setSelectionRange(val.length, val.length);
    }
  },

  handleServisPageSize(val) {
    this.servisPageSize = Number(val);
    this.servisPageNumber = 1;
    this.render();
  },

  changeServisPage(newPage) {
    this.servisPageNumber = newPage;
    this.render();
  },

  quickBayarServis(id) {
    let list = DB.getServis();
    const idx = list.findIndex(s => s.id === id);
    if (idx === -1) return;

    const item = list[idx];
    this.pendingServisBayarId = id;

    const modal = document.getElementById('paymentModal');
    const info = document.getElementById('paymentModalInfo');
    if (modal && info) {
      info.innerHTML = `
        Tandai servis <strong>${item.noNota}</strong> (${item.tipeHp} - ${item.pelanggan}) sebagai <strong>SELESAI & LUNAS</strong>.<br>
        Total Tagihan: <span style="color:#2563eb; font-weight:700; font-size:16px;">${this.formatRupiah(item.totalBiaya)}</span><br>
        <span style="font-size:12px; color:#64748b;">Silakan pilih metode yang digunakan pelanggan:</span>
      `;
      modal.classList.add('active');
    }
  },

  confirmBayarServisModal(metodeNama) {
    const modal = document.getElementById('paymentModal');
    if (modal) modal.classList.remove('active');

    const id = this.pendingServisBayarId;
    if (!id) return;

    let list = DB.getServis();
    const idx = list.findIndex(s => s.id === id);
    if (idx === -1) return;

    const item = list[idx];
    list[idx].status = 'Selesai';
    list[idx].metode = metodeNama;
    list[idx].tanggalSelesai = new Date().toISOString().split('T')[0];
    DB.saveServis(list);
    this.recordServisToCash(list[idx]);
    this.showToast(`Servis ${item.noNota} SELESAI! Pembayaran via ${metodeNama} berhasil dicatat di kas.`, "success");
    this.pendingServisBayarId = null;
    this.render();
  },

  editServis(id) {
    this.navigateTo('edit-servis', { servisId: id });
  },

  deleteServis(id, noNota) {
    let list = DB.getServis();
    const found = list.find(s => s.id === id);
    const notaLabel = noNota || (found ? found.noNota : 'ini');
    this.showConfirmModal("Konfirmasi Hapus Servis", `Apakah Anda yakin ingin menghapus data servis "${this.escapeHtml(notaLabel)}"?`, () => {
      list = list.filter(s => s.id !== id);
      DB.saveServis(list);
      this.showToast(`Data servis "${notaLabel}" berhasil dihapus.`, "success");
      this.render();
    });
  },

  // Form Tambah / Edit Servis
  renderFormServis(container, isEdit) {
    let servis = {
      noNota: 'SRV-' + Date.now().toString().slice(-6),
      tanggalMasuk: new Date().toISOString().split('T')[0],
      pelanggan: '',
      noHp: '',
      tipeHp: '',
      kerusakan: '',
      kelengkapan: 'Unit HP Saja',
      biayaJasa: 0,
      biayaPart: 0,
      totalBiaya: 0,
      status: 'Proses',
      catatan: ''
    };

    if (isEdit && this.editingServisId) {
      const found = DB.getServis().find(s => s.id === this.editingServisId);
      if (found) servis = found;
    }

    container.innerHTML = `
      <div class="page-title-box">
        <h1 class="page-title">${isEdit ? 'Edit Data Servis' : 'Terima Servis Baru'}</h1>
        <div class="breadcrumb">
          <a href="#" onclick="App.navigateTo('servis')">Jasa Servis</a> / ${isEdit ? 'Edit Data Servis' : 'Terima Servis'}
        </div>
      </div>

      <div class="card-box">
        <h2 class="card-heading" style="margin-bottom: 24px;">
          ${isEdit ? 'Form Edit Data Servis' : 'Form Penerimaan Servis Baru'}
        </h2>

        <form id="servisForm" onsubmit="App.saveServisForm(event, ${isEdit})" class="form-container">
          <div class="form-group">
            <label for="srvNoNota">No. Nota Servis</label>
            <input type="text" id="srvNoNota" class="form-control" value="${servis.noNota}" required readonly style="background-color: #f1f5f9;">
          </div>

          <div class="form-group">
            <label for="srvTanggal">Tanggal Masuk</label>
            <input type="date" id="srvTanggal" class="form-control" value="${servis.tanggalMasuk}" required>
          </div>

          <div class="form-group">
            <label for="srvPelanggan">Nama Pelanggan</label>
            <input type="text" id="srvPelanggan" class="form-control" value="${servis.pelanggan || ''}" placeholder="Nama pemilik HP" required>
          </div>

          <div class="form-group">
            <label for="srvNoHp">No. Handphone / WhatsApp</label>
            <input type="text" id="srvNoHp" class="form-control" value="${servis.noHp || ''}" placeholder="08xxxxxxxxxx" required>
          </div>

          <div class="form-group">
            <label for="srvTipeHp">Merk & Tipe HP</label>
            <input type="text" id="srvTipeHp" class="form-control" value="${servis.tipeHp || ''}" placeholder="Contoh: iPhone 11 128GB / Samsung A14" required>
          </div>

          <div class="form-group">
            <label for="srvKerusakan">Keluhan / Kerusakan</label>
            <input type="text" id="srvKerusakan" class="form-control" value="${servis.kerusakan || ''}" placeholder="Contoh: Ganti LCD / Mati Total / Baterai Kembung" required>
          </div>

          <div class="form-group">
            <label for="srvKelengkapan">Kelengkapan Unit</label>
            <input type="text" id="srvKelengkapan" class="form-control" value="${servis.kelengkapan || 'Unit HP Saja'}" placeholder="Contoh: Unit HP saja / Dus & HP">
          </div>

          <div class="form-group">
            <label for="srvBiayaPart">Biaya Modal Sparepart (Rp)</label>
            <input type="text" inputmode="numeric" id="srvBiayaPart" class="form-control" value="${servis.biayaPart ? this.formatRibuan(servis.biayaPart) : '0'}" oninput="App.handleInputRibuan(this, () => App.calcTotalServis())">
            <small style="color: #64748b;">Modal belanja part toko (LCD/baterai/ic dll)</small>
          </div>

          <div class="form-group">
            <label for="srvBiayaJasa">Biaya Jasa Servis (Rp)</label>
            <input type="text" inputmode="numeric" id="srvBiayaJasa" class="form-control" value="${servis.biayaJasa ? this.formatRibuan(servis.biayaJasa) : '0'}" oninput="App.handleInputRibuan(this, () => App.calcTotalServis())">
            <small style="color: #64748b;">Ongkos jasa pengerjaan teknisi</small>
          </div>

          <div class="form-group">
            <label for="srvTotalBiaya">Total Biaya ke Pelanggan (Rp)</label>
            <input type="text" id="srvTotalBiaya" class="form-control" value="${servis.totalBiaya ? this.formatRibuan(servis.totalBiaya) : '0'}" readonly style="background-color: #f8fafc; font-weight: 700; color: #2563eb;">
          </div>

          <div class="form-group">
            <label for="srvStatus">Status Servis</label>
            <select id="srvStatus" class="form-control">
              <option value="Proses" ${servis.status === 'Proses' ? 'selected' : ''}>Proses (Sedang Dikerjakan)</option>
              <option value="Menunggu Part" ${servis.status === 'Menunggu Part' ? 'selected' : ''}>Menunggu Sparepart</option>
              <option value="Selesai" ${servis.status === 'Selesai' ? 'selected' : ''}>Selesai & Lunas</option>
              <option value="Batal" ${servis.status === 'Batal' ? 'selected' : ''}>Batal (Tidak Bisa / Cancel)</option>
            </select>
          </div>

          <div class="form-group">
            <label for="srvMetode">Metode Pembayaran (Jika Selesai/Lunas)</label>
            <select id="srvMetode" class="form-control">
              <option value="Cash" ${servis.metode === 'Cash' || !servis.metode ? 'selected' : ''}>Cash / Tunai Fisik (Masuk Laci Kasir)</option>
              <option value="Transfer" ${servis.metode === 'Transfer' ? 'selected' : ''}>Transfer Bank</option>
              <option value="QRIS" ${servis.metode === 'QRIS' ? 'selected' : ''}>QRIS / E-Wallet</option>
            </select>
            <small style="color: #10b981;">*Jika dipilih "Selesai", uang otomatis masuk ke kas sesuai metode pembayaran!</small>
          </div>

          <div class="form-group">
            <label for="srvCatatan">Catatan Teknisi</label>
            <input type="text" id="srvCatatan" class="form-control" value="${servis.catatan || ''}" placeholder="Garansi 7 hari, password pin, dll">
          </div>

          <div class="form-actions">
            <button type="button" class="btn-outline-back" onclick="App.navigateTo('servis')">
              <i class="fa-solid fa-arrow-left"></i> Kembali
            </button>
            <button type="reset" class="btn-danger">
              <i class="fa-solid fa-rotate-right"></i> Reset
            </button>
            <button type="submit" class="btn-primary">
              <i class="fa-regular fa-floppy-disk"></i> Simpan Data Servis
            </button>
          </div>
        </form>
      </div>
    `;
    this.calcTotalServis();
  },

  calcTotalServis() {
    const part = this.parseRibuan(document.getElementById('srvBiayaPart')?.value);
    const jasa = this.parseRibuan(document.getElementById('srvBiayaJasa')?.value);
    const totalInput = document.getElementById('srvTotalBiaya');
    if (totalInput) {
      totalInput.value = this.formatRibuan(part + jasa);
    }
  },

  saveServisForm(e, isEdit) {
    e.preventDefault();
    const noNota = document.getElementById('srvNoNota').value.trim();
    const tanggalMasuk = document.getElementById('srvTanggal').value;
    const pelanggan = document.getElementById('srvPelanggan').value.trim();
    const noHp = document.getElementById('srvNoHp').value.trim();
    const tipeHp = document.getElementById('srvTipeHp').value.trim();
    const kerusakan = document.getElementById('srvKerusakan').value.trim();
    const kelengkapan = document.getElementById('srvKelengkapan').value.trim();
    const biayaPart = this.parseRibuan(document.getElementById('srvBiayaPart')?.value);
    const biayaJasa = this.parseRibuan(document.getElementById('srvBiayaJasa')?.value);
    const totalBiaya = biayaPart + biayaJasa;
    const status = document.getElementById('srvStatus').value;
    const metode = document.getElementById('srvMetode')?.value || 'Cash';
    const catatan = document.getElementById('srvCatatan').value.trim();

    let list = DB.getServis();

    if (isEdit && this.editingServisId) {
      const idx = list.findIndex(s => s.id === this.editingServisId);
      if (idx !== -1) {
        const oldStatus = list[idx].status;
        list[idx] = {
          ...list[idx],
          tanggalMasuk,
          pelanggan,
          noHp,
          tipeHp,
          kerusakan,
          kelengkapan,
          biayaPart,
          biayaJasa,
          totalBiaya,
          status,
          metode,
          catatan
        };
        DB.saveServis(list);

        // Jika berubah jadi Selesai, catat otomatis ke Cash jika belum
        if (status === 'Selesai' && oldStatus !== 'Selesai') {
          this.recordServisToCash(list[idx]);
        }

        this.showToast(`Data servis ${noNota} berhasil diperbarui!`, "success");
      }
    } else {
      const newId = list.length > 0 ? Math.max(...list.map(s => s.id)) + 1 : 1;
      const newServis = {
        id: newId,
        noNota,
        tanggalMasuk,
        pelanggan,
        noHp,
        tipeHp,
        kerusakan,
        kelengkapan,
        biayaPart,
        biayaJasa,
        totalBiaya,
        status,
        metode,
        catatan
      };
      list.push(newServis);
      DB.saveServis(list);

      if (status === 'Selesai') {
        this.recordServisToCash(newServis);
      }

      this.showToast(`Servis baru ${noNota} berhasil dicatat!`, "success");
    }

    this.navigateTo('servis');
  },

  recordServisToCash(servis) {
    const cashFlow = DB.getCashFlow();
    const newCashId = cashFlow.length > 0 ? Math.max(...cashFlow.map(c => c.id)) + 1 : 1;
    const metode = servis.metode || 'Cash';
    cashFlow.unshift({
      id: newCashId,
      tanggal: servis.tanggalSelesai || servis.tanggalMasuk,
      kategori: 'Jasa Servis',
      metode: metode,
      keterangan: `Servis Selesai: ${servis.tipeHp} [${metode}] (${servis.noNota})`,
      pemasukan: servis.totalBiaya,
      pengeluaran: 0,
      catatan: `Pelanggan: ${servis.pelanggan} - ${servis.kerusakan}`
    });
    DB.saveCashFlow(cashFlow);
  },

  cetakNotaServis(id, formatThermal = false) {
    const item = DB.getServis().find(s => s.id === id);
    if (!item) return;

    const printWin = window.open('', '', formatThermal ? 'width=380,height=600' : 'width=750,height=600');
    
    if (formatThermal) {
      // FORMAT PRINTER THERMAL KASIR MINI (58mm / 80mm roll paper)
      printWin.document.write(`
        <html>
          <head>
            <title>Struk Servis - ${item.noNota}</title>
            <style>
              @page { margin: 0; }
              body {
                font-family: 'Courier New', Courier, monospace;
                width: 58mm;
                margin: 0 auto;
                padding: 10px 5px;
                font-size: 11px;
                color: #000;
              }
              .center { text-align: center; }
              .divider { border-bottom: 1px dashed #000; margin: 6px 0; }
              .row { display: flex; justify-content: space-between; margin-bottom: 3px; }
              .bold { font-weight: bold; }
              .title { font-size: 14px; font-weight: bold; }
              .footer { font-size: 9px; text-align: center; margin-top: 8px; }
            </style>
          </head>
          <body>
            <div class="center">
              <div class="title">DIJEY CELL</div>
              <div>Point of Sale & Servis HP</div>
              <div>Nota Tanda Terima</div>
            </div>
            <div class="divider"></div>
            <div class="row"><span>Nota:</span><span class="bold">${item.noNota}</span></div>
            <div class="row"><span>Tgl:</span><span>${item.tanggalMasuk}</span></div>
            <div class="row"><span>Cust:</span><span>${item.pelanggan}</span></div>
            <div class="row"><span>HP:</span><span>${item.noHp || '-'}</span></div>
            <div class="divider"></div>
            <div><strong>Unit:</strong> ${item.tipeHp}</div>
            <div><strong>Keluhan:</strong> ${item.kerusakan}</div>
            <div class="divider"></div>
            <div class="row"><span>Jasa:</span><span>${this.formatRupiah(item.biayaJasa, false)}</span></div>
            <div class="row"><span>Part:</span><span>${this.formatRupiah(item.biayaPart, false)}</span></div>
            <div class="divider"></div>
            <div class="row bold" style="font-size: 12px;"><span>TOTAL:</span><span>${this.formatRupiah(item.totalBiaya, true)}</span></div>
            <div class="row"><span>Status:</span><span class="bold">${item.status}</span></div>
            <div class="divider"></div>
            <div class="footer">
              Terima Kasih Atas Kepercayaan Anda!<br>
              Simpan struk ini untuk klaim garansi/pengambilan.<br>
              Dijey Cell POS System
            </div>
          </body>
        </html>
      `);
    } else {
      // FORMAT DOKUMEN STANDARD A4 / INVOICE
      printWin.document.write(`
        <html>
          <head>
            <title>Nota Servis - ${item.noNota}</title>
            <style>
              body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 25px; color: #1e293b; }
              .header { text-align: center; border-bottom: 2px dashed #000; padding-bottom: 12px; margin-bottom: 16px; }
              .header h2 { margin: 0; font-size: 22px; }
              .header p { margin: 4px 0 0; font-size: 12px; color: #555; }
              .info-table { width: 100%; font-size: 13px; margin-bottom: 16px; border-collapse: collapse; }
              .info-table td { padding: 4px 6px; }
              .nota-box { border: 1px solid #000; padding: 12px; margin-bottom: 16px; border-radius: 4px; }
              .price-row { display: flex; justify-content: space-between; font-size: 14px; margin-top: 6px; font-weight: bold; }
              .footer-note { font-size: 11px; color: #555; margin-top: 20px; border-top: 1px dotted #ccc; padding-top: 10px; }
            </style>
          </head>
          <body>
            <div class="header">
              <h2>DIJEY CELL</h2>
              <p>Jual Beli HP Second & Jasa Servis Handphone</p>
              <p style="font-size: 11px; margin-top: 2px;">TANDA TERIMA SERVIS HANDPHONE</p>
            </div>
            <table class="info-table">
              <tr><td style="width: 130px;"><strong>No. Nota</strong></td><td>: ${item.noNota}</td><td style="width: 100px;"><strong>Tanggal</strong></td><td>: ${item.tanggalMasuk}</td></tr>
              <tr><td><strong>Pelanggan</strong></td><td>: ${item.pelanggan}</td><td><strong>No. HP</strong></td><td>: ${item.noHp || '-'}</td></tr>
              <tr><td><strong>Tipe HP</strong></td><td>: ${item.tipeHp}</td><td><strong>Status</strong></td><td>: ${item.status}</td></tr>
              <tr><td><strong>Kerusakan</strong></td><td colspan="3">: ${item.kerusakan}</td></tr>
              <tr><td><strong>Kelengkapan</strong></td><td colspan="3">: ${item.kelengkapan || 'Unit'}</td></tr>
            </table>
            <div class="nota-box">
              <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px;">
                <span>Biaya Jasa:</span>
                <span>${this.formatRupiah(item.biayaJasa, false)}</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px;">
                <span>Biaya Sparepart:</span>
                <span>${this.formatRupiah(item.biayaPart, false)}</span>
              </div>
              <div class="price-row" style="border-top: 1px solid #000; padding-top: 6px;">
                <span>TOTAL ESTIMASI BIAYA:</span>
                <span>${this.formatRupiah(item.totalBiaya, true)}</span>
              </div>
            </div>
            <div class="footer-note">
              * Simpan nota ini sebagai bukti saat pengambilan unit.<br>
              * Barang yang tidak diambil lebih dari 30 hari di luar tanggung jawab toko.<br>
              * Garansi servis berlaku sesuai catatan teknisi: ${item.catatan || '-'}
            </div>
          </body>
        </html>
      `);
    }
    printWin.document.close();
    printWin.focus();
    setTimeout(() => {
      printWin.print();
    }, 400);
  },

  // CETAK STRUK PENJUALAN THERMAL KASIR (58mm / 80mm) UNTUK BARANG KELUAR
  cetakStrukPenjualan(id, formatThermal = true) {
    const item = DB.getBarangKeluar().find(b => b.id === id);
    if (!item) {
      this.showToast("Data penjualan tidak ditemukan!", "danger");
      return;
    }

    const printWin = window.open('', '', 'width=380,height=600');
    printWin.document.write(`
      <html>
        <head>
          <title>Struk Penjualan - TRX-${item.id}</title>
          <style>
            @page { margin: 0; }
            body {
              font-family: 'Courier New', Courier, monospace;
              width: 58mm;
              margin: 0 auto;
              padding: 10px 5px;
              font-size: 11px;
              color: #000;
            }
            .center { text-align: center; }
            .divider { border-bottom: 1px dashed #000; margin: 6px 0; }
            .row { display: flex; justify-content: space-between; margin-bottom: 3px; }
            .bold { font-weight: bold; }
            .title { font-size: 14px; font-weight: bold; }
            .footer { font-size: 9px; text-align: center; margin-top: 8px; line-height: 1.3; }
          </style>
        </head>
        <body>
          <div class="center">
            <div class="title">DIJEY CELL</div>
            <div>Jual Beli HP & Servis Handphone</div>
            <div>STRUK PENJUALAN</div>
          </div>
          <div class="divider"></div>
          <div class="row"><span>No Trx:</span><span class="bold">TRX-${String(item.id).padStart(4, '0')}</span></div>
          <div class="row"><span>Tgl:</span><span>${this.formatTanggalIndo(item.tanggal)}</span></div>
          <div class="row"><span>Kasir:</span><span>${item.kasir || 'Kasir'}</span></div>
          <div class="row"><span>Metode:</span><span class="bold">${item.metode || 'Cash'}</span></div>
          <div class="divider"></div>
          <div><strong>Unit:</strong> ${item.merk} ${item.tipe}</div>
          <div><strong>IMEI:</strong> <span style="font-family: monospace;">${item.imei || '-'}</span></div>
          <div class="row" style="margin-top: 4px;">
            <span>1 x ${this.formatRupiah(item.hargaJual, false)}</span>
            <span>${this.formatRupiah(item.hargaJual, false)}</span>
          </div>
          <div class="divider"></div>
          <div class="row bold" style="font-size: 12px;">
            <span>TOTAL:</span>
            <span>${this.formatRupiah(item.hargaJual, true)}</span>
          </div>
          <div class="row">
            <span>Bayar (${item.metode || 'Cash'}):</span>
            <span>${this.formatRupiah(item.hargaJual, true)}</span>
          </div>
          <div class="row">
            <span>Kembali:</span>
            <span>Rp 0</span>
          </div>
          <div class="divider"></div>
          <div class="footer">
            Terima Kasih Telah Berbelanja di Dijey Cell!<br>
            Barang yang sudah dibeli bergaransi sesuai syarat & ketentuan nota.<br>
            Dijey Cell POS System
          </div>
        </body>
      </html>
    `);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => {
      printWin.print();
    }, 400);
  },

  // --------------------------------------------------------------------------
  // LAPORAN JASA SERVIS
  // --------------------------------------------------------------------------
  renderLaporanServis(container) {
    const allServis = DB.getServis();
    const todayStr = new Date().toISOString().split('T')[0];
    let filtered = allServis;
    let labelInfoPeriode = '';

    if (this.lapServisFilterMode === 'hari') {
      const d = this.lapServisFilterDate || todayStr;
      labelInfoPeriode = `Hari: ${this.formatTanggalIndo(d)}`;
      filtered = filtered.filter(item => {
        const tgl = item.tanggalMasuk || item.tanggalSelesai;
        return tgl === d;
      });
    } else if (this.lapServisFilterMode === 'minggu') {
      const endD = new Date(this.lapServisFilterDate || todayStr);
      const startD = new Date(endD);
      startD.setDate(endD.getDate() - 6);
      const sStr = startD.toISOString().split('T')[0];
      const eStr = endD.toISOString().split('T')[0];
      labelInfoPeriode = `1 Minggu: ${this.formatTanggalIndo(sStr)} s/d ${this.formatTanggalIndo(eStr)}`;
      filtered = filtered.filter(item => {
        const tgl = item.tanggalMasuk || item.tanggalSelesai;
        if (!tgl) return false;
        return tgl >= sStr && tgl <= eStr;
      });
    } else if (this.lapServisFilterMode === 'range') {
      const start = this.lapServisDateStart;
      const end = this.lapServisDateEnd;
      labelInfoPeriode = `Rentang: ${this.formatTanggalIndo(start)} s/d ${this.formatTanggalIndo(end)}`;
      filtered = filtered.filter(item => {
        const tgl = item.tanggalMasuk || item.tanggalSelesai;
        if (!tgl) return false;
        return tgl >= start && tgl <= end;
      });
    } else {
      // Default: 'bulan'
      const mVal = this.lapServisFilterMonth || todayStr.slice(0, 7);
      const [y, m] = mVal.split('-');
      const monthsName = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      const mIdx = parseInt(m, 10) - 1;
      labelInfoPeriode = `Bulan: ${monthsName[mIdx] || m} ${y}`;
      if (mVal) {
        filtered = filtered.filter(item => {
          const tgl = item.tanggalMasuk || item.tanggalSelesai;
          return tgl && tgl.startsWith(mVal);
        });
      }
    }

    if (this.lapServisSearchTerm) {
      const q = this.lapServisSearchTerm.toLowerCase();
      filtered = filtered.filter(item => {
        return (
          (item.noNota && item.noNota.toLowerCase().includes(q)) ||
          (item.pelanggan && item.pelanggan.toLowerCase().includes(q)) ||
          (item.tipeHp && item.tipeHp.toLowerCase().includes(q))
        );
      });
    }

    // Hitung rekap dinamis dari data yang terfilter
    const totalPendapatanServis = filtered.filter(s => s.status === 'Selesai').reduce((sum, s) => sum + (Number(s.totalBiaya) || 0), 0);
    const totalModalPart = filtered.filter(s => s.status === 'Selesai').reduce((sum, s) => sum + (Number(s.biayaPart) || 0), 0);
    const labaServis = totalPendapatanServis - totalModalPart;

    container.innerHTML = `
      <div class="page-title-box">
        <h1 class="page-title">Laporan Jasa Servis</h1>
        <div class="breadcrumb">
          <a href="#" onclick="App.navigateTo('dashboard')">Dashboard</a> / Laporan Servis
        </div>
      </div>

      <div class="card-box">
        <div class="card-title-row" style="flex-wrap: wrap; gap: 10px;">
          <div>
            <h2 class="card-heading" style="margin: 0;">Data Laporan Servis</h2>
            <div style="font-size: 11px; color: #64748b; margin-top: 3px;">${labelInfoPeriode}</div>
          </div>
          <button class="btn-cyan" onclick="window.print()">
            <i class="fa-solid fa-print"></i> Cetak A4 / PDF
          </button>
        </div>

        <!-- Filter Fleksibel: Per Hari, Per Minggu, Per Bulan, ATAU Rentang Tanggal Bebas -->
        <div class="filter-month-box" style="margin-bottom: 20px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 18px;">
          <div style="display: flex; gap: 8px; margin-bottom: 12px; flex-wrap: wrap;">
            <button type="button" class="btn" style="padding: 6px 14px; font-size: 12px; font-weight: 700; border-radius: 6px; cursor: pointer; border: 1px solid ${this.lapServisFilterMode === 'hari' ? '#0284c7' : '#cbd5e1'}; background: ${this.lapServisFilterMode === 'hari' ? '#0284c7' : '#ffffff'}; color: ${this.lapServisFilterMode === 'hari' ? '#ffffff' : '#475569'};" onclick="App.setLapServisFilterMode('hari')">
              <i class="fa-regular fa-calendar-check" style="margin-right: 4px;"></i> Per Hari
            </button>
            <button type="button" class="btn" style="padding: 6px 14px; font-size: 12px; font-weight: 700; border-radius: 6px; cursor: pointer; border: 1px solid ${this.lapServisFilterMode === 'minggu' ? '#0284c7' : '#cbd5e1'}; background: ${this.lapServisFilterMode === 'minggu' ? '#0284c7' : '#ffffff'}; color: ${this.lapServisFilterMode === 'minggu' ? '#ffffff' : '#475569'};" onclick="App.setLapServisFilterMode('minggu')">
              <i class="fa-solid fa-calendar-week" style="margin-right: 4px;"></i> Per Minggu (7 Hari)
            </button>
            <button type="button" class="btn" style="padding: 6px 14px; font-size: 12px; font-weight: 700; border-radius: 6px; cursor: pointer; border: 1px solid ${this.lapServisFilterMode === 'bulan' ? '#0284c7' : '#cbd5e1'}; background: ${this.lapServisFilterMode === 'bulan' ? '#0284c7' : '#ffffff'}; color: ${this.lapServisFilterMode === 'bulan' ? '#ffffff' : '#475569'};" onclick="App.setLapServisFilterMode('bulan')">
              <i class="fa-regular fa-calendar" style="margin-right: 4px;"></i> Filter Per Bulan
            </button>
            <button type="button" class="btn" style="padding: 6px 14px; font-size: 12px; font-weight: 700; border-radius: 6px; cursor: pointer; border: 1px solid ${this.lapServisFilterMode === 'range' ? '#0284c7' : '#cbd5e1'}; background: ${this.lapServisFilterMode === 'range' ? '#0284c7' : '#ffffff'}; color: ${this.lapServisFilterMode === 'range' ? '#ffffff' : '#475569'};" onclick="App.setLapServisFilterMode('range')">
              <i class="fa-solid fa-calendar-days" style="margin-right: 4px;"></i> Rentang Tanggal Bebas
            </button>
          </div>

          ${this.lapServisFilterMode === 'hari' ? `
            <div style="display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap;">
              <div>
                <label style="font-size: 11.5px; font-weight: 600; color: #334155; display: block; margin-bottom: 4px;">Pilih Tanggal:</label>
                <input type="date" id="lapServisDateDay" class="form-control" style="padding: 5px 10px; border-radius: 6px; border: 1px solid #cbd5e1;" value="${this.lapServisFilterDate}">
              </div>
              <button class="btn-filter" style="padding: 7px 16px; border-radius: 6px;" onclick="App.filterLapServisDay()">
                <i class="fa-solid fa-filter"></i> Terapkan
              </button>
              <button type="button" class="btn" style="padding: 7px 14px; border-radius: 6px; background: #e2e8f0; color: #334155; font-size: 12px; font-weight: 600;" onclick="App.setLapServisToday()">
                Hari Ini
              </button>
            </div>
          ` : ''}

          ${this.lapServisFilterMode === 'minggu' ? `
            <div style="display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap;">
              <div>
                <label style="font-size: 11.5px; font-weight: 600; color: #334155; display: block; margin-bottom: 4px;">Sampai Tanggal (Mundur 7 Hari):</label>
                <input type="date" id="lapServisDateWeek" class="form-control" style="padding: 5px 10px; border-radius: 6px; border: 1px solid #cbd5e1;" value="${this.lapServisFilterDate}">
              </div>
              <button class="btn-filter" style="padding: 7px 16px; border-radius: 6px;" onclick="App.filterLapServisWeek()">
                <i class="fa-solid fa-filter"></i> Terapkan
              </button>
              <button type="button" class="btn" style="padding: 7px 14px; border-radius: 6px; background: #e2e8f0; color: #334155; font-size: 12px; font-weight: 600;" onclick="App.setLapServisThisWeek()">
                7 Hari Terakhir
              </button>
            </div>
          ` : ''}

          ${this.lapServisFilterMode === 'bulan' ? `
            <div class="filter-month-row" style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
              <span class="filter-month-label" style="font-size: 12.5px; font-weight: 600; color: #334155;">Pilih Bulan:</span>
              <select class="filter-month-select" id="lapServisMonthSelect" style="min-width: 200px; padding: 6px 10px; border-radius: 6px; border: 1px solid #cbd5e1;">
                ${this.getMonthOptions(this.lapServisFilterMonth, allServis)}
              </select>
              <button class="btn-filter" style="padding: 6px 14px; border-radius: 6px;" onclick="App.filterLapServisMonth()">
                <i class="fa-solid fa-filter"></i> Terapkan
              </button>
            </div>
          ` : ''}

          ${this.lapServisFilterMode === 'range' ? `
            <div style="display: flex; align-items: flex-end; gap: 12px; flex-wrap: wrap;">
              <div>
                <label style="font-size: 11.5px; font-weight: 600; color: #334155; display: block; margin-bottom: 4px;">Dari Tanggal:</label>
                <input type="date" id="lapServisDateStart" class="form-control" style="padding: 5px 10px; border-radius: 6px; border: 1px solid #cbd5e1;" value="${this.lapServisDateStart}">
              </div>
              <div>
                <label style="font-size: 11.5px; font-weight: 600; color: #334155; display: block; margin-bottom: 4px;">Sampai Tanggal:</label>
                <input type="date" id="lapServisDateEnd" class="form-control" style="padding: 5px 10px; border-radius: 6px; border: 1px solid #cbd5e1;" value="${this.lapServisDateEnd}">
              </div>
              <button class="btn-filter" style="padding: 7px 16px; border-radius: 6px;" onclick="App.filterLapServisDateRange()">
                <i class="fa-solid fa-filter"></i> Terapkan Rentang
              </button>
            </div>
          ` : ''}
        </div>

        <!-- Kartu Ringkasan Hasil Servis -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; margin-bottom: 20px;">
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; padding: 14px; border-radius: 6px;">
            <div style="font-size: 12px; color: #166534;">Total Omset Servis</div>
            <div style="font-size: 18px; font-weight: 800; color: #15803d; margin-top: 4px;">${this.formatRupiah(totalPendapatanServis)}</div>
          </div>
          <div style="background: #fef2f2; border: 1px solid #fecaca; padding: 14px; border-radius: 6px;">
            <div style="font-size: 12px; color: #991b1b;">Modal Sparepart</div>
            <div style="font-size: 18px; font-weight: 800; color: #b91c1c; margin-top: 4px;">${this.formatRupiah(totalModalPart)}</div>
          </div>
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; padding: 14px; border-radius: 6px;">
            <div style="font-size: 12px; color: #1e40af;">Laba Bersih Jasa Servis</div>
            <div style="font-size: 18px; font-weight: 800; color: #1d4ed8; margin-top: 4px;">${this.formatRupiah(labaServis)}</div>
          </div>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th class="col-num">#</th>
                <th>No. Nota</th>
                <th>Tanggal</th>
                <th>Pelanggan</th>
                <th>Tipe HP</th>
                <th>Kerusakan</th>
                <th>Modal Part</th>
                <th>Biaya Total</th>
                <th>Laba Jasa</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length > 0 ? filtered.map((item, idx) => {
                const untung = (Number(item.totalBiaya) || 0) - (Number(item.biayaPart) || 0);
                return `
                  <tr>
                    <td class="col-num">${idx + 1}</td>
                    <td><strong>${this.escapeHtml(item.noNota)}</strong></td>
                    <td>${this.formatTanggalIndo(item.tanggalMasuk)}</td>
                    <td>${this.escapeHtml(item.pelanggan)}</td>
                    <td>${this.escapeHtml(item.tipeHp)}</td>
                    <td>${this.escapeHtml(item.kerusakan)}</td>
                    <td>${this.formatRupiah(item.biayaPart, true)}</td>
                    <td><strong>${this.formatRupiah(item.totalBiaya, true)}</strong></td>
                    <td style="color: #16a34a; font-weight: 600;">${this.formatRupiah(untung, true)}</td>
                    <td><span class="badge badge-${item.status === 'Selesai' ? 'success' : 'warning'}">${this.escapeHtml(item.status)}</span></td>
                  </tr>
                `;
              }).join('') : `
                <tr>
                  <td colspan="10" style="text-align: center; padding: 20px; color: #94a3b8;">
                    Tidak ada data transaksi servis pada periode ini.
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  setLapServisFilterMode(mode) {
    this.lapServisFilterMode = mode;
    this.lapServisPageNumber = 1;
    this.render();
  },

  setLapServisToday() {
    this.lapServisFilterDate = new Date().toISOString().split('T')[0];
    this.lapServisPageNumber = 1;
    this.render();
    this.showToast(`Filter hari ini diterapkan: ${this.formatTanggalIndo(this.lapServisFilterDate)}`, "success");
  },

  filterLapServisDay() {
    const el = document.getElementById('lapServisDateDay');
    if (el && el.value) {
      this.lapServisFilterDate = el.value;
      this.lapServisPageNumber = 1;
      this.render();
      this.showToast(`Filter hari diterapkan: ${this.formatTanggalIndo(el.value)}`, "success");
    }
  },

  setLapServisThisWeek() {
    this.lapServisFilterDate = new Date().toISOString().split('T')[0];
    this.lapServisPageNumber = 1;
    this.render();
    this.showToast("Filter 7 hari terakhir diterapkan.", "success");
  },

  filterLapServisWeek() {
    const el = document.getElementById('lapServisDateWeek');
    if (el && el.value) {
      this.lapServisFilterDate = el.value;
      this.lapServisPageNumber = 1;
      this.render();
      this.showToast("Filter 7 hari diterapkan.", "success");
    }
  },

  filterLapServisDateRange() {
    const s = document.getElementById('lapServisDateStart');
    const e = document.getElementById('lapServisDateEnd');
    if (s && e) {
      if (s.value > e.value) {
        this.showToast("Tanggal awal tidak boleh lebih besar dari tanggal akhir!", "danger");
        return;
      }
      this.lapServisDateStart = s.value;
      this.lapServisDateEnd = e.value;
      this.lapServisPageNumber = 1;
      this.render();
      this.showToast(`Filter rentang diterapkan: ${this.formatTanggalIndo(s.value)} s/d ${this.formatTanggalIndo(e.value)}`, "success");
    }
  },

  filterLapServisMonth() {
    const sel = document.getElementById('lapServisMonthSelect');
    if (sel) {
      this.lapServisFilterMonth = sel.value;
      this.lapServisPageNumber = 1;
      this.render();
      this.showToast(`Laporan Servis dimuat untuk: ${sel.options[sel.selectedIndex].text}`, "success");
    }
  },

  // --------------------------------------------------------------------------
  // MODUL LAPORAN HARIAN (Detail Manajer & Investor, Harga Beli, Jual, Untung)
  // --------------------------------------------------------------------------
  laporanHarianDate: new Date().toISOString().split('T')[0],

  renderLaporanHarian(container) {
    const tanggal = this.laporanHarianDate;
    const summary = DB.getProfitSummary(tanggal, null);
    const items = summary.items;

    container.innerHTML = `
      <!-- KOP RESMI DOKUMEN CETAK A4 / PDF (Hanya Muncul Pas Print) -->
      <div class="print-only" style="margin-bottom: 12px; border-bottom: 2.5px solid #0f172a; padding-bottom: 8px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-end;">
          <div>
            <div style="font-size: 16pt; font-weight: 800; color: #0f172a; letter-spacing: 1px;">DIJEY CELL</div>
            <div style="font-size: 8.5pt; color: #475569; font-weight: 600;">Point of Sale & Toko Handphone • Laporan Finansial Resmi</div>
          </div>
          <div style="text-align: right; font-size: 8.5pt; color: #334155;">
            <div style="font-weight: 800; font-size: 9pt; color: #0f172a;">LAPORAN PENJUALAN HARIAN</div>
            <div>Tanggal: <strong>${this.formatTanggalIndo(tanggal)}</strong></div>
            <div>Dicetak: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
          </div>
        </div>
      </div>

      <div class="page-title-box no-print">
        <h1 class="page-title">Laporan Harian Penjualan</h1>
        <div class="breadcrumb">
          <a href="#" onclick="App.navigateTo('dashboard')">Dashboard</a> / Laporan Harian
        </div>
      </div>

      <div class="card-box">
        <div class="card-title-row no-print" style="flex-wrap: wrap; gap: 10px;">
          <div>
            <h2 class="card-heading" style="margin: 0;">Laporan Harian: ${this.formatTanggalIndo(tanggal)}</h2>
          </div>
          <div style="display: flex; gap: 8px;">
            <button class="btn-cyan" style="background:#475569;" onclick="window.print()">
              <i class="fa-solid fa-print"></i> Cetak / Simpan PDF
            </button>
            ${this.isManager() ? `
              <button class="btn-cyan" style="background:#10b981;" onclick="App.navigateTo('tambah-barang-keluar')">
                <i class="fa-solid fa-plus"></i> + Input Penjualan Baru
              </button>
            ` : ''}
          </div>
        </div>

        <!-- Filter Tanggal Harian -->
        <div class="filter-row no-print" style="background: #f8fafc; padding: 12px; border-radius: 6px; margin-bottom: 20px; display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
          <label style="font-weight: 700; font-size: 13px; color: #334155;">Pilih Tanggal Laporan:</label>
          <input type="date" id="laporanHarianDatePicker" class="form-control" style="max-width: 200px;" value="${tanggal}" onchange="App.changeLaporanHarianDate(this.value)">
          <span style="font-size: 13px; color: #0284c7; font-weight: 600;">
            <i class="fa-regular fa-calendar-check"></i> Hari ini ada <strong>${summary.totalTerjual} transaksi</strong>
          </span>
        </div>

        <!-- 4 KARTU STATISTIK RINGKASAN HARIAN -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-bottom: 24px;">
          <!-- 1. MODAL (HARGA BELI) -->
          <div style="background: #fef2f2; border: 1.5px solid #f87171; padding: 14px 16px; border-radius: 8px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 11px; color: #991b1b; font-weight: 700; text-transform: uppercase;">Total Harga Beli (Modal)</span>
              <i class="fa-solid fa-money-bill-wave no-print" style="color: #dc2626; font-size: 16px;"></i>
            </div>
            <div style="font-size: 20px; font-weight: 800; color: #b91c1c; margin-top: 6px;">${this.formatRupiah(summary.totalModal)}</div>
            <div style="font-size: 11px; color: #7f1d1d; margin-top: 4px;">Dari ${summary.totalTerjual} unit laku</div>
          </div>

          <!-- 2. OMSET (HARGA JUAL) -->
          <div style="background: #f0fdf4; border: 1.5px solid #4ade80; padding: 14px 16px; border-radius: 8px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 11px; color: #166534; font-weight: 700; text-transform: uppercase;">Total Harga Jual (Omset)</span>
              <i class="fa-solid fa-cash-register no-print" style="color: #16a34a; font-size: 16px;"></i>
            </div>
            <div style="font-size: 20px; font-weight: 800; color: #15803d; margin-top: 6px;">${this.formatRupiah(summary.totalOmset)}</div>
            <div style="font-size: 11px; color: #14532d; margin-top: 4px;">Penerimaan kas/transfer</div>
          </div>

          <!-- 3. BAGIAN INVESTOR -->
          <div style="background: #f5f3ff; border: 1.5px solid #a78bfa; padding: 14px 16px; border-radius: 8px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 11px; color: #5b21b6; font-weight: 700; text-transform: uppercase;">Bagi Keuntungan: Investor</span>
              <i class="fa-solid fa-hand-holding-dollar no-print" style="color: #7c3aed; font-size: 16px;"></i>
            </div>
            <div style="font-size: 20px; font-weight: 800; color: #6d28d9; margin-top: 6px;">${this.formatRupiah(summary.totalInvestor)}</div>
            <div style="font-size: 11px; color: #4c1d95; margin-top: 4px;">Hak bagi hasil investor</div>
          </div>

          <!-- 4. BAGIAN MANAGER -->
          <div style="background: #e0f2fe; border: 1.5px solid #38bdf8; padding: 14px 16px; border-radius: 8px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 11px; color: #075985; font-weight: 700; text-transform: uppercase;">Bagi Keuntungan: Manajer</span>
              <i class="fa-solid fa-user-tie no-print" style="color: #0284c7; font-size: 16px;"></i>
            </div>
            <div style="font-size: 20px; font-weight: 800; color: #0369a1; margin-top: 6px;">${this.formatRupiah(summary.totalManager)}</div>
            <div style="font-size: 11px; color: #0c4a6e; margin-top: 4px;">Hak bagi hasil manajer</div>
          </div>
        </div>

        <!-- BANNER TOTAL KEUNTUNGAN BERSIH -->
        <div style="background: #f8fafc; border-left: 4px solid #16a34a; padding: 12px 18px; border-radius: 6px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
          <div>
            <div style="font-size: 12px; color: #64748b;">Total Laba / Keuntungan Bersih Hari Ini:</div>
            <div style="font-size: 22px; font-weight: 800; color: #16a34a;">${this.formatRupiah(summary.totalKeuntungan)}</div>
          </div>
        </div>

        <!-- TABEL DETAIL PENJUALAN HARIAN DENGAN DETAIL MANAGER & INVESTOR -->
        <h3 style="font-size: 15px; font-weight: 700; color: #1e293b; margin-bottom: 12px;">
          <i class="fa-solid fa-list-check no-print" style="color: #0284c7; margin-right: 6px;"></i> Rincian Produk Terjual (${this.formatTanggalIndo(tanggal)})
        </h3>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width: 4%; text-align: center;">#</th>
                <th style="width: 17%;">Tipe & Merk HP</th>
                <th style="width: 13%;">No. IMEI</th>
                <th style="width: 12%; color: #991b1b;">Harga Beli</th>
                <th style="width: 12%; color: #166534;">Harga Jual</th>
                <th style="width: 11%; color: #15803d;">Keuntungan</th>
                <th style="width: 12%; color: #0369a1; background: #f0f9ff;">Porsi Manajer</th>
                <th style="width: 12%; color: #7c3aed; background: #faf5ff;">Porsi Investor</th>
                <th style="width: 7%;">Metode</th>
                <th class="col-action no-print" style="width: 10%; text-align: center;">Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${items.length > 0 ? items.map((item, idx) => {
                const untung = (Number(item.hargaJual) || 0) - (Number(item.hargaBeli) || 0);
                const manager = item.shareManager !== undefined ? Number(item.shareManager) : Math.round(untung * 0.5);
                const investor = item.shareInvestor !== undefined ? Number(item.shareInvestor) : (untung - manager);

                return `
                  <tr>
                    <td class="col-num" style="text-align: center;">${idx + 1}</td>
                    <td>
                      <strong>${item.merk}</strong> ${item.tipe}
                      <div class="no-print" style="font-size: 11px; color: #64748b;">Kasir: ${item.kasir || 'Manager'}</div>
                    </td>
                    <td><code style="background:#f1f5f9; padding:2px 4px; border-radius:4px; color:#0284c7; font-size:11px;">${item.imei || '-'}</code></td>
                    <td style="color: #b91c1c; font-weight: 600;">${this.formatRupiah(item.hargaBeli, true)}</td>
                    <td style="color: #15803d; font-weight: 700;">${this.formatRupiah(item.hargaJual, true)}</td>
                    <td style="color: #16a34a; font-weight: 800;">+${this.formatRupiah(untung, true)}</td>
                    <td style="background: #f0f9ff; color: #0369a1; font-weight: 700;">${this.formatRupiah(manager, true)}</td>
                    <td style="background: #faf5ff; color: #7c3aed; font-weight: 700;">${this.formatRupiah(investor, true)}</td>
                    <td>
                      <span class="badge" style="background:#f1f5f9; color:#475569; font-size:11px;">
                        ${item.metode || 'Cash'}
                      </span>
                    </td>
                    <td class="col-action no-print" style="text-align: center;">
                      <div class="action-buttons" style="justify-content: center; gap: 4px;">
                        <button class="btn-cyan" style="background:#475569;" title="Cetak Struk" onclick="App.cetakStrukPenjualan(${item.id}, true)">
                          <i class="fa-solid fa-receipt"></i>
                        </button>
                        ${this.isManager() ? `
                          <button class="btn-cyan" title="Edit" onclick="App.editBarangKeluar(${item.id})">
                            <i class="fa-regular fa-pen-to-square"></i>
                          </button>
                          <button class="btn-warning" title="Batal jual (kembali ke stok)" onclick="App.cancelBarangKeluar(${item.id}, '${item.merk} ${item.tipe}')">
                            <i class="fa-solid fa-rotate-left"></i>
                          </button>
                        ` : ''}
                      </div>
                    </td>
                  </tr>
                `;
              }).join('') : `
                <tr>
                  <td colspan="10" style="text-align: center; padding: 25px; color: #94a3b8;">
                    Tidak ada transaksi penjualan HP pada tanggal ${this.formatTanggalIndo(tanggal)}.
                  </td>
                </tr>
              `}
            </tbody>
            ${items.length > 0 ? `
              <tfoot>
                <tr style="background: #f8fafc; font-weight: 800; border-top: 2px solid #cbd5e1;">
                  <td colspan="3" style="text-align: right; padding-right: 10px;">TOTAL:</td>
                  <td style="color: #b91c1c;">${this.formatRupiah(summary.totalModal)}</td>
                  <td style="color: #15803d;">${this.formatRupiah(summary.totalOmset)}</td>
                  <td style="color: #16a34a;">+${this.formatRupiah(summary.totalKeuntungan)}</td>
                  <td style="color: #0369a1; background: #e0f2fe;">${this.formatRupiah(summary.totalManager)}</td>
                  <td style="color: #7c3aed; background: #ede9fe;">${this.formatRupiah(summary.totalInvestor)}</td>
                  <td></td>
                  <td class="col-action no-print"></td>
                </tr>
              </tfoot>
            ` : ''}
          </table>
        </div>
      </div>
    `;
  },

  changeLaporanHarianDate(val) {
    this.laporanHarianDate = val;
    this.render();
  },

  // --------------------------------------------------------------------------
  // MODUL LAPORAN BULANAN (Rekap Bulanan Closing per Tanggal 10 untuk Manajer & Investor)
  // --------------------------------------------------------------------------
  laporanBulananMonth: (function() {
    try {
      return DB.getClosingPeriodRange().cycleMonthStr;
    } catch (e) {
      return new Date().toISOString().split('T')[0].slice(0, 7);
    }
  })(),

  renderLaporanBulanan(container) {
    const bulan = this.laporanBulananMonth; // YYYY-MM
    const summary = DB.getProfitSummary(null, bulan);
    const items = summary.items;
    const period = summary.periodInfo || DB.getClosingPeriodRange(bulan);

    container.innerHTML = `
      <!-- KOP RESMI DOKUMEN CETAK A4 / PDF (Hanya Muncul Pas Print) -->
      <div class="print-only" style="margin-bottom: 12px; border-bottom: 2.5px solid #0f172a; padding-bottom: 8px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-end;">
          <div>
            <div style="font-size: 16pt; font-weight: 800; color: #0f172a; letter-spacing: 1px;">DIJEY CELL</div>
            <div style="font-size: 8.5pt; color: #475569; font-weight: 600;">Point of Sale & Toko Handphone • Laporan Finansial Resmi</div>
          </div>
          <div style="text-align: right; font-size: 8.5pt; color: #334155;">
            <div style="font-weight: 800; font-size: 9pt; color: #0f172a;">LAPORAN PENJUALAN BULANAN</div>
            <div>Periode: <strong>${period.periodLabel}</strong></div>
            <div>Dicetak: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
          </div>
        </div>
      </div>

      <div class="page-title-box no-print">
        <h1 class="page-title">Laporan Bulanan</h1>
        <div class="breadcrumb">
          <a href="#" onclick="App.navigateTo('dashboard')">Dashboard</a> / Laporan Bulanan
        </div>
      </div>

      <div class="card-box">
        <div class="card-title-row no-print" style="flex-wrap: wrap; gap: 10px;">
          <div>
            <h2 class="card-heading" style="margin: 0;">Rekap Bulan ${this.formatBulanTahun(bulan)}</h2>
            <div style="font-size: 12px; color: #0284c7; font-weight: 600; margin-top: 4px;">
              <i class="fa-solid fa-clock-rotate-left"></i> Periode Transaksi: ${period.periodLabel}
            </div>
          </div>
          <div style="display: flex; gap: 8px;">
            <button class="btn-cyan" style="background:#475569;" onclick="window.print()">
              <i class="fa-solid fa-print"></i> Cetak / Simpan PDF
            </button>
          </div>
        </div>

        <!-- Filter Siklus Bulan -->
        <div class="filter-row no-print" style="background: #ffffff; padding: 14px 16px; border-radius: 10px; margin-bottom: 20px; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 6px;">
            <label for="laporanBulananMonthSelect" style="font-weight: 700; font-size: 13.5px; color: #1e293b; margin: 0; display: flex; align-items: center; gap: 6px;">
              <i class="fa-solid fa-calendar-days" style="color: #0284c7;"></i> Pilih Bulan:
            </label>
            <span style="font-size: 12px; background: #e0f2fe; color: #0369a1; padding: 3px 10px; border-radius: 12px; font-weight: 700;">
              <i class="fa-regular fa-calendar-check"></i> Total terjual: <strong>${summary.totalTerjual} unit HP</strong>
            </span>
          </div>
          <div style="width: 100%;">
            <select id="laporanBulananMonthSelect" class="form-control" style="width: 100%; height: 42px; min-height: 42px; font-weight: 600; font-size: 13.5px; background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 8px; padding: 0 12px; cursor: pointer; display: block;" onchange="App.changeLaporanBulananMonth(this.value)">
              ${this.getClosingMonthOptions(this.laporanBulananMonth)}
            </select>
          </div>
        </div>

        <!-- 4 KARTU STATISTIK RINGKASAN BULANAN -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; margin-bottom: 20px;">
          <!-- 1. MODAL (HARGA BELI) -->
          <div style="background: #fef2f2; border: 1.5px solid #f87171; padding: 14px 16px; border-radius: 8px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 11px; color: #991b1b; font-weight: 700; text-transform: uppercase;">Total Modal Keluar</span>
              <i class="fa-solid fa-money-bill-wave no-print" style="color: #dc2626; font-size: 16px;"></i>
            </div>
            <div style="font-size: clamp(16px, 4.5vw, 20px); font-weight: 800; color: #b91c1c; margin-top: 6px; word-break: break-all;">${this.formatRupiah(summary.totalModal)}</div>
            <div style="font-size: 11px; color: #7f1d1d; margin-top: 4px;">Akumulasi ${summary.totalTerjual} unit terjual</div>
          </div>

          <!-- 2. OMSET (HARGA JUAL) -->
          <div style="background: #f0fdf4; border: 1.5px solid #4ade80; padding: 14px 16px; border-radius: 8px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 11px; color: #166534; font-weight: 700; text-transform: uppercase;">Total Omset Penjualan</span>
              <i class="fa-solid fa-cash-register no-print" style="color: #16a34a; font-size: 16px;"></i>
            </div>
            <div style="font-size: clamp(16px, 4.5vw, 20px); font-weight: 800; color: #15803d; margin-top: 6px; word-break: break-all;">${this.formatRupiah(summary.totalOmset)}</div>
            <div style="font-size: 11px; color: #14532d; margin-top: 4px;">Penerimaan omset siklus bulanan</div>
          </div>

          <!-- 3. BAGIAN INVESTOR -->
          <div style="background: #f5f3ff; border: 1.5px solid #a78bfa; padding: 14px 16px; border-radius: 8px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 11px; color: #5b21b6; font-weight: 700; text-transform: uppercase;">Bagi Hasil Investor</span>
              <i class="fa-solid fa-hand-holding-dollar no-print" style="color: #7c3aed; font-size: 16px;"></i>
            </div>
            <div style="font-size: clamp(16px, 4.5vw, 20px); font-weight: 800; color: #6d28d9; margin-top: 6px; word-break: break-all;">${this.formatRupiah(summary.totalInvestor)}</div>
            <div style="font-size: 11px; color: #4c1d95; margin-top: 4px;">Hak dividen investor periode berjalan</div>
          </div>

          <!-- 4. BAGIAN MANAGER -->
          <div style="background: #e0f2fe; border: 1.5px solid #38bdf8; padding: 14px 16px; border-radius: 8px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 11px; color: #075985; font-weight: 700; text-transform: uppercase;">Bagi Hasil Manajer</span>
              <i class="fa-solid fa-user-tie no-print" style="color: #0284c7; font-size: 16px;"></i>
            </div>
            <div style="font-size: clamp(16px, 4.5vw, 20px); font-weight: 800; color: #0369a1; margin-top: 6px; word-break: break-all;">${this.formatRupiah(summary.totalManager)}</div>
            <div style="font-size: 11px; color: #0c4a6e; margin-top: 4px;">Hak bagi hasil manajer operasional</div>
          </div>
        </div>
              <span style="font-size: 11px; color: #075985; font-weight: 700; text-transform: uppercase;">Bagi Hasil Manager (${period.cycleLabel})</span>
              <i class="fa-solid fa-user-tie no-print" style="color: #0284c7; font-size: 16px;"></i>
            </div>
            <div style="font-size: 20px; font-weight: 800; color: #0369a1; margin-top: 6px;">${this.formatRupiah(summary.totalManager)}</div>
            <div style="font-size: 11px; color: #0c4a6e; margin-top: 4px;">Hak profit manager periode cut-off tgl 10</div>
          </div>
        </div>

        <!-- BANNER TOTAL KEUNTUNGAN BERSIH BULANAN -->
        <div style="background: #f8fafc; border-left: 4px solid #2563eb; padding: 12px 18px; border-radius: 6px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
          <div>
            <div style="font-size: 12px; color: #64748b;">Total Laba Kotor Penjualan (${period.periodLabel}):</div>
            <div style="font-size: 22px; font-weight: 800; color: #1d4ed8;">${this.formatRupiah(summary.totalKeuntungan)}</div>
          </div>
        </div>

        <!-- TABEL DETAIL SEMUA TRANSAKSI SEBULAN -->
        <h3 style="font-size: 15px; font-weight: 700; color: #1e293b; margin-bottom: 12px;">
          <i class="fa-solid fa-table-list no-print" style="color: #0284c7; margin-right: 6px;"></i> Rekapitulasi Rinci Transaksi: ${period.cycleLabel} (${period.periodLabel})
        </h3>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width: 4%; text-align: center;">#</th>
                <th style="width: 12%;">Tanggal</th>
                <th style="width: 17%;">Tipe & Merk HP</th>
                <th style="width: 13%;">No. IMEI</th>
                <th style="width: 11%; color: #991b1b;">Harga Beli</th>
                <th style="width: 11%; color: #166534;">Harga Jual</th>
                <th style="width: 10%; color: #15803d;">Keuntungan</th>
                <th style="width: 11%; color: #0369a1; background: #f0f9ff;">Porsi Manajer</th>
                <th style="width: 11%; color: #7c3aed; background: #faf5ff;">Porsi Investor</th>
              </tr>
            </thead>
            <tbody>
              ${items.length > 0 ? items.map((item, idx) => {
                const untung = (Number(item.hargaJual) || 0) - (Number(item.hargaBeli) || 0);
                const manager = item.shareManager !== undefined ? Number(item.shareManager) : Math.round(untung * 0.5);
                const investor = item.shareInvestor !== undefined ? Number(item.shareInvestor) : (untung - manager);

                return `
                  <tr>
                    <td class="col-num" style="text-align: center;">${idx + 1}</td>
                    <td>${this.formatTanggalIndo(item.tanggal)}</td>
                    <td>
                      <strong>${this.escapeHtml(item.merk)}</strong> ${this.escapeHtml(item.tipe)}
                      ${item.keterangan ? `<div style="font-size: 10px; color: #64748b;">${this.escapeHtml(item.keterangan)}</div>` : ''}
                    </td>
                    <td><code style="background:#f1f5f9; padding:2px 4px; border-radius:4px; color:#0284c7; font-size:11px;">${this.escapeHtml(item.imei || '-')}</code></td>
                    <td style="color: #b91c1c; font-weight: 600;">${this.formatRupiah(item.hargaBeli, true)}</td>
                    <td style="color: #15803d; font-weight: 700;">${this.formatRupiah(item.hargaJual, true)}</td>
                    <td style="color: #16a34a; font-weight: 800;">+${this.formatRupiah(untung, true)}</td>
                    <td style="background: #f0f9ff; color: #0369a1; font-weight: 700;">${this.formatRupiah(manager, true)}</td>
                    <td style="background: #faf5ff; color: #7c3aed; font-weight: 700;">${this.formatRupiah(investor, true)}</td>
                  </tr>
                `;
              }).join('') : `
                <tr>
                  <td colspan="9" style="text-align: center; padding: 30px; color: #94a3b8;">
                    Tidak ada transaksi penjualan pada periode ${period.cycleLabel} (${period.periodLabel}).
                  </td>
                </tr>
              `}
            </tbody>
            ${items.length > 0 ? `
              <tfoot>
                <tr style="background: #f8fafc; font-weight: 800; border-top: 2px solid #cbd5e1;">
                  <td colspan="4" style="text-align: right; padding-right: 10px;">TOTAL PERIODE CLOSING (${period.cycleLabel}):</td>
                  <td style="color: #b91c1c;">${this.formatRupiah(summary.totalModal)}</td>
                  <td style="color: #15803d;">${this.formatRupiah(summary.totalOmset)}</td>
                  <td style="color: #16a34a;">+${this.formatRupiah(summary.totalKeuntungan)}</td>
                  <td style="color: #0369a1; background: #e0f2fe;">${this.formatRupiah(summary.totalManager)}</td>
                  <td style="color: #7c3aed; background: #ede9fe;">${this.formatRupiah(summary.totalInvestor)}</td>
                </tr>
              </tfoot>
            ` : ''}
          </table>
        </div>
      </div>
    `;
  },

  changeLaporanBulananMonth(val) {
    this.laporanBulananMonth = val;
    this.render();
  },

  // --------------------------------------------------------------------------
  // MODUL REKAP DATA BARANG READY (Cetak A4 / PDF: Merek, Tipe, IMEI)
  // --------------------------------------------------------------------------
  rekapStokSearchTerm: '',

  renderRekapStokReady(container) {
    const allBarang = DB.getBarang();
    const readyBarang = allBarang.filter(b => (b.status || 'Tersedia') === 'Tersedia' && (b.stok || 1) > 0);

    // Filter jika ada pencarian di layar
    const q = (this.rekapStokSearchTerm || '').toLowerCase();
    const filtered = readyBarang.filter(b => {
      return (
        (b.merk && b.merk.toLowerCase().includes(q)) ||
        (b.tipe && b.tipe.toLowerCase().includes(q)) ||
        (b.imei && b.imei.toLowerCase().includes(q))
      );
    });

    const totalUnit = readyBarang.length;
    const tanggalCetak = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

    container.innerHTML = `
      <!-- KOP RESMI DOKUMEN CETAK A4 / PDF (Hanya Muncul Pas Print) -->
      <div class="print-only" style="margin-bottom: 12px; border-bottom: 2.5px solid #0f172a; padding-bottom: 8px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-end;">
          <div>
            <div style="font-size: 16pt; font-weight: 800; color: #0f172a; letter-spacing: 1px;">DIJEY CELL</div>
            <div style="font-size: 8.5pt; color: #475569; font-weight: 600;">Point of Sale & Toko Handphone • Rekapitulasi Stok Fisik</div>
          </div>
          <div style="text-align: right; font-size: 8.5pt; color: #334155;">
            <div style="font-weight: 800; font-size: 10pt; color: #0f172a;">REKAP DATA STOK READY</div>
            <div>Total Unit Ready: <strong>${totalUnit} Unit</strong></div>
            <div>Tanggal Cetak: ${tanggalCetak}</div>
          </div>
        </div>
      </div>

      <div class="page-title-box no-print">
        <h1 class="page-title">Rekap Stok Ready</h1>
        <div class="breadcrumb">
          <a href="#" onclick="App.navigateTo('dashboard')">Dashboard</a> / <a href="#" onclick="App.navigateTo('data-barang')">Data Produk</a> / Rekap Stok Ready
        </div>
      </div>

      <div class="card-box">
        <div class="card-title-row no-print" style="flex-wrap: wrap; gap: 10px;">
          <div>
            <h2 class="card-heading" style="margin: 0;">Rekap Stok Unit Ready (Tersedia)</h2>
            <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
              Dokumen rekap unit siap cetak A4 / download PDF. Hanya menampilkan Merek, Tipe, dan No. IMEI.
            </div>
          </div>
          <div style="display: flex; gap: 8px;">
            <button class="btn-cyan" style="background:#0284c7; padding: 8px 16px; font-weight: 700;" onclick="window.print()">
              <i class="fa-solid fa-print"></i> Cetak A4 / Download PDF
            </button>
            <button class="btn-secondary" style="background:#64748b; color:#fff;" onclick="App.navigateTo('data-barang')">
              <i class="fa-solid fa-arrow-left"></i> Kembali ke Stok
            </button>
          </div>
        </div>

        <!-- Filter & Info di Web -->
        <div class="no-print" style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <span class="badge" style="background: #e0f2fe; color: #0369a1; font-size: 13px; font-weight: 700; padding: 6px 12px;">
              <i class="fa-solid fa-boxes-stacked"></i> ${totalUnit} Unit HP Tersedia
            </span>
          </div>
          <div class="search-box">
            <span>Filter Cepat:</span>
            <input type="text" value="${this.rekapStokSearchTerm}" placeholder="Cari merk / tipe / imei..." onkeyup="App.handleRekapStokSearch(this.value)" style="min-width: 200px;">
          </div>
        </div>

        <!-- TABEL REKAP KHUSUS CETAK A4 / PDF (Hanya Merek, Tipe, IMEI) -->
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr style="background: #f1f5f9;">
                <th style="width: 6%; text-align: center;">No.</th>
                <th style="width: 28%; text-align: left;">Merek HP</th>
                <th style="width: 36%; text-align: left;">Tipe HP</th>
                <th style="width: 30%; text-align: left;">No. IMEI</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length > 0 ? filtered.map((item, idx) => `
                <tr>
                  <td class="col-num" style="text-align: center; font-weight: 600;">${idx + 1}</td>
                  <td style="font-weight: 700; color: #0f172a;">${this.escapeHtml(item.merk || '-')}</td>
                  <td style="color: #334155; font-weight: 600;">${this.escapeHtml(item.tipe || '-')}</td>
                  <td>
                    <code style="background: #f1f5f9; padding: 2px 6px; border-radius: 4px; color: #0284c7; font-size: 11px; font-family: monospace; font-weight: 700;">
                      ${this.escapeHtml(item.imei || '-')}
                    </code>
                  </td>
                </tr>
              `).join('') : `
                <tr>
                  <td colspan="4" style="text-align: center; padding: 30px; color: #94a3b8;">
                    Tidak ada data stok handphone yang ready.
                  </td>
                </tr>
              `}
            </tbody>
            ${filtered.length > 0 ? `
              <tfoot>
                <tr style="background: #f8fafc; font-weight: 800; border-top: 2px solid #cbd5e1;">
                  <td colspan="3" style="text-align: right; padding-right: 12px;">TOTAL UNIT READY:</td>
                  <td style="color: #0284c7; font-weight: 800;">${filtered.length} Unit</td>
                </tr>
              </tfoot>
            ` : ''}
          </table>
        </div>
      </div>
    `;
  },

  handleRekapStokSearch(query) {
    this.rekapStokSearchTerm = query;
    this.renderRekapStokReady(document.getElementById('appContent'));
  },

  // --------------------------------------------------------------------------
  // MODUL BACKUP & RESTORE DATABASE (SOLUSI KEHILANGAN DATA)
  // --------------------------------------------------------------------------
  renderBackupRestore(container) {
    const isAuthorized = this.canEdit();
    const financial = DB.getFinancials();
    const totalTrx = DB.getBarang().length + DB.getBarangMasuk().length + DB.getBarangKeluar().length + DB.getServis().length + DB.getCashFlow().length;

    container.innerHTML = `
      <div class="page-title-box">
        <h1 class="page-title">Backup & Restore Data</h1>
        <div class="breadcrumb">
          <a href="#" onclick="App.navigateTo('dashboard')">Dashboard</a> / Backup & Restore
        </div>
      </div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 20px;">
        <!-- Card 1: Export / Unduh Backup -->
        <div class="card-box">
          <div class="card-title-row">
            <h2 class="card-heading" style="color: #0284c7;">
              <i class="fa-solid fa-cloud-arrow-down" style="margin-right: 6px;"></i> Backup Data Toko
            </h2>
          </div>
          <p style="font-size: 13px; color: #64748b; line-height: 1.6; margin-bottom: 16px;">
            Unduh seluruh rekaman database (Data Barang, IMEI, Transaksi Penjualan, Pembelian, Jasa Servis, Buku Kas, dan Akun) ke dalam 1 file cadangan <code>.json</code>.
          </p>

          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; padding: 12px; border-radius: 6px; font-size: 13px; color: #166534; margin-bottom: 20px;">
            <div><strong>Status Penyimpanan Saat Ini:</strong></div>
            <div style="margin-top: 4px;">• Total Transaksi & Entri: <strong>${totalTrx} data</strong></div>
            <div>• Total Aset & Saldo: <strong>${this.formatRupiah(financial.totalSaldo)}</strong></div>
          </div>

          <button class="btn-primary" style="width: 100%; padding: 12px; font-size: 14px;" onclick="App.downloadBackupFile()">
            <i class="fa-solid fa-download"></i> Unduh File Backup (.json)
          </button>
        </div>

        <!-- Card 2: Import / Pulihkan Data -->
        <div class="card-box">
          <div class="card-title-row">
            <h2 class="card-heading" style="color: #16a34a;">
              <i class="fa-solid fa-cloud-arrow-up" style="margin-right: 6px;"></i> Restore / Pulihkan Data
            </h2>
          </div>
          <p style="font-size: 13px; color: #64748b; line-height: 1.6; margin-bottom: 16px;">
            Gunakan file cadangan <code>.json</code> yang pernah Anda unduh untuk memulihkan seluruh data toko ke perangkat baru atau setelah browser di-reset.
          </p>

          ${isAuthorized ? `
            <div class="form-group" style="margin-bottom: 20px;">
              <label style="font-weight: 600; font-size: 13px;">Pilih File Cadangan Backup:</label>
              <input type="file" id="fileRestoreInput" accept=".json" class="form-control" style="padding: 8px;">
            </div>

            <button class="btn-cyan" style="width: 100%; padding: 12px; font-size: 14px;" onclick="App.processRestoreFile()">
              <i class="fa-solid fa-rotate-right"></i> Pulihkan Database Sekarang
            </button>
          ` : `
            <div style="background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; padding: 12px; border-radius: 6px; font-size: 12px;">
              <i class="fa-solid fa-lock"></i> Hanya Owner Toko yang diizinkan melakukan restore database.
            </div>
          `}
        </div>

        <!-- Card 3: Reset Data Dummy / Kosongkan Database -->
        <div class="card-box">
          <div class="card-title-row">
            <h2 class="card-heading" style="color: #dc2626;">
              <i class="fa-solid fa-trash-can" style="margin-right: 6px;"></i> Reset / Kosongkan Data
            </h2>
          </div>
          <p style="font-size: 13px; color: #64748b; line-height: 1.6; margin-bottom: 16px;">
            Kosongkan seluruh data dummy (stok barang, riwayat barang masuk/keluar, transaksi servis, dan buku kas) menjadi bersih 0 data. Akun login tetap aman.
          </p>

          <div style="background: #fff7ed; border: 1px solid #fed7aa; padding: 12px; border-radius: 6px; font-size: 12.5px; color: #c2410c; margin-bottom: 20px;">
            <i class="fa-solid fa-triangle-exclamation"></i> <strong>Perhatian:</strong> Data dummy akan dihapus bersih sehingga sistem siap digunakan untuk operasional toko nyata dari nol.
          </div>

          <button class="btn-danger" style="width: 100%; padding: 12px; font-size: 14px; background: #dc2626; border-color: #dc2626;" onclick="App.resetDataKosong()">
            <i class="fa-solid fa-rotate-left"></i> Kosongkan Seluruh Data Dummy (0 Data)
          </button>
        </div>
      </div>
    `;
  },

  resetDataKosong() {
    this.showConfirmModal(
      "Konfirmasi Reset Data Dummy",
      "Apakah Anda yakin ingin mengosongkan seluruh data dummy? Stok produk dan semua transaksi akan dibersihkan (0 unit & 0 transaksi) sehingga sistem siap diisi data asli toko dari awal.",
      () => {
        DB.resetToCleanZero();
        this.showToast("Seluruh data dummy berhasil dibersihkan! Sistem kini dalam keadaan bersih (0 data).", "success");
        setTimeout(() => {
          this.navigateTo('dashboard');
        }, 600);
      }
    );
  },

  downloadBackupFile() {
    const jsonStr = DB.exportDatabaseJSON();
    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `BACKUP_DIJEY_CELL_${dateStr}.json`;

    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    this.showToast(`File backup "${filename}" berhasil diunduh! Simpan file ini di flashdisk / Google Drive.`, "success");
  },

  processRestoreFile() {
    const fileInput = document.getElementById('fileRestoreInput');
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
      this.showToast("Silakan pilih file backup .json terlebih dahulu!", "danger");
      return;
    }

    const file = fileInput.files[0];
    const reader = new FileReader();

    reader.onload = (e) => {
      const content = e.target.result;
      this.showConfirmModal(
        "Konfirmasi Pulihkan Data",
        `Apakah Anda yakin ingin menimpa data saat ini dengan file cadangan "${file.name}"? Tindakan ini akan memperbarui data sistem.`,
        () => {
          const res = DB.importDatabaseJSON(content);
          if (res.success) {
            this.showToast("Database berhasil dipulihkan secara utuh!", "success");
            setTimeout(() => {
              window.location.reload();
            }, 1000);
          } else {
            this.showToast(`Gagal memulihkan database: ${res.error}`, "danger");
          }
        }
      );
    };

    reader.readAsText(file);
  },

  // --------------------------------------------------------------------------
  // MODALS & NOTIFICATIONS
  // --------------------------------------------------------------------------
  showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icon = type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation';
    const color = type === 'success' ? 'var(--success-color)' : 'var(--danger-color)';

    toast.innerHTML = `
      <i class="fa-solid ${icon}" style="color: ${color}; font-size: 16px;"></i>
      <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(50px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  },

  showConfirmModal(title, message, onConfirm) {
    const modal = document.getElementById('confirmModal');
    const modalTitle = document.getElementById('confirmModalTitle');
    const modalBody = document.getElementById('confirmModalBody');
    const btnConfirm = document.getElementById('btnConfirmAction');
    const btnCancel = document.getElementById('btnCancelAction');

    if (!modal) return;

    modalTitle.textContent = title;
    modalBody.textContent = message;

    modal.classList.add('active');

    const handleConfirm = () => {
      cleanup();
      onConfirm();
    };

    const handleCancel = () => {
      cleanup();
    };

    const cleanup = () => {
      modal.classList.remove('active');
      btnConfirm.removeEventListener('click', handleConfirm);
      btnCancel.removeEventListener('click', handleCancel);
    };

    btnConfirm.addEventListener('click', handleConfirm);
    btnCancel.addEventListener('click', handleCancel);
  }
};

// Expose globally for HTML onclick triggers
window.App = App;

// Global error catcher to prevent silent white-screen bug
window.addEventListener('error', (e) => {
  console.error("Dijey POS Window Error Caught:", e);
  const content = document.getElementById('appContent');
  if (content && content.children.length === 0) {
    content.innerHTML = `
      <div style="padding: 24px; background: #fff; border-radius: 8px; margin: 20px; box-shadow: 0 4px 12px rgba(0,0,0,0.08);">
        <h3 style="color: #0284c7; margin-bottom: 8px;">Memulihkan Tampilan Sistem...</h3>
        <p style="color: #64748b; font-size: 13px;">Sedang memuat data Dijey Cell. Jika tidak muncul dalam 3 detik, klik tombol di bawah:</p>
        <button class="btn-primary" style="margin-top: 10px;" onclick="localStorage.removeItem('dijey_data_version'); location.reload();">
          Segarkan Data & Mulai Ulang
        </button>
      </div>
    `;
    setTimeout(() => {
      try { App.init(); } catch(err) {}
    }, 500);
  }
});

// Initialize application on DOM ready or immediately if already loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    App.init();
  });
} else {
  App.init();
}
