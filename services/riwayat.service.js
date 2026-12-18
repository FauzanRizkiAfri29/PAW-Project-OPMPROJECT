const { Op } = require('sequelize');
const Riwayat = require('../models/riwayat.model');
const telegramService = require('./telegram.service');

const BATAS_DAFTAR = 50;

// Escape wildcard LIKE agar '%' dan '_' dicari sebagai teks biasa
function escapeLike(teks) {
  return teks.replace(/[\\%_]/g, '\\$&');
}

// Menyimpan data materi atau soal baru ke database
async function simpanRiwayat(data) {
  const { jenis, topik, isi } = data;
  const hasil = await Riwayat.create({ jenis, topik, isi });
  telegramService.kirimNotifikasiRiwayatBaru(hasil);
  return hasil;
}

// Mengambil daftar riwayat dengan filter jenis, pencarian topik, dan batas jumlah baris opsional
async function daftarRiwayat(opsi = {}) {
  const { jenis, q, limit } = opsi;
  const where = {};

  if (jenis === 'materi' || jenis === 'soal') {
    where.jenis = jenis;
  }

  if (typeof q === 'string' && q.trim()) {
    // Nilai dikirim sebagai parameter, bukan digabung ke teks SQL
    where.topik = { [Op.like]: `%${escapeLike(q.trim())}%` };
  }

  const batas = Number.isInteger(limit) && limit > 0 ? limit : BATAS_DAFTAR;

  return Riwayat.findAll({
    where,
    order: [['createdAt', 'DESC']],
    limit: batas,
  });
}

// Mengambil satu data riwayat berdasarkan ID
async function ambilRiwayat(id) {
  return Riwayat.findByPk(id);
}

// Menghapus satu data riwayat berdasarkan ID
async function hapusRiwayat(id) {
  return Riwayat.destroy({ where: { id } });
}

// Mengubah status publikasi kuis pada riwayat soal
async function aturKuis(id, untukKuis) {
  const r = await Riwayat.findByPk(id);
  if (!r) {
    return null;
  }
  if (r.jenis !== 'soal') {
    const err = new Error('Hanya soal yang bisa dijadikan kuis.');
    err.code = 'BUKAN_SOAL';
    throw err;
  }
  r.untukKuis = untukKuis;
  await r.save();
  telegramService.kirimNotifikasiKuis(r);
  return r;
}

// Menghitung total materi, soal, dan kuis yang aktif
async function hitungStatistik() {
  const [totalMateri, totalSoal, totalKuis] = await Promise.all([
    Riwayat.count({ where: { jenis: 'materi' } }),
    Riwayat.count({ where: { jenis: 'soal' } }),
    Riwayat.count({ where: { untukKuis: true } }),
  ]);
  return { totalMateri, totalSoal, totalKuis };
}

module.exports = {
  simpanRiwayat,
  daftarRiwayat,
  ambilRiwayat,
  hapusRiwayat,
  aturKuis,
  hitungStatistik,
};
