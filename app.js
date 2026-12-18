require('dotenv').config();
const express = require('express');
const path = require('path');
const sequelize = require('./config/database');
require('./models/riwayat.model'); // daftarkan model agar tabelnya dibuat

const { port, appName } = require('./config/app.config');
const logger = require('./middlewares/logger');
const errorHandler = require('./middlewares/errorHandler');
const securityHeaders = require('./middlewares/securityHeaders');
const pageRoutes = require('./routes/page.routes');
const apiRoutes = require('./routes/api.routes');
const chatRoutes = require('./routes/chat.routes');
const materiRoutes = require('./routes/materi.routes');
const soalRoutes = require('./routes/soal.routes');
const riwayatRoutes = require('./routes/riwayat.routes');
const kuisRoutes = require('./routes/kuis.routes');
const pageController = require('./controllers/page.controller');
const { startBot } = require('./bot/bot');

const app = express();

// View engine EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware logger dipasang paling awal agar semua request tercatat
app.use(logger);
// Header keamanan (CSP dll.) untuk semua respons
app.disable('x-powered-by');
app.use(securityHeaders);

// Agar body JSON dari frontend terbaca di req.body
app.use(express.json({ limit: '100kb' }));

// File statis (CSS, gambar, JS frontend) dari folder public
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/api/ai', chatRoutes);
app.use('/api/ai', materiRoutes);
app.use('/api/ai', soalRoutes);
app.use('/api/riwayat', riwayatRoutes);
app.use('/api/kuis', kuisRoutes);
app.use('/api', apiRoutes);
app.use('/', pageRoutes);

// 404 handler (harus paling akhir)
app.use(pageController.notFound);
// Error handler (harus paling akhir, setelah 404)
app.use(errorHandler);

// Sinkronisasi database dan listen hanya jalan jika app.js dieksekusi langsung (bukan saat dites)
if (require.main === module) {
  // Buat tabel jika belum ada. Jika database mati, aplikasi tetap jalan (fitur AI tidak butuh database).
  sequelize
    .sync()
    .then(() => console.log('Database terhubung, tabel siap'))
    .catch((err) => console.error('Database tidak terhubung, fitur riwayat tidak tersedia:', err.message));

  app.listen(port, () => {
    console.log(`${appName} berjalan di http://localhost:${port}`);
    startBot();
  });
}

module.exports = app;