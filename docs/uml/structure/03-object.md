# Object Diagram - Contoh Data Saat Berjalan

Gambaran isi database dan objek saat guru menyimpan satu soal lalu mengaktifkannya sebagai kuis.
Nilai pada objek hanyalah contoh.

```mermaid
classDiagram
    class riwayat1 {
        <<object>>
        id = 1
        jenis = "materi"
        topik = "Rukun Islam"
        isi = "- Syahadat ..."
        untukKuis = false
        createdAt = "2026-12-01 08:00"
    }
    class riwayat2 {
        <<object>>
        id = 2
        jenis = "soal"
        topik = "Rukun Iman"
        isi = "JSON daftar soal"
        untukKuis = true
        createdAt = "2026-12-01 08:10"
    }
    class Riwayat {
        <<model>>
        tableName = "riwayat"
    }
    class soalItem {
        <<object>>
        pertanyaan = "Rukun Iman ada berapa?"
        pilihan = "A. 5, B. 6, C. 7, D. 8"
        kunci = "B"
        pembahasan = "Rukun Iman ada enam."
    }
    class kuisRequest {
        <<object>>
        id = 2
        jawaban = "B, A, kosong"
    }
    class kuisResult {
        <<object>>
        skor = 1
        total = 3
    }

    Riwayat --> riwayat1 : baris tabel
    Riwayat --> riwayat2 : baris tabel
    riwayat2 --> soalItem : JSON.parse(isi)
    kuisRequest --> riwayat2 : cariKuis(id)
    kuisRequest --> kuisResult : nilai()
```
