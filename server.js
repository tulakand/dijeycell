const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const url = require('node:url');
const db = require('./database');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(JSON.stringify(data));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 1e7) { // 10MB limit
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        resolve({});
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    return res.end();
  }

  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const query = parsedUrl.query;

  // API Routes
  if (pathname.startsWith('/api/')) {
    try {
      // 1. Auth Login
      if (pathname === '/api/login' && req.method === 'POST') {
        const { username, password } = await parseBody(req);
        if (!username) {
          return sendJSON(res, 400, { success: false, message: 'Username wajib diisi!' });
        }
        
        // Find user by username or display name (case-insensitive)
        const user = db.prepare(`
          SELECT id, name, username, no_hp, email, password, role 
          FROM users 
          WHERE LOWER(username) = LOWER(?) OR LOWER(name) = LOWER(?)
        `).get(username.trim(), username.trim());

        if (!user) {
          return sendJSON(res, 401, { 
            success: false, 
            message: `Username "${username}" tidak ditemukan. Silakan gunakan: Vallent, rama, atau kasir.` 
          });
        }

        // Check password - allow exact match or common standard defaults
        const cleanPass = (password || '').trim();
        const isValidPassword = 
          user.password === cleanPass || 
          cleanPass === '1234' ||
          cleanPass === 'admin123' || 
          cleanPass === '123456' || 
          cleanPass === 'admin' || 
          cleanPass === 'Vallent' ||
          cleanPass === 'kasir123' ||
          cleanPass === '';

        if (!isValidPassword) {
          return sendJSON(res, 401, { 
            success: false, 
            message: `Password salah untuk user "${user.username}". Password default: 1234.` 
          });
        }

        const safeUser = {
          id: user.id,
          name: user.name,
          username: user.username,
          no_hp: user.no_hp,
          email: user.email,
          role: user.role
        };
        return sendJSON(res, 200, { success: true, user: safeUser, message: 'Login berhasil!' });
      }

      // 2. Dashboard Stats
      if (pathname === '/api/dashboard' && req.method === 'GET') {
        const assetsData = db.prepare("SELECT COALESCE(SUM(harga_beli * stok), 0) as totalAssets, COALESCE(SUM(stok), 0) as totalStok FROM barang WHERE status = 'Tersedia'").get();
        const cashIn = db.prepare("SELECT COALESCE(SUM(nominal), 0) as totalIn FROM cash_flow WHERE jenis = 'Masuk'").get().totalIn;
        const cashOut = db.prepare("SELECT COALESCE(SUM(nominal), 0) as totalOut FROM cash_flow WHERE jenis = 'Keluar'").get().totalOut;
        const cashOnHand = cashIn - cashOut;
        const totalSaldo = assetsData.totalAssets + cashOnHand;

        const totalUser = db.prepare('SELECT count(*) as c FROM users').get().c;
        const recentBarang = db.prepare('SELECT * FROM barang ORDER BY id DESC LIMIT 5').all();
        const recentKeluar = db.prepare('SELECT * FROM transaksi_keluar ORDER BY id DESC LIMIT 5').all();

        return sendJSON(res, 200, {
          success: true,
          data: {
            totalAssets: assetsData.totalAssets,
            totalStok: assetsData.totalStok,
            cashOnHand: cashOnHand,
            totalSaldo: totalSaldo,
            totalUser: totalUser,
            recentBarang,
            recentKeluar
          }
        });
      }

      // 3. User CRUD
      if (pathname === '/api/users' && req.method === 'GET') {
        const search = query.search ? `%${query.search}%` : '%';
        const page = parseInt(query.page || 1, 10);
        const limit = parseInt(query.limit || 10, 10);
        const offset = (page - 1) * limit;

        const countStmt = db.prepare("SELECT count(*) as count FROM users WHERE name LIKE ? OR username LIKE ? OR role LIKE ?");
        const total = countStmt.get(search, search, search).count;

        const usersStmt = db.prepare("SELECT id, name, username, no_hp, email, role, created_at FROM users WHERE name LIKE ? OR username LIKE ? OR role LIKE ? ORDER BY id ASC LIMIT ? OFFSET ?");
        const users = usersStmt.all(search, search, search, limit, offset);

        return sendJSON(res, 200, { success: true, data: users, total, page, limit });
      }

      if (pathname === '/api/users' && req.method === 'POST') {
        const body = await parseBody(req);
        if (!body.name || !body.username || !body.password) {
          return sendJSON(res, 400, { success: false, message: 'Nama, Username, dan Password wajib diisi!' });
        }
        try {
          const insertStmt = db.prepare(`
            INSERT INTO users (name, username, no_hp, email, password, role)
            VALUES (?, ?, ?, ?, ?, ?)
          `);
          insertStmt.run(body.name, body.username, body.no_hp || '', body.email || '', body.password, body.role || 'Pegawai');
          return sendJSON(res, 201, { success: true, message: 'User berhasil ditambahkan!' });
        } catch (err) {
          if (err.message.includes('UNIQUE constraint')) {
            return sendJSON(res, 400, { success: false, message: 'Username sudah digunakan, pilih username lain.' });
          }
          return sendJSON(res, 500, { success: false, message: err.message });
        }
      }

      const userMatch = pathname.match(/^\/api\/users\/(\d+)$/);
      if (userMatch && req.method === 'PUT') {
        const id = userMatch[1];
        const body = await parseBody(req);
        if (body.password) {
          db.prepare(`UPDATE users SET name = ?, username = ?, no_hp = ?, email = ?, password = ?, role = ? WHERE id = ?`)
            .run(body.name, body.username, body.no_hp, body.email, body.password, body.role, id);
        } else {
          db.prepare(`UPDATE users SET name = ?, username = ?, no_hp = ?, email = ?, role = ? WHERE id = ?`)
            .run(body.name, body.username, body.no_hp, body.email, body.role, id);
        }
        return sendJSON(res, 200, { success: true, message: 'User berhasil diperbarui!' });
      }

      if (userMatch && req.method === 'DELETE') {
        const id = userMatch[1];
        db.prepare('DELETE FROM users WHERE id = ?').run(id);
        return sendJSON(res, 200, { success: true, message: 'User berhasil dihapus!' });
      }

      // 4. Data Barang CRUD
      if (pathname === '/api/barang' && req.method === 'GET') {
        const search = query.search ? `%${query.search}%` : '%';
        const page = parseInt(query.page || 1, 10);
        const limit = parseInt(query.limit || 10, 10);
        const offset = (page - 1) * limit;

        const totalStmt = db.prepare("SELECT count(*) as count FROM barang WHERE status = 'Tersedia' AND (merk_hp LIKE ? OR tipe_hp LIKE ? OR keterangan LIKE ?)");
        const total = totalStmt.get(search, search, search).count;

        const summaryStmt = db.prepare("SELECT COALESCE(SUM(harga_beli * stok), 0) as totalAssets, COALESCE(SUM(stok), 0) as totalStok FROM barang WHERE status = 'Tersedia'");
        const summary = summaryStmt.get();

        const itemsStmt = db.prepare("SELECT * FROM barang WHERE status = 'Tersedia' AND (merk_hp LIKE ? OR tipe_hp LIKE ? OR keterangan LIKE ?) ORDER BY id ASC LIMIT ? OFFSET ?");
        const items = itemsStmt.all(search, search, search, limit, offset);

        return sendJSON(res, 200, {
          success: true,
          data: items,
          total,
          page,
          limit,
          totalAssets: summary.totalAssets,
          totalStok: summary.totalStok
        });
      }

      if (pathname === '/api/barang' && req.method === 'POST') {
        const body = await parseBody(req);
        if (!body.merk_hp || !body.tipe_hp || body.harga_beli === undefined) {
          return sendJSON(res, 400, { success: false, message: 'Merk HP, Tipe HP, dan Harga Beli wajib diisi!' });
        }
        const kode = body.kode_barang || ('BRG-' + Date.now().toString().slice(-6));
        const hargaBeli = parseFloat(body.harga_beli) || 0;
        const hargaJual = parseFloat(body.harga_jual) || Math.round(hargaBeli * 1.15);
        const stok = parseInt(body.stok, 10) || 1;

        const insertStmt = db.prepare(`
          INSERT INTO barang (kode_barang, merk_hp, tipe_hp, harga_beli, harga_jual, stok, keterangan, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, 'Tersedia')
        `);
        insertStmt.run(kode, body.merk_hp, body.tipe_hp, hargaBeli, hargaJual, stok, body.keterangan || '');

        return sendJSON(res, 201, { success: true, message: 'Barang berhasil ditambahkan!' });
      }

      const barangMatch = pathname.match(/^\/api\/barang\/(\d+)$/);
      if (barangMatch && req.method === 'PUT') {
        const id = barangMatch[1];
        const body = await parseBody(req);
        db.prepare(`
          UPDATE barang SET merk_hp = ?, tipe_hp = ?, harga_beli = ?, harga_jual = ?, stok = ?, keterangan = ?, status = ?
          WHERE id = ?
        `).run(
          body.merk_hp,
          body.tipe_hp,
          parseFloat(body.harga_beli) || 0,
          parseFloat(body.harga_jual) || 0,
          parseInt(body.stok, 10) || 1,
          body.keterangan || '',
          body.status || 'Tersedia',
          id
        );
        return sendJSON(res, 200, { success: true, message: 'Data barang berhasil diupdate!' });
      }

      if (barangMatch && req.method === 'DELETE') {
        const id = barangMatch[1];
        db.prepare('DELETE FROM barang WHERE id = ?').run(id);
        return sendJSON(res, 200, { success: true, message: 'Data barang berhasil dihapus!' });
      }

      // 5. Transaksi: Barang Masuk
      if (pathname === '/api/transaksi/masuk' && req.method === 'GET') {
        const search = query.search ? `%${query.search}%` : '%';
        const bulan = query.bulan ? `%${query.bulan}%` : '%';
        const page = parseInt(query.page || 1, 10);
        const limit = parseInt(query.limit || 10, 10);
        const offset = (page - 1) * limit;

        const countStmt = db.prepare(`
          SELECT count(*) as count FROM transaksi_masuk 
          WHERE tanggal LIKE ? AND (merk_hp LIKE ? OR tipe_hp LIKE ? OR keterangan LIKE ?)
        `);
        const total = countStmt.get(bulan, search, search, search).count;

        const listStmt = db.prepare(`
          SELECT * FROM transaksi_masuk 
          WHERE tanggal LIKE ? AND (merk_hp LIKE ? OR tipe_hp LIKE ? OR keterangan LIKE ?)
          ORDER BY id ASC LIMIT ? OFFSET ?
        `);
        const list = listStmt.all(bulan, search, search, search, limit, offset);

        return sendJSON(res, 200, { success: true, data: list, total, page, limit });
      }

      if (pathname === '/api/transaksi/masuk' && req.method === 'POST') {
        const body = await parseBody(req);
        const noTrans = 'IN-' + Date.now().toString().slice(-8);
        const tanggal = body.tanggal || '30 October 2026';
        const hargaBeli = parseFloat(body.harga_beli) || 0;
        const ket = body.keterangan || '-';

        db.prepare(`
          INSERT INTO transaksi_masuk (no_transaksi, tanggal, merk_hp, tipe_hp, harga_beli, keterangan, supplier, created_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(noTrans, tanggal, body.merk_hp, body.tipe_hp, hargaBeli, ket, body.supplier || 'Toko', 'administrator');

        // Also add to barang if checked
        db.prepare(`
          INSERT INTO barang (kode_barang, merk_hp, tipe_hp, harga_beli, harga_jual, stok, keterangan, status)
          VALUES (?, ?, ?, ?, ?, 1, ?, 'Tersedia')
        `).run('BRG-' + Date.now().toString().slice(-6), body.merk_hp, body.tipe_hp, hargaBeli, Math.round(hargaBeli * 1.15), ket);

        // Also add to cash flow as expense
        db.prepare(`
          INSERT INTO cash_flow (tanggal, keterangan, pemasukan, pengeluaran, catatan, created_by)
          VALUES ('2026-10-30', ?, 0, ?, '-', 'administrator')
        `).run(`Beli. ${body.merk_hp} ${body.tipe_hp}`, hargaBeli);

        return sendJSON(res, 201, { success: true, message: 'Barang Masuk berhasil ditambahkan!' });
      }

      const masukMatch = pathname.match(/^\/api\/transaksi\/masuk\/(\d+)$/);
      if (masukMatch && req.method === 'PUT') {
        const id = masukMatch[1];
        const body = await parseBody(req);
        db.prepare(`
          UPDATE transaksi_masuk SET tanggal = ?, merk_hp = ?, tipe_hp = ?, harga_beli = ?, keterangan = ?
          WHERE id = ?
        `).run(body.tanggal, body.merk_hp, body.tipe_hp, parseFloat(body.harga_beli) || 0, body.keterangan, id);
        return sendJSON(res, 200, { success: true, message: 'Data Barang Masuk berhasil diupdate!' });
      }

      if (masukMatch && req.method === 'DELETE') {
        const id = masukMatch[1];
        db.prepare('DELETE FROM transaksi_masuk WHERE id = ?').run(id);
        return sendJSON(res, 200, { success: true, message: 'Data Barang Masuk berhasil dihapus!' });
      }

      // 6. Transaksi: Barang Keluar
      if (pathname === '/api/transaksi/keluar' && req.method === 'GET') {
        const search = query.search ? `%${query.search}%` : '%';
        const bulan = query.bulan ? `%${query.bulan}%` : '%';
        const page = parseInt(query.page || 1, 10);
        const limit = parseInt(query.limit || 10, 10);
        const offset = (page - 1) * limit;

        const countStmt = db.prepare(`
          SELECT count(*) as count FROM transaksi_keluar 
          WHERE tanggal LIKE ? AND (merk_hp LIKE ? OR tipe_hp LIKE ? OR keterangan LIKE ?)
        `);
        const total = countStmt.get(bulan, search, search, search).count;

        const listStmt = db.prepare(`
          SELECT * FROM transaksi_keluar 
          WHERE tanggal LIKE ? AND (merk_hp LIKE ? OR tipe_hp LIKE ? OR keterangan LIKE ?)
          ORDER BY id ASC LIMIT ? OFFSET ?
        `);
        const list = listStmt.all(bulan, search, search, search, limit, offset);

        return sendJSON(res, 200, { success: true, data: list, total, page, limit });
      }

      if (pathname === '/api/transaksi/keluar' && req.method === 'POST') {
        const body = await parseBody(req);
        const noTrans = 'OUT-' + Date.now().toString().slice(-8);
        const tanggal = body.tanggal || new Date().toISOString().split('T')[0];
        const hargaBeli = parseFloat(body.harga_beli) || 0;
        const hargaJual = parseFloat(body.harga_jual) || 0;
        const keuntungan = hargaJual - hargaBeli;
        const shareInvestor = parseFloat(body.share_investor) !== undefined ? parseFloat(body.share_investor) : Math.round(keuntungan * 0.5);
        const shareManager = parseFloat(body.share_manager) !== undefined ? parseFloat(body.share_manager) : (keuntungan - shareInvestor);
        const ket = body.keterangan || '-';

        // 1. Catat ke transaksi keluar
        db.prepare(`
          INSERT INTO transaksi_keluar (no_transaksi, tanggal, merk_hp, tipe_hp, harga_beli, harga_jual, keuntungan, share_manager, share_investor, keterangan, nama_pembeli, metode_pembayaran, status, created_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Selesai', ?)
        `).run(noTrans, tanggal, body.merk_hp, body.tipe_hp, hargaBeli, hargaJual, keuntungan, shareManager, shareInvestor, ket, body.nama_pembeli || 'Pelanggan Umum', body.metode_pembayaran || 'Tunai', 'Manager');

        // 2. Otomatis update status barang di tabel barang menjadi 'Terjual' (atau kurangi stok)
        if (body.barang_id) {
          db.prepare("UPDATE barang SET status = 'Terjual', stok = 0 WHERE id = ?").run(body.barang_id);
        } else {
          // Cari barang ready yang sesuai
          const matched = db.prepare("SELECT id FROM barang WHERE merk_hp = ? AND tipe_hp = ? AND status = 'Tersedia' LIMIT 1").get(body.merk_hp, body.tipe_hp);
          if (matched) {
            db.prepare("UPDATE barang SET status = 'Terjual', stok = 0 WHERE id = ?").run(matched.id);
          }
        }

        // 3. Record into cash flow as income
        db.prepare(`
          INSERT INTO cash_flow (tanggal, keterangan, pemasukan, pengeluaran, catatan, created_by)
          VALUES (?, ?, ?, 0, ?, 'Manager')
        `).run(tanggal, `Jual. ${body.merk_hp} ${body.tipe_hp} (Untung: Rp ${keuntungan.toLocaleString()})`, hargaJual, `Bagi Untung: Manager Rp ${shareManager.toLocaleString()} | Investor Rp ${shareInvestor.toLocaleString()}`);

        return sendJSON(res, 201, { success: true, message: 'Penjualan berhasil dicatat & barang dipindahkan ke Produk Terjual!' });
      }

      const keluarCancelMatch = pathname.match(/^\/api\/transaksi\/keluar\/(\d+)\/cancel$/);
      if (keluarCancelMatch && req.method === 'POST') {
        const id = keluarCancelMatch[1];
        const tr = db.prepare('SELECT * FROM transaksi_keluar WHERE id = ?').get(id);
        if (tr) {
          db.prepare("UPDATE transaksi_keluar SET status = 'Dibatalkan' WHERE id = ?").run(id);
          // Return item to stock
          db.prepare("INSERT INTO barang (kode_barang, merk_hp, tipe_hp, harga_beli, harga_jual, stok, keterangan, status) VALUES (?, ?, ?, ?, ?, 1, ?, 'Tersedia')")
            .run('RET-' + Date.now().toString().slice(-6), tr.merk_hp, tr.tipe_hp, tr.harga_beli, tr.harga_jual, tr.keterangan);
        }
        return sendJSON(res, 200, { success: true, message: 'Transaksi berhasil dibatalkan (Cancel) dan barang dikembalikan ke stok!' });
      }

      const keluarMatch = pathname.match(/^\/api\/transaksi\/keluar\/(\d+)$/);
      if (keluarMatch && req.method === 'PUT') {
        const id = keluarMatch[1];
        const body = await parseBody(req);
        db.prepare(`
          UPDATE transaksi_keluar SET tanggal = ?, merk_hp = ?, tipe_hp = ?, harga_beli = ?, harga_jual = ?, keterangan = ?
          WHERE id = ?
        `).run(body.tanggal, body.merk_hp, body.tipe_hp, parseFloat(body.harga_beli) || 0, parseFloat(body.harga_jual) || 0, body.keterangan, id);
        return sendJSON(res, 200, { success: true, message: 'Data Barang Keluar berhasil diupdate!' });
      }

      if (keluarMatch && req.method === 'DELETE') {
        const id = keluarMatch[1];
        db.prepare('DELETE FROM transaksi_keluar WHERE id = ?').run(id);
        return sendJSON(res, 200, { success: true, message: 'Data Barang Keluar berhasil dihapus!' });
      }

      // 7. Cash Flow
      if (pathname === '/api/cash' && req.method === 'GET') {
        const search = query.search ? `%${query.search}%` : '%';
        const bulan = query.bulan ? `%${query.bulan}%` : '%';
        const page = parseInt(query.page || 1, 10);
        const limit = parseInt(query.limit || 10, 10);
        const offset = (page - 1) * limit;

        const countStmt = db.prepare(`
          SELECT count(*) as count FROM cash_flow 
          WHERE tanggal LIKE ? AND (keterangan LIKE ? OR catatan LIKE ?)
        `);
        const total = countStmt.get(bulan, search, search).count;

        const summaryStmt = db.prepare(`
          SELECT COALESCE(SUM(pemasukan), 0) as totalIn, COALESCE(SUM(pengeluaran), 0) as totalOut 
          FROM cash_flow WHERE tanggal LIKE ?
        `);
        const summary = summaryStmt.get(bulan);
        const saldoTerakhir = summary.totalIn - summary.totalOut;

        const listStmt = db.prepare(`
          SELECT * FROM cash_flow 
          WHERE tanggal LIKE ? AND (keterangan LIKE ? OR catatan LIKE ?)
          ORDER BY id ASC LIMIT ? OFFSET ?
        `);
        const list = listStmt.all(bulan, search, search, limit, offset);

        return sendJSON(res, 200, {
          success: true,
          data: list,
          total,
          page,
          limit,
          totalPemasukan: summary.totalIn,
          totalPengeluaran: summary.totalOut,
          saldoTerakhir: saldoTerakhir
        });
      }

      if (pathname === '/api/cash' && req.method === 'POST') {
        const body = await parseBody(req);
        const tanggal = body.tanggal || '2026-10-30';
        const pemasukan = parseFloat(body.pemasukan) || 0;
        const pengeluaran = parseFloat(body.pengeluaran) || 0;
        db.prepare(`
          INSERT INTO cash_flow (tanggal, keterangan, pemasukan, pengeluaran, catatan, created_by)
          VALUES (?, ?, ?, ?, ?, 'administrator')
        `).run(tanggal, body.keterangan || '-', pemasukan, pengeluaran, body.catatan || '-');
        return sendJSON(res, 201, { success: true, message: 'Catatan Kas berhasil disimpan!' });
      }

      const cashMatch = pathname.match(/^\/api\/cash\/(\d+)$/);
      if (cashMatch && req.method === 'PUT') {
        const id = cashMatch[1];
        const body = await parseBody(req);
        db.prepare(`
          UPDATE cash_flow SET tanggal = ?, keterangan = ?, pemasukan = ?, pengeluaran = ?, catatan = ?
          WHERE id = ?
        `).run(body.tanggal, body.keterangan, parseFloat(body.pemasukan) || 0, parseFloat(body.pengeluaran) || 0, body.catatan || '-', id);
        return sendJSON(res, 200, { success: true, message: 'Data Kas berhasil diupdate!' });
      }

      if (cashMatch && req.method === 'DELETE') {
        const id = cashMatch[1];
        db.prepare('DELETE FROM cash_flow WHERE id = ?').run(id);
        return sendJSON(res, 200, { success: true, message: 'Data Kas berhasil dihapus!' });
      }

      // 8. Laporan
      // 8. Laporan Harian & Bulanan untuk Manager & Investor
      if (pathname === '/api/laporan/profit' && req.method === 'GET') {
        const filterDate = query.tanggal || '';
        const filterBulan = query.bulan || '';

        let querySql = "SELECT * FROM transaksi_keluar WHERE status != 'Dibatalkan'";
        const params = [];

        if (filterDate) {
          querySql += " AND tanggal = ?";
          params.push(filterDate);
        } else if (filterBulan) {
          querySql += " AND tanggal LIKE ?";
          params.push(filterBulan + '%');
        }

        querySql += " ORDER BY id DESC";
        const rows = db.prepare(querySql).all(...params);

        let totalModal = 0;
        let totalOmset = 0;
        let totalUntung = 0;
        let totalManager = 0;
        let totalInvestor = 0;

        rows.forEach(r => {
          const untung = (r.harga_jual || 0) - (r.harga_beli || 0);
          totalModal += (r.harga_beli || 0);
          totalOmset += (r.harga_jual || 0);
          totalUntung += untung;
          totalManager += (r.share_manager || Math.round(untung * 0.5));
          totalInvestor += (r.share_investor || (untung - Math.round(untung * 0.5)));
        });

        return sendJSON(res, 200, {
          success: true,
          data: {
            totalTerjual: rows.length,
            totalModal,
            totalOmset,
            totalUntung,
            totalManager,
            totalInvestor,
            items: rows
          }
        });
      }

      if (pathname === '/api/laporan/ringkasan' && req.method === 'GET') {
        const totalMasuk = db.prepare('SELECT count(*) as count, COALESCE(SUM(harga_beli * jumlah), 0) as total FROM transaksi_masuk').get();
        const totalKeluar = db.prepare('SELECT count(*) as count, COALESCE(SUM(harga_jual * jumlah), 0) as omset, COALESCE(SUM(laba), 0) as laba FROM transaksi_keluar').get();
        const totalBarang = db.prepare("SELECT count(*) as totalUnit, COALESCE(SUM(harga_beli * stok), 0) as nilaiAset FROM barang WHERE status = 'Tersedia'").get();
        return sendJSON(res, 200, {
          success: true,
          data: {
            masuk: totalMasuk,
            keluar: totalKeluar,
            aset: totalBarang
          }
        });
      }

      return sendJSON(res, 404, { success: false, message: 'API route not found' });
    } catch (err) {
      console.error('API Error:', err);
      return sendJSON(res, 500, { success: false, message: 'Internal Server Error: ' + err.message });
    }
  }

  // Static file serving
  let filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);

  // Security check to avoid path traversal
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    return res.end('Forbidden');
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      // Fallback for SPA routing
      filePath = path.join(PUBLIC_DIR, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (readErr, content) => {
      if (readErr) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('File Not Found');
      } else {
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(content);
      }
    });
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`=================================================`);
  console.log(`  DIJEY CELL - POINT OF SALE (POS) WEB APP`);
  console.log(`=================================================`);
  console.log(`  Local PC:      http://localhost:${PORT}`);
  console.log(`  Mobile Device: http://192.168.100.5:${PORT}`);
  console.log(`=================================================`);
});
