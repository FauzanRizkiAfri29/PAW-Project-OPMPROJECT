# Sequence Diagram - Buat Materi

```mermaid
sequenceDiagram
    actor Guru
    participant UI as Halaman Buat Materi
    participant R as materi.routes
    participant V as validateMateriInput
    participant C as materi.controller
    participant S as materi.service
    participant G as gemini.service
    participant AI as Gemini API

    Guru->>UI: Isi topik, klik Buat Materi
    UI->>R: POST /api/ai/materi
    R->>V: periksa topik
    alt topik tidak valid
        V-->>UI: 400 pesan kesalahan
    else topik valid
        V->>C: next()
        C->>S: generateMateri(topik)
        S->>G: generateText(contents, instruksi)
        G->>AI: generateContent()
        AI-->>G: teks hasil
        G-->>S: teks hasil
        alt topik bukan PAI
            S-->>C: error 422
            C-->>UI: 422 topik harus seputar PAI
        else topik PAI
            S-->>C: materi
            C-->>UI: 200 materi
            UI-->>Guru: Tampilkan draf untuk diperiksa
        end
    end
```