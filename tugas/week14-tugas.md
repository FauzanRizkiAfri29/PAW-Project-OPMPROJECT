# Laporan: Integrasi Telegram pada Aplikasi Web (Pertemuan 14)

## 1. Identitas dan Tujuan

- Nama / NIM: Admaja Bahari / 20230140052
- Kelompok / Kelas: Kelompok 1, Kelas E
- Tautan repositori: https://github.com/FauzanRizkiAfri29/PAW-Project-OPMPROJECT.git
- Tanggal pengujian: 18-19 Desember 2026
- Project: TanyaPAI-Ai, asisten belajar PAI untuk siswa kelas IV SD Negeri Bagelen (Kelompok 1, Kelas E)

Tujuan praktikum ini adalah mengintegrasikan Telegram Bot ke dalam aplikasi web TanyaPAI-Ai sebagai kanal notifikasi otomatis bagi admin/guru serta antarmuka perintah pemantauan ringkasan data dan riwayat secara cepat, dengan tetap menjaga prinsip DRY (*Don't Repeat Yourself*), keamanan kredensial, dan kelancaran respons aplikasi web.

## 2. Ringkasan Integrasi

Integrasi Telegram pada TanyaPAI-Ai dirancang dengan karakteristik berikut:

- **Admin-only:** Bot hanya melayani dan mengirim notifikasi kepada satu akun admin/guru yang identitas chat-nya cocok dengan `TELEGRAM_CHAT_ID` di `.env`. Pengguna lain yang bukan admin tidak diberikan akses data maupun statistik aplikasi.
- **Satu proses dengan aplikasi web:** Aplikasi web Express 5 dan bot Telegram (`node-telegram-bot-api`) berjalan dalam satu proses Node.js (`app.js`). Server web mulai mendengarkan permintaan HTTP terlebih dahulu, lalu fungsi `startBot()` menyalakan Long Polling bot Telegram.

## 3. Pembuatan Telegram Bot

Pembuatan bot dilakukan melalui akun resmi **@BotFather** di Telegram dengan langkah berikut:

1. Membuka chat dengan **@BotFather** dan mengirim perintah `/newbot`.
2. Mengisi nama tampilan bot: `TanyaPAI Admin Bot`.
3. Mengisi username bot: `JarviczPai_bot` (memenuhi aturan Telegram: huruf, angka, atau underscore, serta diakhiri `bot`).
4. Menyalin token bot yang diberikan oleh BotFather dan menyimpannya ke file `.env` pada variabel `TELEGRAM_BOT_TOKEN` (tidak ditulis di dokumentasi maupun kode sumber).

Untuk memperoleh `TELEGRAM_CHAT_ID` milik admin:

1. Mengirim pesan ke **@userinfobot** di Telegram untuk melihat angka **Id** akun pengguna, atau
2. Mengirim pesan `/start` ke bot yang baru dibuat lalu membaca field `message.chat.id` dari respons endpoint `getUpdates` Telegram Bot API.

![Pembuatan bot di BotFather](screenshots/week14/01-botfather.png)

## 4. Konfigurasi Environment

Variabel lingkungan untuk Telegram ditambahkan ke `.env` (lokal) dan didokumentasikan sebagai placeholder pada `.env.example`:

| Variabel | Contoh Placeholder (`.env.example`) | Fungsi |
|---|---|---|
| `TELEGRAM_BOT_TOKEN` | `isi_token_dari_botfather` | Token autentikasi bot Telegram dari @BotFather |
| `TELEGRAM_CHAT_ID` | `isi_chat_id_admin` | ID chat Telegram milik admin/guru yang berwenang |

File `.env` sudah terdaftar di dalam `.gitignore` sehingga token dan Chat ID asli tidak pernah ikut ter-commit ke repositori Git. Sementara itu, `.env.example` hanya memuat nama variabel beserta nilai placeholder sebagai panduan konfigurasi bagi anggota tim lain.

![Konfigurasi environment yang aman](screenshots/week14/02-env-aman.png)

## 5. Arsitektur dan Alur

Integrasi memisahkan tanggung jawab antar layer agar logika bisnis tetap terpusat di layer `services/`:

```text
[Alur Web & Notifikasi]
HTTP Request -> routes/* -> controllers/* -> services/riwayat.service.js / gemini.service.js
                                                        |
                                                        +--> (tanpa await) services/telegram.service.js -> API Telegram (Admin)

[Alur Command Bot]
Telegram Update (Long Polling) -> bot/bot.js -> bot/handlers/*.js
                                                        |
                                                        +--> services/telegram.service.js (adalahAdmin, formatWaktu, potongTeks)
                                                        +--> services/riwayat.service.js (hitungStatistik, daftarRiwayat)
```

Daftar file yang dibuat dan diubah pada Week 14:

| Status | File | Fungsi |
|---|---|---|
| Baru | `config/telegram.js` | Membaca `TELEGRAM_BOT_TOKEN`, mengembalikan `null` saat mode `test` atau token placeholder/kosong, atau membuat instance `TelegramBot` dengan `polling: false` |
| Baru | `services/riwayat.service.js` | Menampung seluruh query Sequelize ke model `Riwayat` untuk dipakai bersama oleh web controller dan handler bot |
| Baru | `services/telegram.service.js` | Validasi admin (`adalahAdmin`), utilitas (`formatWaktu`, `potongTeks`, `maskToken`), pengirim pesan admin, dan 3 fungsi notifikasi |
| Baru | `bot/bot.js` | Fungsi `startBot()` untuk mendaftarkan seluruh handler, menangani `polling_error`, dan menyalakan `bot.startPolling()` |
| Baru | `bot/handlers/start.handler.js` | Handler perintah `/start` untuk admin dan pesan penolakan untuk non-admin |
| Baru | `bot/handlers/statistik.handler.js` | Handler perintah `/statistik` khusus admin |
| Baru | `bot/handlers/riwayat.handler.js` | Handler perintah `/materi` dan `/soal` menggunakan satu fungsi bersama `kirimDaftarTerbaru` |
| Baru | `tests/unit/services/telegram.service.test.js` | Unit test untuk utilitas, kondisi `bot` `null`, pengiriman pesan, dan jeda anti-spam |
| Baru | `tests/unit/services/riwayat.service.test.js` | Unit test untuk layer service riwayat dan pemanggilan notifikasi |
| Baru | `tests/unit/bot/handlers.test.js` | Unit test untuk handler `/start`, `/statistik`, `/materi`, `/soal`, serta `startBot` |
| Diubah | `package.json` & `package-lock.json` | Menambahkan dependency `node-telegram-bot-api` (`^0.66.0`) |
| Diubah | `.env.example` | Menambahkan placeholder `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_CHAT_ID` |
| Diubah | `controllers/riwayat.controller.js` | Direfaktor agar memanggil `services/riwayat.service.js` tanpa memanggil model `Riwayat` langsung |
| Diubah | `services/gemini.service.js` | Memanggil `kirimNotifikasiAiGagal` sekali sebelum error AI dilempar dari `generateTextWithMetrics` |
| Diubah | `app.js` | Memanggil `startBot()` di dalam blok `if (require.main === module)` setelah server berjalan |
| Diubah | `tests/unit/services/gemini.service.test.js` | Menambahkan test verifikasi pemanggilan `kirimNotifikasiAiGagal` saat Gemini gagal |

## 6. Notifikasi Otomatis

Aplikasi mengirimkan tiga jenis notifikasi teks polos otomatis ke chat admin:

| Jenis Notifikasi | Titik Pemasangan (File & Fungsi) | Isi Ringkas Pesan |
|---|---|---|
| Riwayat baru tersimpan | `services/riwayat.service.js` -> `simpanRiwayat` | Judul `📚 Riwayat baru tersimpan`, jenis (`Materi`/`Soal`), topik (maks 60 karakter), waktu WIB |
| Status kuis diubah | `services/riwayat.service.js` -> `aturKuis` | Judul `📝 Status kuis diubah`, topik (maks 60 karakter), status (`Aktif untuk kuis`/`Dinonaktifkan`), waktu WIB |
| Layanan AI bermasalah | `services/gemini.service.js` -> `generateTextWithMetrics` | Judul `⚠️ Layanan AI bermasalah`, penyebab dari `pesanErrorAI(err)`, waktu WIB |

Pertimbangan perancangan notifikasi:

- **Dipasang di layer service:** Notifikasi dipicu setelah proses bisnis di service benar-benar berhasil (`Riwayat.create` atau `r.save()`) atau tepat sebelum error akhir dilempar (`NO_API_KEY` maupun setelah retry Gemini selesai di `generateTextWithMetrics`). Penempatan ini memastikan notifikasi tidak ganda dan tidak bergantung pada controller tertentu.
- **Dipanggil tanpa `await` (non-blocking):** Semua pemanggilan notifikasi dilakukan tanpa `await` dan seluruh logika di `services/telegram.service.js` dibungkus `try/catch` serta mengecek `if (!bot) return false;` paling awal. Dengan demikian, gangguan jaringan ke Telegram tidak akan memperlambat atau menggagalkan respons HTTP kepada guru maupun siswa.
- **Jeda anti-spam 60 detik:** `kirimNotifikasiAiGagal` menyimpan stempel waktu notifikasi terakhir pada variabel modul `terakhirNotifAiGagal`. Jika terjadi kegagalan AI beruntun dalam kurun kurang dari 60 detik (`JEDA_NOTIF_AI_MS = 60 * 1000`), notifikasi berikutnya dilewati agar admin tidak dibanjiri pesan serupa.

![Notifikasi riwayat baru](screenshots/week14/03-notif-riwayat.png)
![Notifikasi status kuis](screenshots/week14/04-notif-kuis.png)
![Notifikasi layanan AI bermasalah](screenshots/week14/05-notif-ai-gagal.png)
![Pesan error di web saat API key kosong](screenshots/week14/06-web-ai-gagal.png)
![Notifikasi AI gagal berulang: tiap notifikasi hanya terkirim setelah jeda lebih dari 60 detik (13.36.11 dan 13.38.11 WIB)](screenshots/week14/06b-notif-ai-antispam.png)

Penahanan notifikasi di bawah 60 detik diuji otomatis pada `tests/unit/services/telegram.service.test.js`.

## 7. Bot Command

Daftar perintah yang ditangani oleh bot:

| Perintah | File Handler | Sumber Data | Keterangan |
|---|---|---|---|
| `/start` | `bot/handlers/start.handler.js` | `telegramService.adalahAdmin` | Menampilkan sambutan dan daftar perintah untuk admin; menolak sopan non-admin |
| `/statistik` | `bot/handlers/statistik.handler.js` | `riwayatService.hitungStatistik()` | Menampilkan total materi, total soal, kuis aktif, dan waktu WIB |
| `/materi` | `bot/handlers/riwayat.handler.js` | `riwayatService.daftarRiwayat({ jenis: 'materi', limit: 5 })` | Menampilkan 5 materi terbaru bernomor beserta tanggal singkat (WIB) |
| `/soal` | `bot/handlers/riwayat.handler.js` | `riwayatService.daftarRiwayat({ jenis: 'soal', limit: 5 })` | Menampilkan 5 soal terbaru bernomor beserta tanggal singkat (WIB) |

Aturan hak akses dan penanganan non-admin:

- Seluruh perintah menggunakan regex ber-anchor (misalnya `/^\/start(?:@\w+)?\s*$/`) agar tidak salah memicu perintah seperti `/startxyz`.
- **Admin:** dilayani seluruh perintahnya dan dikirimkan balasan teks polos tanpa `parse_mode` untuk menghindari error format karakter khusus.
- **Non-admin:** pada `/start`, bot membalas `"Bot ini khusus admin TanyaPAI. Silakan gunakan aplikasi web."` tanpa menyertakan data atau daftar perintah apa pun. Pada `/statistik`, `/materi`, dan `/soal`, permintaan non-admin diabaikan sepenuhnya (bot tidak membalas dan tidak memanggil query database).

![Perintah /start admin](screenshots/week14/07-cmd-start.png)
![Perintah /statistik admin](screenshots/week14/08-cmd-statistik.png)
![Perintah /materi dan /soal](screenshots/week14/09-cmd-materi-soal.png)
![Penolakan perintah non-admin](screenshots/week14/10-non-admin.png)

## 8. Long Polling

Bot menggunakan mekanisme **Long Polling** yang disediakan oleh `node-telegram-bot-api`. Pada Long Polling, aplikasi Node.js secara aktif membuka permintaan HTTP berkala ke server Telegram (`getUpdates`) untuk menanyakan apakah ada pesan masuk, dan server Telegram menahan koneksi sementara hingga ada pembaruan atau timeout.

Perbedaan Long Polling dan Webhook:

- **Long Polling (pull):** Aplikasi server kita yang aktif menghubungi Telegram. Tidak membutuhkan domain publik ataupun sertifikat HTTPS, sehingga cocok dijalankan di lingkungan lokal atau praktikum.
- **Webhook (push):** Server Telegram yang mengirim permintaan HTTP POST ke aplikasi kita setiap ada pesan baru. Memerlukan URL publik ber-HTTPS yang dapat diakses langsung oleh Telegram.

Pengaturan lokasi penyalaan polling:

- Pada `config/telegram.js`, instance bot dibuat dengan opsi `{ polling: false }` agar saat file ini di-import oleh service atau unit test, koneksi polling tidak otomatis terbuka. Saat `NODE_ENV === 'test'`, `config/telegram.js` langsung mengekspor `null`.
- Polling baru dinyalakan melalui `bot.startPolling()` di dalam fungsi `startBot()` pada `bot/bot.js` (dilengkapi guard `sudahJalan` agar tidak berjalan dua kali serta listener `polling_error`).
- `startBot()` hanya dipanggil di `app.js` di dalam blok `if (require.main === module)` setelah `app.listen(...)`. Karena Vitest dan Supertest meng-import `app.js` sebagai modul (bukan menjalankannya langsung), blok tersebut tidak dieksekusi sehingga test tidak pernah menyalakan bot maupun membuka koneksi jaringan ke Telegram.

![Server dan bot long polling aktif](screenshots/week14/11-long-polling.png)
![Peringatan saat token kosong tanpa crash](screenshots/week14/12-bot-nonaktif.png)

## 9. Penerapan Prinsip DRY

Sebelum integrasi bot, seluruh query database Sequelize untuk tabel `riwayat` berada langsung di dalam `controllers/riwayat.controller.js`. Pada Week 14 dilakukan refactor dengan mengekstrak akses data ke `services/riwayat.service.js` (`simpanRiwayat`, `daftarRiwayat`, `ambilRiwayat`, `hapusRiwayat`, `aturKuis`, `hitungStatistik`) tanpa mengubah perilaku endpoint web maupun memecahkan test existing yang memakai `vi.spyOn(Riwayat, ...)`.

Tabel komponen yang dipakai bersama oleh aplikasi web dan bot Telegram:

| Fungsi / Modul | Pemakai di Web | Pemakai di Bot Telegram | Manfaat DRY |
|---|---|---|---|
| `riwayatService.daftarRiwayat` | `riwayat.controller.js` (`list`) | `riwayat.handler.js` (`/materi` & `/soal` dengan `limit: 5`) | Filter `jenis`, pencarian `escapeLike`, dan urutan `createdAt DESC` ditulis satu kali |
| `riwayatService.hitungStatistik` | Siap dipakai modul web/dashboard | `statistik.handler.js` (`/statistik`) | Perhitungan total materi, soal, dan kuis terpusat di service |
| `telegramService.adalahAdmin` | — | `start.handler.js`, `statistik.handler.js`, `riwayat.handler.js` | Validasi `TELEGRAM_CHAT_ID` (termasuk cek placeholder) cukup di satu fungsi |
| `kirimDaftarTerbaru` | — | `riwayat.handler.js` (`/materi` dan `/soal`) | Satu fungsi bersama menangani format daftar kosong dan daftar bernomor untuk dua perintah |
| `telegramService.kirimPesanAdmin` | Dipicu lewat service | Dipakai seluruh fungsi `kirimNotifikasi*` | Satu pintu pengiriman pesan ke admin dengan proteksi `try/catch` |
| `telegramService.potongTeks` & `maskToken` | `kirimNotifikasiRiwayatBaru`, `kirimNotifikasiKuis`, `console.error` | `riwayat.handler.js`, `bot.js`, semua handler | Pemotongan teks topik dan penyamaran token di log konsisten di semua tempat |
| `utils/aiError.js` (`pesanErrorAI`) | `chat.controller.js`, `materi.controller.js`, `soal.controller.js` | `telegram.service.js` (`kirimNotifikasiAiGagal`) | Pemetaan kode error Gemini menjadi pesan ramah tidak diduplikasi |

## 10. Pengujian

Ringkasan skenario pengujian fungsional integrasi Telegram:

| No | Skenario Uji | Kondisi / Cara Uji | Hasil yang Diharapkan | Status |
|---|---|---|---|---|
| 1 | Notifikasi riwayat baru | `simpanRiwayat` / `POST /api/riwayat` | Pesan berisi jenis, topik terpotong, waktu WIB; tanpa `isi` | Berhasil |
| 2 | Notifikasi status kuis | `aturKuis` / `PATCH /api/riwayat/:id/kuis` | Pesan menampilkan status `Aktif untuk kuis` atau `Dinonaktifkan` | Berhasil |
| 3 | Notifikasi AI gagal & anti-spam | `generateTextWithMetrics` gagal; panggil 2x dalam <60 detik lalu >60 detik | Terkirim 1x pada gagal pertama, ditahan <60 detik, terkirim lagi setelah >60 detik | Berhasil |
| 4 | Command `/start` (admin) | Kirim `/start` dari `TELEGRAM_CHAT_ID` | Membalas sapaan dan daftar `/statistik`, `/materi`, `/soal` | Berhasil |
| 5 | Command `/statistik` (admin) | Kirim `/statistik` dari `TELEGRAM_CHAT_ID` | Memanggil `hitungStatistik()` dan membalas angka total | Berhasil |
| 6 | Command `/materi` & `/soal` (admin) | Kirim `/materi` dan `/soal` (kondisi kosong & berisi) | Memanggil `daftarRiwayat` limit 5; tampil pesan kosong atau daftar bernomor | Berhasil |
| 7 | Akses non-admin | Kirim `/start`, `/statistik`, `/materi`, `/soal` dari ID lain | `/start` balas pesan penolakan tanpa data; perintah lain diabaikan | Berhasil |
| 8 | Token kosong / mode test | `NODE_ENV=test` atau token placeholder | `config/telegram.js` ekspor `null`, aplikasi tetap berjalan, fungsi kirim return `false` | Berhasil |

Pengujian otomatis dijalankan di luar sandbox (agar Supertest pada test integrasi dapat melakukan bind ke `127.0.0.1`) menggunakan `npm test` dan `npm run test:coverage`:

- **Hasil `npm test`:** **12 file test lulus (12 passed), 123 tests lulus (123 passed), 0 gagal.**
- **Hasil `npm run test:coverage` (cakupan kode v8):**

| File / Cakupan | % Stmts | % Branch | % Funcs | % Lines |
|---|---|---|---|---|
| **All files (Total)** | **86.6%** | **75.53%** | **82.24%** | **87.26%** |
| `bot/bot.js` | 41.66% | 6.25% | 25% | 41.66% |
| `bot/handlers/start.handler.js` | 78.57% | 61.53% | 66.66% | 84.61% |
| `bot/handlers/statistik.handler.js` | 93.33% | 84.61% | 66.66% | 100% |
| `bot/handlers/riwayat.handler.js` | 85.29% | 73.52% | 85.71% | 93.54% |
| `services/riwayat.service.js` | 100% | 100% | 100% | 100% |
| `services/telegram.service.js` | 89.55% | 74.71% | 100% | 90.32% |
| `services/gemini.service.js` | 78.04% | 80.64% | 100% | 78.37% |
| `config/telegram.js` | 54.54% | 22.22% | 100% | 54.54% |

Seluruh berkas pada folder `bot/**` kini ikut dihitung dalam laporan coverage setelah ditambahkan ke `coverage.include` di `vitest.config.js`.

Penjelasan singkat unit test baru yang ditambahkan:

- **`tests/unit/services/telegram.service.test.js` (14 test):** Menguji utilitas (`potongTeks`, `maskToken`, `adalahAdmin`, `formatWaktu`), perilaku aman saat `bot` bernilai `null`, serta menyuntikkan bot palsu melalui `require.cache` untuk memverifikasi `kirimPesanAdmin`, format notifikasi riwayat & kuis, dan jeda anti-spam 60 detik pada `kirimNotifikasiAiGagal` menggunakan `vi.useFakeTimers()` dan `vi.setSystemTime()`.
- **`tests/unit/services/riwayat.service.test.js` (9 test):** Memalsukan model `Riwayat` dan `telegramService` menggunakan `vi.spyOn` untuk memverifikasi `simpanRiwayat` (urutan pemanggilan notifikasi setelah `create` sukses dan tidak dipanggil saat gagal), `daftarRiwayat` (filter `jenis`, default `limit` 50 vs custom `limit`, escape `%` dan `_` pada `Op.like`), `aturKuis` (`null`, error `BUKAN_SOAL`, dan notifikasi saat sukses), serta `hitungStatistik`.
- **`tests/unit/bot/handlers.test.js` (10 test):** Memakai bot palsu (`onText`, `sendMessage`) dan `vi.spyOn` pada `riwayatService` untuk menguji kecocokan regex dan perilaku admin vs non-admin pada `/start`, `/statistik`, `/materi`, `/soal`, penanganan error database pada handler, serta `startBot()` saat mode `test`.
- **`tests/unit/services/gemini.service.test.js` (+1 test, total 6 test):** Memverifikasi bahwa saat `ai.models.generateContent` menolak dengan error non-retryable, `telegramService.kirimNotifikasiAiGagal` terpanggil tepat satu kali sebelum error diteruskan ke pemanggil.

![Hasil eksekusi npm test](screenshots/week14/13-npm-test.png)
![Hasil cakupan kode test:coverage](screenshots/week14/14-coverage.png)
![Cakupan kode folder services dan utils](screenshots/week14/14b-coverage-services.png)

## 11. Kendala dan Solusi

Kendala yang ditemui dan risiko yang diantisipasi selama implementasi dan pengujian:

1. **Username bot ditolak oleh BotFather:** Saat pembuatan bot, username yang mengandung tanda titik (`.`) atau tanda hubung (`-`) ditolak. Aturan Telegram hanya mengizinkan huruf, angka, dan underscore (`_`), serta wajib diakhiri kata `bot`. Solusinya menggunakan username `JarviczPai_bot`.
2. **Error `403` `"the bot can't send messages to the bot"`:** Terjadi ketika `TELEGRAM_CHAT_ID` keliru diisi dengan ID milik bot itu sendiri (bot tidak diizinkan mengirim pesan ke sesama bot). Solusinya mengganti `TELEGRAM_CHAT_ID` dengan Chat ID akun pengguna admin yang didapat dari `@userinfobot` atau hasil `getUpdates`.
3. **Breaking change pada `node-telegram-bot-api` v2.5.0:** IDE memperingatkan sebelum kode dijalankan bahwa instalasi tanpa versi menarik rilis v2.5.0 yang mengubah bentuk ekspor menjadi `{ Bot }` sehingga tidak cocok dengan pola `new TelegramBot(token, options)`. Solusinya dipilih menurunkan ke versi `^0.66.0` agar sesuai dengan pola `new TelegramBot(token, options)` dan `startPolling()`.
4. **Test integrasi gagal `EACCES` di sandbox IDE:** Saat menjalankan `npm test` di dalam terminal sandbox, seluruh 24 test integrasi Supertest gagal dengan `Error: connect EACCES 127.0.0.1` karena pembatasan koneksi socket lokal oleh sandbox. Solusinya menjalankan `npm test` dan `npm run test:coverage` di luar sandbox agar Supertest dapat mengakses loopback lokal.
5. **Risiko yang diantisipasi: error `409 Conflict` pada polling:** Telegram hanya mengizinkan satu koneksi `getUpdates` (Long Polling) aktif per token bot; menjalankan dua proses aplikasi sekaligus memicu `409 Conflict`. Solusinya memastikan hanya satu proses server yang berjalan pada satu waktu, memberi guard `sudahJalan` di `bot/bot.js`, serta menjaga `polling: false` saat inisialisasi dan `null` saat `NODE_ENV === 'test'`.
6. **Risiko yang diantisipasi: notifikasi tidak boleh mengganggu respons web:** Pengiriman notifikasi Telegram bergantung pada jaringan eksternal sehingga berpotensi memperlambat atau menggagalkan request pengguna web jika terjadi error. Solusinya memanggil fungsi notifikasi tanpa `await` (non-blocking) dan membungkus seluruh isi fungsi pengiriman dengan `try/catch` agar tidak pernah melempar error ke caller.

## 12. Keamanan

Langkah pengamanan yang diterapkan pada integrasi Telegram:

- **Kerahasiaan kredensial:** `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_CHAT_ID` hanya disimpan di `.env` yang sudah diabaikan oleh `.gitignore`, sedangkan `.env.example` hanya menyimpan nilai placeholder.
- **Penyamaran token di log (`maskToken`):** Seluruh `console.error` pada `services/telegram.service.js`, `bot/bot.js`, dan folder `bot/handlers/` menyaring teks error dengan `maskToken()` untuk mengganti kemunculan token dengan `***`.
- **Otorisasi admin:** Seluruh command administratif diverifikasi melalui `telegramService.adalahAdmin(chatId)`. Pengguna non-admin ditolak tanpa data pada `/start` dan diabaikan pada `/statistik`, `/materi`, serta `/soal`.
- **Minimasi data sensitif:** Notifikasi riwayat baru hanya mengirim jenis, topik terpotong (`potongTeks`), dan waktu; isi materi maupun daftar soal tidak dikirimkan ke chat Telegram.

## 13. Daftar Commit dan Kesimpulan

Daftar commit `Week14(telegram)` dari `git log --oneline`:

- `e033fd2 Week14(telegram): setup telegram bot integration`
- `457a385 Week14(telegram): extract riwayat service for shared web and bot logic`
- `0d49f42 Week14(telegram): add admin notifications for riwayat, kuis, and ai failure`
- `0bacf2e Week14(telegram): add admin bot commands with long polling`
- `2aaefcd Week14(telegram): add unit tests for telegram service, riwayat service, and bot handlers`
- `53cf80f Week14(telegram): document integration testing`

**Kesimpulan:** Integrasi Telegram Bot pada TanyaPAI-Ai berhasil dibangun dalam satu proses bersama Express menggunakan Long Polling, dilengkapi tiga notifikasi otomatis non-blocking dan empat command admin (`/start`, `/statistik`, `/materi`, `/soal`). Refactor ke `services/riwayat.service.js` menjaga prinsip DRY antara web dan bot tanpa mengubah perilaku aplikasi web, dan seluruh 123 pengujian otomatis (12 file test) lulus dengan total cakupan kode 86,6% statements (100% pada `riwayat.service.js` dan 89,55% pada `telegram.service.js`).
