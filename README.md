# ☕ KEDAI RUMBUR - Web POS & Inventory Management System

Aplikasi Kasir (*Point of Sale*) dan Kontrol Inventori Bahan Baku (*Bill of Materials*) modern untuk **Kedai Rumbur** (*Artisanal Coffee & Roastery*). 

Sistem dibangun dengan arsitektur **Fullstack JavaScript**:
* **Frontend:** **Vue.js 3 (Composition API & Reactive Store)** + Tailwind CSS
* **Backend:** **Node.js + Express.js** REST API
* **Database:** Persistent File JSON Storage (`data/db.json`) + LocalStorage Offline Sync

---

## 🔐 Autentikasi, Otorisasi & Role-Based Access Control (RBAC)

Sistem telah dilengkapi dengan sistem keamanan menyeluruh:
* **Token-based Authentication (HMAC-SHA256 JWT):** Setiap sesi login menghasilkan token JWT bertandatangan kriptografi (*Node.js crypto*) yang dikirim melalui *Header* `Authorization: Bearer <token>`.
* **Middlewares Server-Side Security:**
  * `authenticateToken`: Memvalidasi keabsahan token JWT dan masa berlaku sesi.
  * `requireRole(...roles)`: Memastikan hanya peran berwenang yang dapat mengakses endpoint sensitif (menolak akses ilegal dengan status HTTP `403 Forbidden`).
* **Route Guards Frontend (Vue.js 3):**
  * Pengguna dibatasi berdasarkan peran aktif (`isAdmin` vs `isKasir`).
  * Percobaan navigasi manual kasir ke menu manajemen (Dashboard, Kelola Menu, BOM HPP, Laporan Finansial, Kelola Pengguna) dicegah secara proaktif dengan pesan alert/toast "*Akses Ditolak*".
* **Kelola Pengguna (Screen 7 & CRUD API):**
  * Halaman khusus Admin untuk menambah akun pegawai baru, mengubah nama/username/PIN/role, mengaktifkan/menonaktifkan akun, serta menghapus staf dengan proteksi akun admin terakhir.

---

## 👥 Pengaturan Role & Kredensial Login Default

| Peran (Role) | Username | PIN Login | Hak Akses Sistem & Operasional |
|---|---|---|---|
| **Admin / Manager** | `admin` | `9999` | **Akses Penuh:** Dashboard Omset, Kelola Menu Kopi & Foto, Inventori Master & Restock, Resep BOM & HPP, Laporan Finansial & CSV, serta **Kelola Pengguna & Hak Akses**. |
| **Kasir (Barista 1)** | `kasir` | `1234` | **Akses Terbatas:** Terminal POS Kasir, Kustomisasi Menu Minuman, Transaksi & Struk Thermal, Lihat Stok & Restock Harian, Buka/Tutup Shift Laci Kasir. *(Dilarang mengakses data finansial HPP, menu admin, dan pengguna)*. |
| **Kasir (Barista 2)** | `siti` | `2345` | Akses sama dengan kasir operasional shift siang. |

---

## 🏗️ Arsitektur Backend (Node.js + Express.js)

Backend kini resmi menggunakan **Node.js dan Express.js** (`server.js`) dengan fitur:
* **RESTful API Endpoints:**
  * `GET  /api/status`: Informasi status server & kesehatan sistem
  * `GET  /api/sync`: Sinkronisasi penuh seluruh data server
  * `POST /api/auth/login`: Autentikasi kredensial pengguna & penerbitan token JWT
  * `GET  /api/auth/me`: Verifikasi sesi token aktif pengguna
  * `POST /api/auth/logout`: Pengakhiran sesi pengguna
  * `GET / POST /api/users`: Baca dan tambah staf pengguna *(Admin Only)*
  * `PUT / DELETE /api/users/:id`: Edit data staf, status aktif, atau hapus pengguna *(Admin Only)*
  * `GET / POST / PUT / DELETE  /api/products`: CRUD menu kopi & status ketersediaan *(Write: Admin Only)*
  * `GET / POST / PUT / DELETE  /api/materials`: Manajemen inventori stok bahan baku *(Write: Admin Only)*
  * `POST /api/materials/:id/restock`: Penambahan stok masuk dari supplier *(Kasir & Admin)*
  * `GET / PUT  /api/recipes/:productId`: Pemetaan resep & Bill of Materials (BOM) *(Admin Only)*
  * `GET / POST /api/transactions`: Pencatatan transaksi penjualan kasir disertai **otomatisasi pemotongan stok bahan baku (atomic server-side BOM deduction)**
  * `GET / POST /api/shift/open` & `/close`: Buka shift kasir & rekonsiliasi uang fisik laci kasir
  * `POST /api/reset`: Reset data sistem ke setelan awal (*seed*) *(Admin Only)*
* **Penyimpanan Data Persisten:** Seluruh mutasi data tersimpan di berkas server [`data/db.json`](file:///c:/Rumbur/data/db.json) dan disinkronkan secara *offline-first* ke `localStorage` browser.

---

## 🌟 Frontend Vue.js 3

* **Reaktivitas Instan:** Menggunakan Vue 3 Composition API tanpa manipulasi DOM imperatif.
* **Tombol Modifiers Bundar (*Circles*):** Pilihan ukuran cup (*Regular/Large*), pilihan susu (*Fresh Milk/Oat Milk*), tingkat manis (*Sugar Level*), dan tingkat es (*Ice Level*) menggunakan komponen radio dot bundar (*circles*).
* **Upload Media Foto Produk:** Fitur upload file gambar langsung dari perangkat via *file input* dengan kompresi otomatis berbasis *HTML5 Canvas* (*Data URL*).
* **Spacing Rapi Keranjang & Checkout:** Penataan jarak (*spacing*) rapi pada kartu perhitungan biaya (*Subtotal, PB1 10%, Total Tagihan*) dan tombol proses pembayaran.
* **Struk Thermal POS:** Pratinjau struk thermal 58mm/80mm yang siap dicetak (*window.print()*), lengkap dengan log deduksi bahan baku.
* **Umpan Balik Audio Kasir:** Web Audio API synthesizer (*chime, beep, success*).

---

## 🚀 Cara Menjalankan Aplikasi

Jalankan backend server Express.js melalui terminal:
```bash
node server.js
```
Akses di peramban web: [http://localhost:3000](http://localhost:3000) (atau `http://127.0.0.1:3000`).

---

## 📁 Struktur Berkas

```
c:\Rumbur\
├── data\
│   └── db.json         # Database JSON persisten server
├── css\
│   └── app.css         # Styling kustom & media print struk thermal
├── js\
│   ├── app.js          # Controller Vue 3 (Reactive store, UI state & events)
│   ├── data.js         # Client bridge ke Express REST API + LocalStorage fallback
│   └── audio.js        # Web Audio API sound effect synthesizer
├── index.html          # Template antarmuka Vue.js 3
├── server.js           # Backend Server: Node.js + Express.js REST API
├── package.json        # Dependensi Express & Cors
└── README.md           # Dokumentasi arsitektur sistem
```
