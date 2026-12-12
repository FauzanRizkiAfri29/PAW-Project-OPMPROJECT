# Use Case Diagram - TanyaPAI-Ai

```mermaid
flowchart LR
    Guru["👤 Guru PAI"]
    Siswa["👤 Siswa Kelas IV"]
    Gemini["🤖 Gemini API"]

    subgraph Sistem["TanyaPAI-Ai"]
        UC1(["Membuat ringkasan materi"])
        UC2(["Membuat soal latihan"])
        UC3(["Menyimpan ke riwayat"])
        UC4(["Melihat riwayat"])
        UC5(["Menghapus riwayat"])
        UC6(["Mengaktifkan atau membatalkan kuis"])
        UC7(["Tanya jawab materi PAI"])
        UC8(["Mengerjakan kuis"])
        UC9(["Melihat nilai dan pembahasan"])
    end

    Guru --- UC1
    Guru --- UC2
    Guru --- UC3
    Guru --- UC4
    Guru --- UC5
    Guru --- UC6
    Siswa --- UC7
    Siswa --- UC8
    UC8 -. include .-> UC9
    UC1 --- Gemini
    UC2 --- Gemini
    UC7 --- Gemini
```