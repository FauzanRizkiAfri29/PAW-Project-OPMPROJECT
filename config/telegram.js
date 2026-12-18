require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');

const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();

let bot = null;

// Polling sengaja dimatikan di sini karena file ini di-require oleh service yang di-import saat testing,
// sehingga tidak boleh langsung membuka koneksi polling.
// Polling akan dinyalakan lewat bot.startPolling() di fungsi startBot pada langkah berikutnya.
if (process.env.NODE_ENV === 'test') {
  bot = null;
} else if (!token || token.includes('isi_') || token.includes('isi-')) {
  console.warn('Token Telegram belum diisi atau masih placeholder, bot Telegram tidak aktif.');
  bot = null;
} else {
  bot = new TelegramBot(token, { polling: false });
}

module.exports = bot;
