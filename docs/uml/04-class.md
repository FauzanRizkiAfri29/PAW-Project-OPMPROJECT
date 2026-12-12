# Class Diagram - TanyaPAI-Ai

```mermaid
classDiagram
    class Riwayat {
        +int id
        +String jenis
        +String topik
        +Text isi
        +Boolean untukKuis
        +DateTime createdAt
        +DateTime updatedAt
    }
    class RiwayatController {
        +create(req, res)
        +list(req, res)
        +detail(req, res)
        +remove(req, res)
        +setKuis(req, res)
    }
    class KuisController {
        +daftar(req, res)
        +ambil(req, res)
        +nilai(req, res)
    }
    class ChatController {
        +chat(req, res)
    }
    class MateriController {
        +materi(req, res)
    }
    class SoalController {
        +soal(req, res)
    }
    class MateriService {
        +generateMateri(topik)
    }
    class SoalService {
        +generateSoal(topik, jumlah)
        +normalisasiSoal(item)
    }
    class GeminiService {
        +generateText(contents, instruksi, config)
        +generateReply(message, context)
    }

    RiwayatController ..> Riwayat : CRUD
    KuisController ..> Riwayat : membaca
    ChatController ..> GeminiService
    MateriController ..> MateriService
    SoalController ..> SoalService
    MateriService ..> GeminiService
    SoalService ..> GeminiService
```