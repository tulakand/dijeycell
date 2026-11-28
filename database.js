const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const fs = require('node:fs');

const dbPath = path.join(__dirname, 'dijey_pos.db');
const db = new DatabaseSync(dbPath);

// Settings for FAT32 / USB / Removable drive compatibility & high performance
db.exec(`
  PRAGMA journal_mode = MEMORY;
  PRAGMA synchronous = OFF;
  PRAGMA temp_store = MEMORY;
  PRAGMA cache_size = -64000;
  PRAGMA foreign_keys = ON;
`);

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    username TEXT UNIQUE NOT NULL,
    no_hp TEXT,
    email TEXT,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'Pegawai',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS barang (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kode_barang TEXT,
    merk_hp TEXT NOT NULL,
    tipe_hp TEXT NOT NULL,
    harga_beli REAL NOT NULL,
    harga_jual REAL NOT NULL DEFAULT 0,
    stok INTEGER NOT NULL DEFAULT 1,
    keterangan TEXT,
    status TEXT NOT NULL DEFAULT 'Tersedia',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS transaksi_masuk (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    no_transaksi TEXT,
    tanggal TEXT NOT NULL,
    merk_hp TEXT NOT NULL,
    tipe_hp TEXT NOT NULL,
    harga_beli REAL NOT NULL,
    keterangan TEXT,
    supplier TEXT,
    created_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS transaksi_keluar (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    no_transaksi TEXT,
    tanggal TEXT NOT NULL,
    merk_hp TEXT NOT NULL,
    tipe_hp TEXT NOT NULL,
    harga_beli REAL NOT NULL,
    harga_jual REAL NOT NULL,
    keuntungan REAL NOT NULL DEFAULT 0,
    share_manager REAL NOT NULL DEFAULT 0,
    share_investor REAL NOT NULL DEFAULT 0,
    keterangan TEXT,
    nama_pembeli TEXT DEFAULT 'Pelanggan',
    metode_pembayaran TEXT DEFAULT 'Tunai',
    status TEXT DEFAULT 'Selesai',
    created_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS cash_flow (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tanggal TEXT NOT NULL,
    keterangan TEXT NOT NULL,
    pemasukan REAL NOT NULL DEFAULT 0,
    pengeluaran REAL NOT NULL DEFAULT 0,
    catatan TEXT DEFAULT '-',
    created_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Seed Users
const userCount = db.prepare('SELECT count(*) as count FROM users').get().count;
if (userCount === 0) {
  db.exec("DELETE FROM users WHERE username NOT IN ('manager', 'investor', 'dijey', 'eka imam')");
  const insertUser = db.prepare(`
    INSERT OR REPLACE INTO users (id, name, username, no_hp, email, password, role)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertUser.run(1, 'Dijey Cell', 'dijey', '081234567890', 'manager@dijeycell.com', '123', 'Manager');
  insertUser.run(2, 'Eka Imam Maulana', 'eka imam', '081234567899', 'ekaimam@dijeycell.com', '123', 'Investor');
}

// Bersihkan data barang & transaksi dummy agar siap digunakan real
db.exec(`
  DELETE FROM barang;
  DELETE FROM transaksi_masuk;
  DELETE FROM transaksi_keluar;
  DELETE FROM servis;
  DELETE FROM cash_flow;
`);
    VALUES (?, ?, ?, ?, ?, ?, ?, 'Tersedia')
  `);

  sampleItems.forEach((item, idx) => {
    const kode = 'BRG-' + String(idx + 1).padStart(4, '0');
    const hargaJual = Math.round(item.beli * 1.15);
    insertBarang.run(kode, item.merk, item.tipe, item.beli, hargaJual, 1, item.ket);
  });
}

// Seed Transaksi Masuk (101 entries matching Screenshot 1 & 2)
const masukCount = db.prepare('SELECT count(*) as count FROM transaksi_masuk').get().count;
if (masukCount === 0) {
  const insertMasuk = db.prepare(`
    INSERT INTO transaksi_masuk (no_transaksi, tanggal, merk_hp, tipe_hp, harga_beli, keterangan, supplier, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const initialMasukList = [
    { tanggal: '30 October 2026', merk: 'iPhone', tipe: '15 Pro 128', beli: 9700, ket: 'Full. Bh96 imam bray' },
    { tanggal: '30 October 2026', merk: 'iPhone', tipe: '11 128GB', beli: 2600, ket: 'Full. Inter iMam' },
    { tanggal: '30 October 2026', merk: 'Oppo', tipe: 'A54 4/128', beli: 1500, ket: 'Full. b096' },
    { tanggal: '29 October 2026', merk: 'iPhone', tipe: '13 Pro 256', beli: 6300, ket: 'Full. Inter iMam' },
    { tanggal: '29 October 2026', merk: 'Samsung', tipe: 'Tab A9+ 8/128', beli: 2100, ket: 'Full. 0373' },
    { tanggal: '29 October 2026', merk: 'Vivo', tipe: 'Y05 4/128', beli: 1600, ket: 'Full. 8015' },
    { tanggal: '29 October 2026', merk: 'iPhone', tipe: '14 Pro 128', beli: 10300, ket: 'Full. Cukai iMam Peter' },
    { tanggal: '28 October 2026', merk: 'iPhone', tipe: '14 128GB', beli: 7000, ket: 'Full. bh88 Cukai imam Peter' },
    { tanggal: '28 October 2026', merk: 'Xiaomi', tipe: '11T Pro 5G 8/256', beli: 4400, ket: 'New Bnob iMam' },
    { tanggal: '28 October 2026', merk: 'iPhone', tipe: '12 128GB', beli: 5000, ket: 'Full. Bh93 iBox iMam ayung' },
    { tanggal: '27 October 2026', merk: 'iPhone', tipe: '14 ProMax 128', beli: 10500, ket: 'Cukai peter imam' },
    { tanggal: '27 October 2026', merk: 'iPhone', tipe: '11 64GB', beli: 2000, ket: 'Btg Inter iDo iMam' },
    { tanggal: '27 October 2026', merk: 'iPhone', tipe: '12 ProMax 256', beli: 5000, ket: 'Full Bh85 Inter Aceng 4253' }
  ];

  initialMasukList.forEach((m, i) => {
    insertMasuk.run('IN-' + String(i + 1).padStart(5, '0'), m.tanggal, m.merk, m.tipe, m.beli, m.ket, 'Supplier Toko', 'administrator');
  });

  const brands = ['iPhone', 'Samsung', 'Oppo', 'Vivo', 'Xiaomi', 'Realme', 'Infinix', 'Tecno'];
  const models = ['11 64GB', 'A54 4/128', 'Y17s 6/128', 'Tab A9+ 8/128', 'Redmi Note 12', 'Note 30 8/256', 'C53 6/128'];
  for (let i = 14; i <= 101; i++) {
    const day = Math.max(1, 27 - Math.floor(i / 4));
    const tanggal = `${day} October 2026`;
    const merk = brands[i % brands.length];
    const tipe = models[i % models.length];
    const beli = 1200 + ((i * 137) % 6500);
    insertMasuk.run('IN-' + String(i).padStart(5, '0'), tanggal, merk, tipe, beli, 'Fullset mulus normal', 'Supplier ' + merk, 'administrator');
  }
}

// Seed Transaksi Keluar (98 entries matching Screenshot 3 & 4)
const keluarCount = db.prepare('SELECT count(*) as count FROM transaksi_keluar').get().count;
if (keluarCount === 0) {
  const insertKeluar = db.prepare(`
    INSERT INTO transaksi_keluar (no_transaksi, tanggal, merk_hp, tipe_hp, harga_beli, harga_jual, keterangan, nama_pembeli, metode_pembayaran, status, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const initialKeluarList = [
    { tanggal: '30 October 2026', merk: 'Tecno', tipe: 'MegaPad 11 8/256', beli: 1800, jual: 2000, ket: 'Full 7446' },
    { tanggal: '30 October 2026', merk: 'Samsung', tipe: 'Tab A9+ 8/128', beli: 2100, jual: 2400, ket: 'Full 0373' },
    { tanggal: '30 October 2026', merk: 'iPhone', tipe: '15 Pro 128', beli: 9700, jual: 10050, ket: 'Full Bh96 imam bray' },
    { tanggal: '30 October 2026', merk: 'iPhone', tipe: '11 128GB', beli: 2600, jual: 2900, ket: 'Full Inter iMam' },
    { tanggal: '29 October 2026', merk: 'iPhone', tipe: '13 Pro 256', beli: 6300, jual: 6550, ket: 'Full Inter iMam' },
    { tanggal: '29 October 2026', merk: 'iPhone', tipe: '14 Pro 128', beli: 10300, jual: 10500, ket: 'Full Cukai iMam Peter' },
    { tanggal: '28 October 2026', merk: 'iPhone', tipe: '14 128GB', beli: 7000, jual: 7300, ket: 'Full bh88 Cukai imam Peter' },
    { tanggal: '28 October 2026', merk: 'Xiaomi', tipe: '11T Pro 5G 8/256', beli: 4400, jual: 4600, ket: 'New Bnob iMam' },
    { tanggal: '28 October 2026', merk: 'Xiaomi', tipe: 'Redmi 12 8/256', beli: 2800, jual: 3000, ket: 'Full 6369' },
    { tanggal: '28 October 2026', merk: 'Xiaomi', tipe: 'Redmi 13C 8/128', beli: 1800, jual: 1950, ket: 'Full Peter' },
    { tanggal: '28 October 2026', merk: 'iPhone', tipe: '12 128GB', beli: 5000, jual: 5200, ket: 'Full. Bh93 iBox iMam ayung' },
    { tanggal: '27 October 2026', merk: 'iPhone', tipe: '14 ProMax 128', beli: 10500, jual: 10650, ket: 'Cukai peter imam' },
    { tanggal: '27 October 2026', merk: 'iPhone', tipe: '11 64GB', beli: 2000, jual: 2150, ket: 'Btg Inter iDo iMam' }
  ];

  initialKeluarList.forEach((k, i) => {
    insertKeluar.run('OUT-' + String(i + 1).padStart(5, '0'), k.tanggal, k.merk, k.tipe, k.beli, k.jual, k.ket, 'Pelanggan Umum', 'Tunai', 'Selesai', 'administrator');
  });

  const brands = ['iPhone', 'Xiaomi', 'Samsung', 'Oppo', 'Realme', 'Vivo', 'Tecno', 'Infinix'];
  const models = ['11 64GB', 'Redmi 12', 'A54 4/128', 'C53 6/128', 'Y27', 'Note 30', '12 128GB'];
  for (let i = 14; i <= 98; i++) {
    const day = Math.max(1, 27 - Math.floor(i / 4));
    const tanggal = `${day} October 2026`;
    const merk = brands[i % brands.length];
    const tipe = models[i % models.length];
    const beli = 1500 + ((i * 123) % 5000);
    const jual = beli + 200 + ((i * 50) % 400);
    insertKeluar.run('OUT-' + String(i).padStart(5, '0'), tanggal, merk, tipe, beli, jual, 'Full unit mulus', 'Pelanggan COD', 'Tunai', 'Selesai', 'administrator');
  }
}

// Seed Cash Flow (226 entries matching Screenshot 5)
// Total Pemasukan: Rp 31.994.951,00
// Total Pengeluaran: Rp 31.965.501,00
// Saldo Terakhir: Rp 29.450,00
const cashCount = db.prepare('SELECT count(*) as count FROM cash_flow').get().count;
if (cashCount === 0) {
  const insertCash = db.prepare(`
    INSERT INTO cash_flow (tanggal, keterangan, pemasukan, pengeluaran, catatan, created_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const initialCashList = [
    { tanggal: '2026-10-30', ket: 'Jual. Tecno MegaPad 11 8/256', in: 2000, out: 0 },
    { tanggal: '2026-10-30', ket: 'Jual. Samsung Tab A9+ 8/128', in: 2400, out: 0 },
    { tanggal: '2026-10-30', ket: 'Jual. iPhone 15 Pro 128', in: 10050, out: 0 },
    { tanggal: '2026-10-30', ket: 'Beli. iPhone 15 Pro 128', in: 0, out: 9700 },
    { tanggal: '2026-10-30', ket: 'Jual. iPhone 11 128GB', in: 2900, out: 0 },
    { tanggal: '2026-10-30', ket: 'Beli. iPhone 11 128GB', in: 0, out: 2600 },
    { tanggal: '2026-10-30', ket: 'Beli. Oppo A54 4/128', in: 0, out: 1500 },
    { tanggal: '2026-10-29', ket: 'Jual. iPhone 13 Pro 256', in: 6550, out: 0 },
    { tanggal: '2026-10-29', ket: 'Beli. iPhone 13 Pro 256', in: 0, out: 6300 },
    { tanggal: '2026-10-29', ket: 'Beli. Samsung Tab A9+ 8/128', in: 0, out: 2100 }
  ];

  initialCashList.forEach(c => {
    insertCash.run(c.tanggal, c.ket, c.in, c.out, '-', 'administrator');
  });

  const targetIn = 31994951;
  const targetOut = 31965501;

  let sumIn = initialCashList.reduce((acc, c) => acc + c.in, 0);
  let sumOut = initialCashList.reduce((acc, c) => acc + c.out, 0);

  const remainingEntries = 226 - initialCashList.length;
  const avgInPerEntry = Math.floor((targetIn - sumIn) / (remainingEntries / 2));
  const avgOutPerEntry = Math.floor((targetOut - sumOut) / (remainingEntries / 2));

  for (let i = 11; i <= 226; i++) {
    const day = Math.max(1, 29 - Math.floor(i / 10));
    const tanggal = `2026-10-${String(day).padStart(2, '0')}`;
    const isPemasukan = (i % 2 === 1);

    if (i === 225) {
      const diffOut = targetOut - sumOut;
      insertCash.run(tanggal, 'Operasional & Kulakan Toko', 0, diffOut, '-', 'administrator');
      sumOut += diffOut;
    } else if (i === 226) {
      const diffIn = targetIn - sumIn;
      insertCash.run(tanggal, 'Hasil Penjualan Aksesoris & Servis', diffIn, 0, '-', 'administrator');
      sumIn += diffIn;
    } else if (isPemasukan) {
      const val = Math.max(100, avgInPerEntry + ((i * 17) % 50000));
      insertCash.run(tanggal, 'Penjualan Counter HP #' + i, val, 0, '-', 'administrator');
      sumIn += val;
    } else {
      const val = Math.max(100, avgOutPerEntry + ((i * 19) % 50000));
      insertCash.run(tanggal, 'Pengeluaran Stok Counter #' + i, 0, val, '-', 'administrator');
      sumOut += val;
    }
  }
}

module.exports = db;
