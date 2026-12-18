const telegramService = require('../../services/telegram.service');
const riwayatService = require('../../services/riwayat.service');

// Mendaftarkan handler perintah /statistik khusus admin
function registerStatistikHandler(bot) {
  bot.onText(/^\/statistik(?:@\w+)?\s*$/, async (msg) => {
    const chatId = msg && msg.chat && msg.chat.id;
    if (chatId === undefined || chatId === null) return;

    if (!telegramService.adalahAdmin(chatId)) {
      return;
    }

    try {
      const { totalMateri, totalSoal, totalKuis } = await riwayatService.hitungStatistik();

      const pesan = [
        '📊 Statistik TanyaPAI',
        '',
        `Total materi : ${totalMateri}`,
        `Total soal : ${totalSoal}`,
        `Kuis aktif : ${totalKuis}`,
        `Waktu : ${telegramService.formatWaktu()}`,
      ].join('\n');

      await bot.sendMessage(chatId, pesan);
    } catch (err) {
      console.error('Error handler /statistik:', telegramService.maskToken(err && err.message ? err.message : err));
      await bot.sendMessage(chatId, 'Gagal mengambil data. Silakan coba lagi.').catch(() => {});
    }
  });
}

module.exports = registerStatistikHandler;
