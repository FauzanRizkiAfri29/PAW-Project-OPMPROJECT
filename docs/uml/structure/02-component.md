# Component Diagram - TanyaPAI-Ai

```mermaid
flowchart LR
    Browser["Browser<br/>Halaman EJS + public/js"]

    subgraph Server["Server Express"]
        Routes["Routes"]
        Middleware["Middlewares<br/>logger, validasi input"]
        Controllers["Controllers"]
        Services["Services<br/>materi, soal, gemini"]
        Models["Models<br/>Riwayat, Produk"]
        Config["Config<br/>prompt, gemini, database"]
    end

    DB[("MySQL<br/>tabel riwayat")]
    Gemini["Gemini API"]

    Browser -- HTTP --> Routes
    Routes --> Middleware
    Middleware --> Controllers
    Controllers --> Services
    Controllers --> Models
    Services --> Config
    Services -- HTTPS --> Gemini
    Models -- Sequelize --> DB
```