# Deployment Diagram - TanyaPAI-Ai

Konfigurasi pengembangan lokal (README: Node.js 20+, MySQL lewat XAMPP, port bawaan 3000).

```mermaid
flowchart LR
    subgraph Klien["Perangkat Pengguna"]
        subgraph Browser["Web Browser"]
            Halaman["Halaman EJS<br/>+ public/js, public/css"]
        end
    end

    subgraph Server["Komputer Server / Lokal"]
        subgraph Node["Node.js 20+ (node app.js)"]
            Express["Express 5<br/>app.js, routes, controllers,<br/>services, middlewares"]
            ORM["Sequelize + mysql2"]
        end
        subgraph XAMPP["MySQL (XAMPP)"]
            DB[("tanyapai_db<br/>tabel riwayat")]
        end
        Env[".env<br/>DB_*, PORT, GEMINI_API_KEY"]
    end

    subgraph Cloud["Google Cloud"]
        Gemini["Gemini API<br/>generativelanguage.googleapis.com"]
    end

    Halaman -- "HTTP :3000" --> Express
    Express --> ORM
    ORM -- "TCP :3306 / 3307" --> DB
    Express -- "HTTPS (@google/genai)" --> Gemini
    Env -. dibaca dotenv .-> Express
```
