# Activity Diagram - Buat Soal sampai Kuis

```mermaid
flowchart TD
    A((Mulai)) --> B[Guru mengisi topik dan jumlah soal]
    B --> C{Input valid?}
    C -- Tidak --> D[Tampilkan pesan kesalahan]
    D --> B
    C -- Ya --> E[Sistem mengirim permintaan ke Gemini]
    E --> F{Soal PAI yang valid diterima?}
    F -- Tidak --> D
    F -- Ya --> G[Tampilkan soal dan kunci jawaban]
    G --> H{Guru setuju setelah memeriksa?}
    H -- Tidak --> B
    H -- Ya --> I[Simpan ke riwayat]
    I --> J[Guru menekan Jadikan Kuis]
    J --> K[Siswa mengerjakan kuis]
    K --> L[Sistem menilai jawaban]
    L --> M[Tampilkan nilai dan pembahasan]
    M --> N(((Selesai)))
```