const telegramService = require('../../services/telegram.service');
const riwayatService = require('../../services/riwayat.service');

function formatTanggalPendek(tanggal) {
  const d = tanggal instanceof Date ? tanggal : new Date(tanggal);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' });
}

// Mengambil dan mengirim 5 riwayat terbaru (materi atau soal) khusus untuk admin
async function kirimDaftarTerbaru(bot, chatId, jenis) {
  if (!telegramService.adalahAdmin(chatId)) {
    return;
  }

  try {
    const daftar = await riwayatService.daftarRiwayat({ jenis, limit: 5 });

    if (!daftar || daftar.length === 0) {
      const pesanKosong = jenis === 'materi' ? 'Belum ada materi tersimpan.' : 'Belum ada soal tersimpan.';
      await bot.sendMessage(chatId, pesanKosong);
      return;
    }

    const judul = jenis === 'materi' ? '📚 5 materi terbaru' : '📝 5 soal terbaru';
    const baris = daftar.map((item, idx) => {
      const topik = telegramService.potongTeks(item.topik, 60) || '-';
      const tanggal = formatTanggalPendek(item.createdAt);
      return `${idx + 1}. ${topik} (${tanggal})`;
    });

    const pesan = [judul, '', ...baris].join('\n');
    await bot.sendMessage(chatId, pesan);
  } catch (err) {
    console.error(`Error handler /${jenis}:`, telegramService.maskToken(err && err.message ? err.message : err));
    await bot.sendMessage(chatId, 'Gagal mengambil data. Silakan coba lagi.').catch(() => {});
  }
}

// Mendaftarkan handler perintah /materi dan /soal
function registerRiwayatHandler(bot) {
  bot.onText(/^\/materi(?:@\w+)?\s*$/, async (msg) => {
    const chatId = msg && msg.chat && msg.chat.id;
    if (chatId === undefined || chatId === null) return;
    await kirimDaftarTerbaru(bot, chatId, 'materi');
  });

  bot.onText(/^\/soal(?:@\w+)?\s*$/, async (msg) => {
    const chatId = msg && msg.chat && msg.chat.id;
    if (chatId === undefined || chatId === null) return;
    await kirimDaftarTerbaru(bot, chatId, 'soal');
  });
}

module.exports = registerRiwayatHandler;
