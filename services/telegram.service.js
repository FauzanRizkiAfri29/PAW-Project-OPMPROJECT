const bot = require('../config/telegram');
const { pesanErrorAI } = require('../utils/aiError');

const JEDA_NOTIF_AI_MS = 60 * 1000;
let terakhirNotifAiGagal = 0;

function ambilAdminChatId() {
  const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
  if (!chatId || chatId.includes('isi_') || chatId.includes('isi-')) {
    return null;
  }
  return chatId;
}

// Memeriksa apakah pengirim pesan Telegram adalah admin/guru sesuai TELEGRAM_CHAT_ID
function adalahAdmin(chatId) {
  const adminId = ambilAdminChatId();
  if (!adminId || chatId === undefined || chatId === null) {
    return false;
  }
  return String(chatId) === adminId;
}

// Memformat tanggal-jam ke waktu lokal Indonesia Barat (WIB)
function formatWaktu(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const valid = Number.isNaN(d.getTime()) ? new Date() : d;
  return `${valid.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`;
}

// Memotong teks panjang dan mengganti spasi/baris baru beruntun menjadi satu spasi
function potongTeks(teks, maks = 60) {
  const bersih = String(teks ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (bersih.length <= maks) {
    return bersih;
  }
  return `${bersih.slice(0, maks)}…`;
}

// Menyembunyikan nilai TELEGRAM_BOT_TOKEN di teks log dengan '***'
function maskToken(teks) {
  const hasil = String(teks ?? '');
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!token) {
    return hasil;
  }
  return hasil.split(token).join('***');
}

// Mengirim pesan teks polos ke admin Telegram tanpa melempar error jika gagal
async function kirimPesanAdmin(teks) {
  if (!bot) return false;

  try {
    const adminId = ambilAdminChatId();
    if (!adminId) return false;

    await bot.sendMessage(adminId, String(teks));
    return true;
  } catch (err) {
    console.error('Gagal mengirim notifikasi Telegram:', maskToken(err && err.message ? err.message : err));
    return false;
  }
}

// Mengirim notifikasi ke admin saat materi atau soal baru disimpan ke riwayat
async function kirimNotifikasiRiwayatBaru(riwayat) {
  if (!bot) return false;

  try {
    const jenisAsli = riwayat && riwayat.jenis ? String(riwayat.jenis) : '-';
    const jenis =
      jenisAsli === 'materi'
        ? 'Materi'
        : jenisAsli === 'soal'
          ? 'Soal'
          : jenisAsli.charAt(0).toUpperCase() + jenisAsli.slice(1);
    const topik = riwayat && riwayat.topik ? potongTeks(riwayat.topik) || '-' : '-';

    const pesan = [
      '📚 Riwayat baru tersimpan',
      '',
      `Jenis : ${jenis}`,
      `Topik : ${topik}`,
      `Waktu : ${formatWaktu()}`,
    ].join('\n');

    return await kirimPesanAdmin(pesan);
  } catch (err) {
    console.error('Gagal memformat notifikasi riwayat:', maskToken(err && err.message ? err.message : err));
    return false;
  }
}

// Mengirim notifikasi ke admin saat status publikasi kuis pada soal diubah
async function kirimNotifikasiKuis(riwayat) {
  if (!bot) return false;

  try {
    const topik = riwayat && riwayat.topik ? potongTeks(riwayat.topik) || '-' : '-';
    const status = riwayat && riwayat.untukKuis ? 'Aktif untuk kuis' : 'Dinonaktifkan';

    const pesan = [
      '📝 Status kuis diubah',
      '',
      `Topik : ${topik}`,
      `Status : ${status}`,
      `Waktu : ${formatWaktu()}`,
    ].join('\n');

    return await kirimPesanAdmin(pesan);
  } catch (err) {
    console.error('Gagal memformat notifikasi kuis:', maskToken(err && err.message ? err.message : err));
    return false;
  }
}

// Mengirim notifikasi ke admin saat layanan Gemini gagal dengan jeda anti-spam 60 detik
async function kirimNotifikasiAiGagal(err) {
  if (!bot) return false;

  try {
    const sekarang = Date.now();
    if (sekarang - terakhirNotifAiGagal < JEDA_NOTIF_AI_MS) {
      return false;
    }

    const info = pesanErrorAI(err || {});
    const penyebab =
      (info && info.message) ||
      (err && err.message) ||
      'Terjadi kesalahan pada layanan AI.';

    const pesan = [
      '⚠️ Layanan AI bermasalah',
      '',
      `Penyebab : ${penyebab}`,
      `Waktu : ${formatWaktu()}`,
    ].join('\n');

    terakhirNotifAiGagal = sekarang;
    return await kirimPesanAdmin(pesan);
  } catch (error) {
    console.error('Gagal memformat notifikasi AI:', maskToken(error && error.message ? error.message : error));
    return false;
  }
}

module.exports = {
  adalahAdmin,
  formatWaktu,
  potongTeks,
  maskToken,
  kirimPesanAdmin,
  kirimNotifikasiRiwayatBaru,
  kirimNotifikasiKuis,
  kirimNotifikasiAiGagal,
};
