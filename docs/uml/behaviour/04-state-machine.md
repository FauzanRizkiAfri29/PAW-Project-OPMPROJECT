# State Machine Diagram - Siklus Hidup Riwayat Soal dan Kuis

Status `untukKuis` pada tabel `riwayat` (`PATCH /api/riwayat/:id/kuis`).
Hanya riwayat berjenis `soal` yang bisa diaktifkan sebagai kuis.

```mermaid
stateDiagram-v2
    [*] --> Draf : AI membuat soal, guru memeriksa

    Draf --> TersimpanRiwayat : POST /api/riwayat
    Draf --> [*] : guru membuang draf

    state "Tersimpan di Riwayat<br/>(untukKuis = false)" as TersimpanRiwayat
    state "Kuis Aktif<br/>(untukKuis = true)" as KuisAktif

    TersimpanRiwayat --> KuisAktif : Jadikan Kuis (PATCH untukKuis true)
    KuisAktif --> TersimpanRiwayat : Batalkan Kuis (PATCH untukKuis false)

    TersimpanRiwayat --> Terhapus : DELETE /api/riwayat/:id
    KuisAktif --> Terhapus : DELETE /api/riwayat/:id
    Terhapus --> [*]

    state KuisAktif {
        [*] --> Tampil
        Tampil : Muncul di daftar kuis siswa
        Tampil --> Dikerjakan : siswa membuka kuis
        Dikerjakan --> Dinilai : POST /api/kuis/:id/nilai
        Dinilai --> Tampil : siswa mengulang
    }
```
