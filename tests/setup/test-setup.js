// Dijalankan sebelum setiap file test.
// Nilai palsu agar test tidak butuh .env, API key asli, atau database yang menyala.
process.env.NODE_ENV = 'test';
process.env.GEMINI_API_KEY = 'kunci-palsu-untuk-test';
process.env.GEMINI_MODEL = 'model-test';
process.env.DB_DIALECT = 'mysql';
process.env.DB_HOST = 'localhost';
process.env.DB_PORT = '3307';
process.env.DB_NAME = 'tanyapai_test';
process.env.DB_USER = 'root';
process.env.DB_PASSWORD = '';