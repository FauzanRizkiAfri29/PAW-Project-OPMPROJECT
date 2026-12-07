# Tugas Praktikum 11: Unit Testing dan Integration Testing

- Nama: Admaja Bahari
- NIM: 20230140052
- Kelompok: 1 (Kelas E)
- Project: TanyaPAI-Ai

## Cara Menjalankan Test

```bash
npm install
npm run test:unit
npm run test:integration
npm run test:coverage
```

Gemini API dan database dipalsukan (mock), sehingga test tidak membutuhkan API key asli maupun MySQL.

## 1. Unit Testing

Menguji validasi input, fungsi format, service AI (chat, materi, soal), dan controller.
Hasil: 6 file, 60 test lulus.

![Hasil unit testing](screenshots/unit-test.png)

## 2. Integration Testing

Menguji alur route, middleware, controller, dan service melalui HTTP request dengan Supertest.
Hasil: 2 file, 24 test lulus.

![Hasil integration testing](screenshots/integration-test.png)

## 3. Code Coverage

| Statements | Branches | Functions | Lines |
|---|---|---|---|
| 91.85% | 84.81% | 83.07% | 91.83% |

![Laporan code coverage](screenshots/coverage.png)

Bagian yang belum tercakup antara lain kode yang hanya berjalan saat server dinyalakan langsung
(`app.listen`, sinkronisasi database, dan tes koneksi database).

## Temuan

Halaman 404 gagal tampil karena `views/404.ejs` belum ada. File tersebut sudah ditambahkan.