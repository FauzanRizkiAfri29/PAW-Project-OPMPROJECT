const telegramService = require('../../services/telegram.service');

// Mendaftarkan handler perintah /start
function registerStartHandler(bot) {
  bot.onText(/^\/start(?:@\w+)?\s*$/, async (msg) => {
    const chatId = msg && msg.chat && msg.chat.id;
    if (chatId === undefined || chatId === null) return;

    try {
      if (!telegramService.adalahAdmin(chatId)) {
        await bot.sendMessage(chatId, 'Bot ini khusus admin TanyaPAI. Silakan gunakan aplikasi web.');
        return;
      }

      const pesan = [
        '👋 Halo, Admin! Bot TanyaPAI siap digunakan.',
        '',
        'Perintah yang tersedia:',
        '/statistik - ringkasan jumlah materi, soal, dan kuis',
        '/materi - 5 materi terbaru',
        '/soal - 5 soal terbaru',
        '',
        'Notifikasi otomatis dikirim ke sini saat ada riwayat baru, perubahan status kuis, atau gangguan layanan AI.',
      ].join('\n');

      await bot.sendMessage(chatId, pesan);
    } catch (err) {
      console.error('Error handler /start:', telegramService.maskToken(err && err.message ? err.message : err));
      await bot.sendMessage(chatId, 'Gagal mengambil data. Silakan coba lagi.').catch(() => {});
    }
  });
}

module.exports = registerStartHandler;
