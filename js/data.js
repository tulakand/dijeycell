// ==========================================================================
// DIJEY CELL POS - DATABASE & INITIAL SEED DATA
// Clean initial state (0 dummy products/transactions) ready for production
// ==========================================================================

const DEFAULT_USERS = [
  {
    id: 1,
    nama: "Dijey Cell",
    username: "dijey",
    password: "123",
    noHp: "081234567890",
    email: "manager@dijeycell.com",
    role: "Manager"
  },
  {
    id: 2,
    nama: "Eka Imam Maulana",
    username: "eka imam",
    password: "123",
    noHp: "081234567899",
    email: "ekaimam@dijeycell.com",
    role: "Investor"
  }
];

// DATA BERSIH (0 DUMMY STOK & 0 DUMMY TRANSAKSI PENJUALAN)
const DEFAULT_BARANG = [];
const DEFAULT_BARANG_MASUK = [];
const DEFAULT_BARANG_KELUAR = [];
const DEFAULT_SERVIS = [];
const DEFAULT_CASH_FLOW = [];

const DB_STORAGE_VERSION = "dijey_data_v28_bersih_nol";

// Helper to initialize and retrieve from localStorage
const DB = {
  checkVersion() {
    try {
      if (localStorage.getItem("dijey_data_version") !== DB_STORAGE_VERSION) {
        localStorage.setItem("dijey_barang_v4", JSON.stringify(DEFAULT_BARANG));
        localStorage.setItem("dijey_barang_masuk_v4", JSON.stringify(DEFAULT_BARANG_MASUK));
        localStorage.setItem("dijey_barang_keluar_v4", JSON.stringify(DEFAULT_BARANG_KELUAR));
        localStorage.setItem("dijey_servis_v1", JSON.stringify(DEFAULT_SERVIS));
        localStorage.setItem("dijey_cash_v3", JSON.stringify(DEFAULT_CASH_FLOW));
        localStorage.setItem("dijey_data_version", DB_STORAGE_VERSION);
      }
    } catch (e) {
      console.warn("Storage checkVersion error:", e);
    }
  },

  // Reset database langsung ke kosong bersih
  resetToCleanZero() {
    try {
      localStorage.setItem("dijey_barang_v4", JSON.stringify([]));
      localStorage.setItem("dijey_barang_masuk_v4", JSON.stringify([]));
      localStorage.setItem("dijey_barang_keluar_v4", JSON.stringify([]));
      localStorage.setItem("dijey_servis_v1", JSON.stringify([]));
      localStorage.setItem("dijey_cash_v3", JSON.stringify([]));
      localStorage.setItem("dijey_data_version", DB_STORAGE_VERSION);
      return true;
    } catch (e) {
      console.warn("resetToCleanZero error:", e);
      return false;
    }
  },

  getUsers() {
    this.checkVersion();
    try {
      const data = localStorage.getItem("dijey_users_v4");
      if (!data) {
        localStorage.setItem("dijey_users_v4", JSON.stringify(DEFAULT_USERS));
        return DEFAULT_USERS;
      }
      const parsed = JSON.parse(data);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        localStorage.setItem("dijey_users_v4", JSON.stringify(DEFAULT_USERS));
        return DEFAULT_USERS;
      }
      // Pastikan hanya berisi Dijey Cell (Manager) dan Eka Imam Maulana (Investor)
      const validUsers = parsed.filter(u => {
        const n = (u.nama || '').toLowerCase();
        const un = (u.username || '').toLowerCase();
        return n.includes('dijey') || n.includes('eka') || un === 'dijey' || un === 'eka imam' || un === 'manager' || un === 'investor';
      });
      if (validUsers.length === 0) {
        localStorage.setItem("dijey_users_v4", JSON.stringify(DEFAULT_USERS));
        return DEFAULT_USERS;
      }
      return validUsers.map(u => {
        let role = (u.role || '').toLowerCase() === 'investor' ? 'Investor' : 'Manager';
        let nama = u.nama;
        let username = u.username;
        if (role === 'Manager') {
          nama = "Dijey Cell";
          username = "dijey";
        } else if (role === 'Investor') {
          nama = "Eka Imam Maulana";
          username = "eka imam";
        }
        return {
          ...u,
          nama,
          username,
          role,
          password: u.password !== undefined && u.password !== '' ? String(u.password) : "123"
        };
      });
    } catch (e) {
      return DEFAULT_USERS;
    }
  },
  saveUsers(users) {
    try {
      localStorage.setItem("dijey_users_v4", JSON.stringify(users));
    } catch (e) {}
  },

  getBarang() {
    this.checkVersion();
    try {
      const data = localStorage.getItem("dijey_barang_v4");
      if (!data) {
        localStorage.setItem("dijey_barang_v4", JSON.stringify(DEFAULT_BARANG));
        return DEFAULT_BARANG;
      }
      const parsed = JSON.parse(data);
      if (!Array.isArray(parsed)) {
        localStorage.setItem("dijey_barang_v4", JSON.stringify(DEFAULT_BARANG));
        return DEFAULT_BARANG;
      }
      return parsed.map(b => ({
        ...b,
        hargaBeli: Number(b.hargaBeli) || 0,
        stok: b.stok !== undefined && !isNaN(Number(b.stok)) ? Number(b.stok) : 1,
        status: b.status || 'Tersedia'
      }));
    } catch (e) {
      return DEFAULT_BARANG;
    }
  },
  saveBarang(barang) {
    try {
      localStorage.setItem("dijey_barang_v4", JSON.stringify(barang));
    } catch (e) {}
  },

  getBarangMasuk() {
    this.checkVersion();
    try {
      const data = localStorage.getItem("dijey_barang_masuk_v4");
      if (!data) {
        localStorage.setItem("dijey_barang_masuk_v4", JSON.stringify(DEFAULT_BARANG_MASUK));
        return DEFAULT_BARANG_MASUK;
      }
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) ? parsed : DEFAULT_BARANG_MASUK;
    } catch (e) {
      return DEFAULT_BARANG_MASUK;
    }
  },
  saveBarangMasuk(data) {
    try {
      localStorage.setItem("dijey_barang_masuk_v4", JSON.stringify(data));
    } catch (e) {}
  },

  getBarangKeluar() {
    this.checkVersion();
    try {
      const data = localStorage.getItem("dijey_barang_keluar_v4");
      if (!data) {
        localStorage.setItem("dijey_barang_keluar_v4", JSON.stringify(DEFAULT_BARANG_KELUAR));
        return DEFAULT_BARANG_KELUAR;
      }
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) ? parsed : DEFAULT_BARANG_KELUAR;
    } catch (e) {
      return DEFAULT_BARANG_KELUAR;
    }
  },
  saveBarangKeluar(data) {
    try {
      localStorage.setItem("dijey_barang_keluar_v4", JSON.stringify(data));
    } catch (e) {}
  },

  getCashFlow() {
    this.checkVersion();
    try {
      const data = localStorage.getItem("dijey_cash_v3");
      if (!data) {
        localStorage.setItem("dijey_cash_v3", JSON.stringify(DEFAULT_CASH_FLOW));
        return DEFAULT_CASH_FLOW;
      }
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) ? parsed : DEFAULT_CASH_FLOW;
    } catch (e) {
      return DEFAULT_CASH_FLOW;
    }
  },
  saveCashFlow(data) {
    try {
      localStorage.setItem("dijey_cash_v3", JSON.stringify(data));
    } catch (e) {}
  },

  getServis() {
    this.checkVersion();
    try {
      const data = localStorage.getItem("dijey_servis_v1");
      if (!data) {
        localStorage.setItem("dijey_servis_v1", JSON.stringify(DEFAULT_SERVIS));
        return DEFAULT_SERVIS;
      }
      const parsed = JSON.parse(data);
      return Array.isArray(parsed) ? parsed : DEFAULT_SERVIS;
    } catch (e) {
      return DEFAULT_SERVIS;
    }
  },
  saveServis(data) {
    try {
      localStorage.setItem("dijey_servis_v1", JSON.stringify(data));
    } catch (e) {}
  },

  getSalesSummary(month = null) {
    let list = this.getBarangKeluar();
    if (month) {
      const period = this.getClosingPeriodRange(month);
      list = list.filter(item => item.tanggal && item.tanggal >= period.startDate && item.tanggal <= period.endDate);
    }
    const totalOmset = list.reduce((sum, item) => sum + (Number(item.hargaJual) || 0), 0);
    const totalModal = list.reduce((sum, item) => sum + (Number(item.hargaBeli) || 0), 0);
    const labaPenjualan = totalOmset - totalModal;

    return {
      totalOmset,
      totalModal,
      labaPenjualan,
      totalTransaksi: list.length
    };
  },

  getServisSummary(month = null) {
    let list = this.getServis();
    if (month) {
      list = list.filter(item => item.tanggalMasuk && item.tanggalMasuk.startsWith(month));
    }
    // Servis yang sudah selesai / lunas
    const selesaiList = list.filter(item => item.status === 'Selesai');
    const totalPendapatanServis = selesaiList.reduce((sum, item) => sum + (Number(item.totalBiaya) || 0), 0);
    const totalModalPart = selesaiList.reduce((sum, item) => sum + (Number(item.biayaPart) || 0), 0);
    const labaServis = totalPendapatanServis - totalModalPart;

    return {
      totalPendapatanServis,
      totalModalPart,
      labaServis,
      totalServis: list.length,
      selesaiCount: selesaiList.length,
      prosesCount: list.filter(item => item.status === 'Proses' || item.status === 'Menunggu Part').length
    };
  },

  getCashSummary(month = null) {
    let list = this.getCashFlow();
    if (month) {
      list = list.filter(item => item.tanggal && item.tanggal.startsWith(month));
    }
    const totalPemasukan = list.reduce((sum, item) => sum + (Number(item.pemasukan) || 0), 0);
    const totalPengeluaran = list.reduce((sum, item) => sum + (Number(item.pengeluaran) || 0), 0);
    const saldoTerakhir = totalPemasukan - totalPengeluaran;

    return {
      totalPemasukan,
      totalPengeluaran,
      saldoTerakhir
    };
  },

  // Menghitung siklus closing bulanan per tanggal 10
  // Contoh: Closing 10 November 2026 mencakup transaksi: 11 Oktober 2026 s/d 10 November 2026
  getClosingPeriodRange(yearMonthStr = null) {
    let targetYear, targetMonth;
    if (yearMonthStr && typeof yearMonthStr === 'string' && yearMonthStr.includes('-')) {
      const parts = yearMonthStr.split('-');
      targetYear = parseInt(parts[0], 10);
      targetMonth = parseInt(parts[1], 10);
    } else {
      const now = new Date();
      targetYear = now.getFullYear();
      const curMonth = now.getMonth() + 1; // 1-12
      const curDay = now.getDate();
      if (curDay > 10) {
        if (curMonth === 12) {
          targetYear++;
          targetMonth = 1;
        } else {
          targetMonth = curMonth + 1;
        }
      } else {
        targetMonth = curMonth;
      }
    }

    const endD = new Date(targetYear, targetMonth - 1, 10);
    let prevYear = targetYear;
    let prevMonth = targetMonth - 1;
    if (prevMonth === 0) {
      prevYear--;
      prevMonth = 12;
    }
    const startD = new Date(prevYear, prevMonth - 1, 11);

    const startDate = `${startD.getFullYear()}-${String(startD.getMonth() + 1).padStart(2, '0')}-11`;
    const endDate = `${endD.getFullYear()}-${String(endD.getMonth() + 1).padStart(2, '0')}-10`;
    const cycleMonthStr = `${endD.getFullYear()}-${String(endD.getMonth() + 1).padStart(2, '0')}`;

    const monthsName = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    const cycleLabel = `Closing 10 ${monthsName[endD.getMonth()]} ${endD.getFullYear()}`;
    const periodLabel = `11 ${monthsName[startD.getMonth()]} ${startD.getFullYear()} s/d 10 ${monthsName[endD.getMonth()]} ${endD.getFullYear()}`;
    const shortPeriodLabel = `11 ${monthsName[startD.getMonth()].slice(0, 3)} - 10 ${monthsName[endD.getMonth()].slice(0, 3)} ${endD.getFullYear()}`;

    return {
      startDate,
      endDate,
      cycleMonthStr,
      cycleLabel,
      periodLabel,
      shortPeriodLabel
    };
  },

  // Mendapatkan notifikasi pengingat closing bulanan per tanggal 10
  getClosingNotice(dateObj = new Date()) {
    const day = dateObj.getDate();
    const year = dateObj.getFullYear();
    const month = dateObj.getMonth(); // 0-indexed

    // Tentukan tanggal closing terdekat (jatuh pada tanggal 10)
    let targetClosingDate;
    if (day <= 10) {
      targetClosingDate = new Date(year, month, 10);
    } else {
      targetClosingDate = new Date(year, month + 1, 10);
    }

    const todayZero = new Date(year, month, day);
    const targetZero = new Date(targetClosingDate.getFullYear(), targetClosingDate.getMonth(), targetClosingDate.getDate());
    const diffTime = targetZero.getTime() - todayZero.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    const monthsName = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    const targetMonthName = monthsName[targetClosingDate.getMonth()];
    const targetLabel = `10 ${targetMonthName} ${targetClosingDate.getFullYear()}`;

    // Status mendekati closing jika sisa hari <= 4 hari (yaitu tanggal 6 s/d 10)
    const isNearClosing = (diffDays >= 0 && diffDays <= 4);
    const isClosingDay = (diffDays === 0);

    let title = "";
    let message = "";
    let level = "info"; // "danger", "warning", "info"

    if (isClosingDay) {
      level = "danger";
      title = `Hari Ini Tanggal Closing (${targetLabel})!`;
      message = `Hari ini adalah batas akhir siklus transaksi bulan ini. Pastikan seluruh transaksi penjualan telah diinput untuk rekap bagi hasil Manager & Investor.`;
    } else if (diffDays === 1) {
      level = "warning";
      title = `Besok Tanggal Closing (H-1)!`;
      message = `Periode transaksi bulanan akan ditutup besok pada ${targetLabel}. Mohon periksa kelengkapan data penjualan unit.`;
    } else if (diffDays <= 4) {
      level = "warning";
      title = `Mendekati Tanggal Closing (${diffDays} Hari Lagi)`;
      message = `Siklus transaksi bulanan akan ditutup pada ${targetLabel}. Tersisa ${diffDays} hari lagi menuju waktu closing.`;
    } else {
      level = "info";
      title = `Siklus Transaksi Berjalan`;
      message = `Periode closing berikutnya adalah ${targetLabel} (${diffDays} hari lagi).`;
    }

    return {
      diffDays,
      isNearClosing,
      isClosingDay,
      targetLabel,
      title,
      message,
      level
    };
  },

  getProfitSummary(filterDate = null, filterMonth = null, filterRange = null) {
    try {
      let raw = this.getBarangKeluar();
      let list = Array.isArray(raw) ? raw.filter(item => item && typeof item === 'object' && item.status !== 'Dibatalkan') : [];
      let periodInfo = null;

      if (filterDate) {
        list = list.filter(item => item.tanggal === filterDate);
      } else if (filterRange && filterRange.startDate && filterRange.endDate) {
        list = list.filter(item => item.tanggal && item.tanggal >= filterRange.startDate && item.tanggal <= filterRange.endDate);
        periodInfo = filterRange;
      } else if (filterMonth) {
        // Otomatis gunakan siklus closing bulanan per tanggal 10
        periodInfo = this.getClosingPeriodRange(filterMonth);
        list = list.filter(item => item.tanggal && item.tanggal >= periodInfo.startDate && item.tanggal <= periodInfo.endDate);
      }

      const totalTerjual = list.length;
      const totalModal = list.reduce((sum, item) => sum + (Number(item.hargaBeli) || 0), 0);
      const totalOmset = list.reduce((sum, item) => sum + (Number(item.hargaJual) || 0), 0);
      const totalKeuntungan = totalOmset - totalModal;
      const totalManager = list.reduce((sum, item) => {
        if (item.shareManager !== undefined && item.shareManager !== null) return sum + (Number(item.shareManager) || 0);
        const untung = (Number(item.hargaJual) || 0) - (Number(item.hargaBeli) || 0);
        return sum + Math.round(untung * 0.5);
      }, 0);
      const totalInvestor = list.reduce((sum, item) => {
        if (item.shareInvestor !== undefined && item.shareInvestor !== null) return sum + (Number(item.shareInvestor) || 0);
        const untung = (Number(item.hargaJual) || 0) - (Number(item.hargaBeli) || 0);
        return sum + (untung - Math.round(untung * 0.5));
      }, 0);

      return {
        totalTerjual,
        totalModal,
        totalOmset,
        totalKeuntungan,
        totalManager,
        totalInvestor,
        periodInfo,
        items: list
      };
    } catch (e) {
      console.warn("getProfitSummary error fallback:", e);
      return {
        totalTerjual: 0,
        totalModal: 0,
        totalOmset: 0,
        totalKeuntungan: 0,
        totalManager: 0,
        totalInvestor: 0,
        periodInfo: null,
        items: []
      };
    }
  },

  getFinancials() {
    try {
      const rawBarang = this.getBarang();
      const allBarang = Array.isArray(rawBarang) ? rawBarang : [];

      // HANYA barang yang READY (Status 'Tersedia' dan stok > 0)
      const readyBarang = allBarang.filter(item => (item.status || 'Tersedia') === 'Tersedia' && (Number(item.stok) || 0) > 0);

      // Total Assets = Modal tertanam khusus di unit yang MASIH READY
      const totalAssets = readyBarang.reduce((sum, item) => sum + ((Number(item.hargaBeli) || 0) * (Number(item.stok) || 1)), 0);

      // Total Stok Ready = Jumlah fisik unit yang MASIH READY
      const totalStok = readyBarang.reduce((sum, item) => sum + (Number(item.stok) || 1), 0);

      // Cash on Hand = saldo akhir semua cash flow
      const cashSummary = this.getCashSummary() || { saldoTerakhir: 0 };
      const cashOnHand = Number(cashSummary.saldoTerakhir) || 0;

      // Rincian Saldo Kas Tunai Fisik vs Rekening Transfer / QRIS
      const rawCash = this.getCashFlow();
      const allCash = Array.isArray(rawCash) ? rawCash : [];
      const cashTunai = allCash.reduce((sum, item) => {
        if (!item) return sum;
        const isNonTunai = (item.metode || '').toLowerCase() === 'transfer' || (item.metode || '').toLowerCase() === 'qris';
        if (isNonTunai) return sum;
        return sum + ((Number(item.pemasukan) || 0) - (Number(item.pengeluaran) || 0));
      }, 0);

      const cashBank = allCash.reduce((sum, item) => {
        if (!item) return sum;
        const isNonTunai = (item.metode || '').toLowerCase() === 'transfer' || (item.metode || '').toLowerCase() === 'qris';
        if (isNonTunai) return sum;
        return sum + ((Number(item.pemasukan) || 0) - (Number(item.pengeluaran) || 0));
      }, 0);

      const totalSaldo = totalAssets + cashOnHand;

      return {
        totalAssets,
        cashOnHand,
        cashTunai,
        cashBank,
        totalSaldo,
        totalStok
      };
    } catch (e) {
      console.warn("getFinancials fallback:", e);
      return {
        totalAssets: 0,
        cashOnHand: 0,
        cashTunai: 0,
        cashBank: 0,
        totalSaldo: 0,
        totalStok: 0
      };
    }
  },

  // Export seluruh database ke format JSON
  exportDatabaseJSON() {
    return JSON.stringify({
      version: "1.0",
      exportDate: new Date().toISOString(),
      storeName: "DIJEY CELL POS",
      users: this.getUsers(),
      barang: this.getBarang(),
      barangMasuk: this.getBarangMasuk(),
      barangKeluar: this.getBarangKeluar(),
      cashFlow: this.getCashFlow(),
      servis: this.getServis()
    }, null, 2);
  },

  // Import database dari file JSON dengan validasi skema ketat
  importDatabaseJSON(jsonString) {
    try {
      if (!jsonString || typeof jsonString !== 'string') {
        return { success: false, error: 'File cadangan kosong atau tidak valid.' };
      }
      const data = JSON.parse(jsonString);
      if (!data || typeof data !== 'object') {
        return { success: false, error: 'Format file JSON tidak sah.' };
      }

      // Verifikasi identitas cadangan Dijey Cell
      if (data.storeName && !String(data.storeName).toUpperCase().includes('DIJEY')) {
        return { success: false, error: 'File bukan cadangan database resmi Dijey Cell POS.' };
      }

      // Validasi tiap entitas adalah Array yang valid
      if (data.users) {
        if (!Array.isArray(data.users)) return { success: false, error: 'Data users dalam file cadangan tidak valid.' };
        this.saveUsers(data.users);
      }
      if (data.barang) {
        if (!Array.isArray(data.barang)) return { success: false, error: 'Data barang dalam file cadangan tidak valid.' };
        this.saveBarang(data.barang);
      }
      if (data.barangMasuk) {
        if (!Array.isArray(data.barangMasuk)) return { success: false, error: 'Data barang masuk dalam file cadangan tidak valid.' };
        this.saveBarangMasuk(data.barangMasuk);
      }
      if (data.barangKeluar) {
        if (!Array.isArray(data.barangKeluar)) return { success: false, error: 'Data barang keluar dalam file cadangan tidak valid.' };
        this.saveBarangKeluar(data.barangKeluar);
      }
      if (data.cashFlow) {
        if (!Array.isArray(data.cashFlow)) return { success: false, error: 'Data cash flow dalam file cadangan tidak valid.' };
        this.saveCashFlow(data.cashFlow);
      }
      if (data.servis) {
        if (!Array.isArray(data.servis)) return { success: false, error: 'Data servis dalam file cadangan tidak valid.' };
        this.saveServis(data.servis);
      }
      return { success: true };
    } catch (e) {
      return { success: false, error: 'Gagal memproses file JSON: ' + e.message };
    }
  }
};
