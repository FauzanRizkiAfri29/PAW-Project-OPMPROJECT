const ProdukModel = require('../models/produk.model');
const { formatUptime } = require('../utils/format');

// GET /  -> halaman beranda (EJS) dengan data fitur dari Model
exports.home = (req, res) => {
  res.render('index', {
    title: 'Beranda',
    produk: ProdukModel.getAll(),
    uptime: formatUptime(process.uptime()),
  });
};

// 404 untuk halaman yang tidak ditemukan
exports.notFound = (req, res) => {
  res.status(404).render('404', { title: 'Halaman tidak ditemukan', path: req.originalUrl });
};

// GET /demo/escaping -> halaman demo perbedaan <%= %> dan <%- %>
exports.demoEscaping = (req, res) => {
  // Input pengguna hanya boleh berupa teks dan dibatasi panjangnya
  const teks = typeof req.query.teks === 'string' ? req.query.teks.slice(0, 200) : '';
  res.render('demo-escaping', {
    title: 'Demo Escaping',
    teks,
    // Teks tetap milik server (BUKAN input pengguna), aman dipakai pada <%- %>
    contoh: '<b>apa gitu</b> <img src=a onerror=alert(1)>',
  });
};