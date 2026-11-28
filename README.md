# DIJEY CELL - Point of Sale (POS) Web App

Aplikasi Point of Sale (POS) modern untuk toko handphone **Dijey Cell**, dirancang dengan presisi sesuai tampilan antarmuka (UI) aslinya.

## 🚀 Fitur yang Tersedia

1. **Dashboard**
   - Ringkasan **Total Assets**, **Cash on Hand**, dan **Total Saldo** secara dinamis.
   - Banner sambutan & akses cepat menu.
   - Header bar biru dengan hamburger menu dan profil administrator.

2. **Data Master - Kelola User**
   - Tabel data user dengan pencarian real-time dan pagination.
   - Tombol **+ Tambah Data** untuk menambah admin atau pegawai baru.
   - Form **Tambah User** & **Edit User** (Nama, No HP, Email, Username, Password, Konfirmasi Password, Role Radio).
   - Aksi **Edit** dan **Delete** dengan modal konfirmasi dan notifikasi toast.

3. **Data Master - Data Barang (Stok Handphone)**
   - Rekap **Total Assets** dan **Total Stok (Unit)** di atas tabel.
   - Tabel stok handphone: Merk HP, Tipe HP, Harga Beli, Keterangan, dan Aksi.
   - Form **Tambah Barang** & **Edit Barang** (Merk HP, Tipe HP, Harga Beli, Keterangan).
   - Tombol **Kembali**, **Reset**, dan **Simpan**.

4. **Transaksi - Barang Masuk**
   - **Data Barang Masuk**: Tabel dengan filter bulan (*Pilih Bulan: October 2026*, tombol *Filter*), pencarian, paginasi (10 dari 59 data), aksi *Edit* & *Delete*.
   - **Barang Masuk All**: Menampilkan semua riwayat barang masuk lintas bulan tanpa filter.
   - **Form Tambah & Edit Barang Masuk**: Input *Tanggal Masuk*, *Merk HP*, *Tipe HP*, *Harga Beli*, *Keterangan*. Data otomatis masuk ke stok!

5. **Transaksi - Barang Keluar**
   - **Data Barang Keluar**: Tabel dengan filter bulan (*Pilih Bulan: October 2026*, tombol *Filter*), kolom *Harga Beli* & *Harga Jual*, aksi *Edit*, *Delete*, dan **Cancel** (oranye) untuk membatalkan transaksi & mengembalikan stok unit!
   - **Barang Keluar All**: Menampilkan semua transaksi keluar (penjualan) tanpa filter bulan.
   - **Form Tambah & Edit Barang Keluar**: Input data penjualan dan otomatis mencatat kas masuk ke *Buku Kas (Cash)*!

6. **Transaksi - Cash (Buku Kas)**
   - **Data Cash & Cash All**: Menampilkan catatan arus kas dengan ringkasan *Total Pemasukan*, *Total Pengeluaran*, dan *Saldo Terakhir*.
   - Filter *Pilih Bulan* (*October 2026*).
   - Kolom: *Tanggal*, *Keterangan*, *Pemasukan*, *Pengeluaran*, *Catatan*, serta tombol aksi *Edit* dan *Delete*.
   - **Form Tambah & Edit Cash**: Input pemasukan, pengeluaran, keterangan operasional / penjualan / ambil uang, dan catatan.

7. **Laporan Lengkap (Siap Cetak / Print)**
   - **Laporan Barang Masuk**: Tabel laporan barang masuk per bulan (*30 October 2026*, *Merk HP*, *Tipe HP*, *Harga Beli*, *Keterangan*) tanpa kolom aksi, dilengkapi tombol *Cetak*.
   - **Laporan Barang Keluar**: Tabel laporan penjualan per bulan (*Harga Beli*, *Harga Jual*, dll) dilengkapi tombol *Cetak*.
   - **Laporan Transaksi**: Filter per bulan (*Oktober 2026*), kartu ringkasan *Total Penjualan (Omset)*, *Total Modal Barang*, dan *Estimasi Laba Bersih*, rincian tabel per transaksi, serta tombol **Filter** dan **Cetak**.

8. **Penyimpanan Lokal (localStorage)**
   - Semua penambahan, pengeditan, pembatalan, dan penghapusan data otomatis tersimpan di browser tanpa perlu install database server.
   - Siap cetak langsung ke format dokumen atau PDF.

---

## 💻 Cara Menjalankan

Cukup klik dua kali (double click) file `index.html` untuk langsung membukanya di browser Google Chrome, Microsoft Edge, Firefox, dll.
