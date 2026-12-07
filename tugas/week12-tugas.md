# Tugas Praktikum 12: Implementasi dan Pengujian Keamanan Aplikasi

- Nama: Admaja Bahari
- NIM: 20230140052
- Kelompok: 1 (Kelas E)
- Project: TanyaPAI-Ai
- Repository: https://github.com/FauzanRizkiAfri29/PAW-Project-OPMPROJECT.git

## Cara Menjalankan

```bash
npm install
npm run dev
npm test
```

Pengujian manual dilakukan lewat Console browser pada `http://localhost:3000`.

## 1. Pengujian Kondisi Awal

Sebelum diperbaiki, request dikirim langsung lewat Console browser (melewati validasi HTML di form).

| Uji | Hasil awal | Keterangan |
|---|---|---|
| Topik soal kosong | 400 | Aman |
| `jumlah: 999999999` | 400 | Aman |
| `jumlah: true` | 200 | Celah: tipe data salah diterima |
| `jumlah: [3]` | 200 | Celah: array diterima |
| JSON rusak `{rusak` | 400 berisi halaman error HTML | Celah: path folder server bocor |
| Topik riwayat `   <b>tes</b>   ` | 201, tag dan spasi ikut tersimpan | Belum disanitasi |
| Chat berisi `<script>alert(...)</script>` | Tampil sebagai teks | Aman (memakai `textContent`) |

![Hasil sebelum perbaikan](screenshots/week12/sebelum-validasi.png)
![XSS pada chat](screenshots/week12/xss-chat.png)

## 2. Validasi Input Server-Side

Perbaikan:
- `middlewares/validateSoalInput.js`: fungsi `bacaJumlah` hanya menerima angka asli atau string berisi digit. `true`, `[3]`, dan `"1e1"` ditolak.
- `middlewares/errorHandler.js` (baru): JSON rusak dijawab 400 dengan pesan singkat, error lain dijawab 500 dengan pesan umum. Detail teknis hanya masuk log server.
- `app.js`: batas ukuran body JSON 100 KB, dan `errorHandler` dipasang paling akhir.

Hasil sesudah perbaikan: kelima uji di atas menjadi 400 dan JSON rusak menjawab `{"success":false,"message":"Format JSON tidak valid."}` tanpa path folder.

![Hasil sesudah validasi](screenshots/week12/sesudah-validasi.png)

## 3. Sanitasi Input

Perbaikan: `utils/sanitize.js` (baru) berisi `bersihkanTeks` yang membuang tag HTML, karakter kontrol, dan spasi berlebih. Fungsi ini dipakai pada field `topik` di `validateRiwayatInput`, `validateSoalInput`, dan `validateMateriInput`. Panjang dicek setelah dibersihkan.

| Input | Hasil |
|---|---|
| `   <b>tes</b>   ` | 201, tersimpan sebagai `tes` |
| `<b></b>` | 400, topik kosong setelah dibersihkan |
| `<script>alert(1)</script>Zakat` | 201, tersimpan sebagai `alert(1)Zakat` |

![Hasil sanitasi](screenshots/week12/sesudah-sanitasi.png)

## 4. HTML Escaping

Halaman demo `/demo/escaping` membandingkan dua tag EJS:

| Tag | Perilaku | Hasil untuk `<b>tebal</b>` |
|---|---|---|
| `<%= %>` | Di-escape | Tampil sebagai teks `<b>tebal</b>` |
| `<%- %>` | Mentah | Dirender browser menjadi **tebal** |

Kolom `<%- %>` hanya berisi teks tetap dari server. Input pengguna hanya masuk ke `<%= %>`. Pada aplikasi, data dinamis (termasuk `path` di halaman 404) memakai `<%= %>`, dan frontend memakai `textContent`.

![Demo HTML escaping](screenshots/week12/html-escaping.png)

## 5. SQL Injection

Fitur baru: pencarian topik di halaman Riwayat (`GET /api/riwayat?q=...`). Query memakai Sequelize `Op.like` sehingga nilai dikirim sebagai parameter. Parameter `q` harus berupa teks, dibersihkan, maksimal 100 karakter, dan karakter `%` dan `_` di-escape.

Contoh pola rawan (hanya pembanding, TIDAK dipakai di aplikasi):

```js
// RAWAN: input digabung langsung ke teks SQL
sequelize.query("SELECT * FROM riwayat WHERE topik LIKE '%" + q + "%'");
```

| Input pencarian | Hasil |
|---|---|
| `tes` | 200, menemukan data yang cocok |
| `' OR '1'='1` | 200, `data: []` |
| `'; DROP TABLE riwayat; --` | 200, `data: []`, tabel tetap utuh |
| `%` | 200, `data: []` (dicari sebagai karakter `%`) |
| `?q=a&q=b` (array) | 400, kata kunci harus berupa teks |

Catatan: `?q[]=a` menghasilkan 200 dan menampilkan semua data. Itu bukan celah, karena Express membaca kunci `q[]` sebagai nama parameter yang berbeda dari `q`, sehingga filter tidak diterapkan.

![Uji SQL Injection](screenshots/week12/sql-injection.png)
![Uji parameter array](screenshots/week12/sql-injection-array.png)
![Pencarian riwayat di UI](screenshots/week12/cari-riwayat.png)

## 6. XSS dan Content Security Policy

Lapis pertama adalah escaping. Alamat `/<script>alert(1)</script>` pada halaman 404 tampil sebagai teks tanpa popup.

Lapis kedua adalah header keamanan lewat `middlewares/securityHeaders.js`:

| Header | Fungsi |
|---|---|
| `Content-Security-Policy` | Script dan style hanya dari server sendiri (`'self'`), script inline diblokir |
| `X-Content-Type-Options: nosniff` | Browser tidak menebak tipe file |
| `X-Frame-Options: DENY` | Halaman tidak bisa dibuka dalam iframe |
| `Referrer-Policy` | Membatasi informasi asal yang dikirim |

`X-Powered-By` dimatikan. Satu style inline pada `views/404.ejs` dipindahkan ke class `halaman-404` di `style.css` agar tidak diblokir CSP.

Bukti: script inline yang disisipkan lewat Console diblokir dengan pesan `Executing inline script violates the following Content Security Policy directive 'script-src 'self''`.

![XSS pada halaman 404](screenshots/week12/xss-404.png)
![Header CSP dan blokir script inline](screenshots/week12/csp.png)

## 7. Analisis Hasil Pengujian

- Lima celah ditemukan pada pengujian awal dan semuanya sudah diperbaiki: tipe data `jumlah`, kebocoran path pada error JSON, input riwayat tanpa sanitasi, serta tidak adanya header keamanan.
- Chat dan halaman 404 sudah aman dari XSS sejak awal karena memakai `textContent` dan `<%= %>`.
- Seluruh test otomatis tetap lulus setelah perubahan (84 test, 8 file).

Keterbatasan yang belum dikerjakan:
- Belum ada pembatasan jumlah request (rate limiting).
- `npm audit` melaporkan 2 kerentanan tingkat moderate pada paket npm. `npm audit fix --force` tidak dijalankan karena bisa menimbulkan perubahan yang merusak.
- Belum ada autentikasi, sehingga halaman guru dan API riwayat dapat diakses siapa saja.