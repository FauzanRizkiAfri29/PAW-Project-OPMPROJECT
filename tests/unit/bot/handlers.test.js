import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const riwayatService = require('../../../services/riwayat.service');
const registerStartHandler = require('../../../bot/handlers/start.handler');
const registerStatistikHandler = require('../../../bot/handlers/statistik.handler');
const registerRiwayatHandler = require('../../../bot/handlers/riwayat.handler');
const { startBot } = require('../../../bot/bot');
const { barisMateri, barisSoal } = require('../../fixtures/data');

function buatBotPalsu() {
  const daftar = [];
  const bot = {
    onText: vi.fn((regex, cb) => daftar.push({ regex, cb })),
    sendMessage: vi.fn().mockResolvedValue({}),
  };
  return { bot, daftar };
}

function cariHandler(daftar, teks) {
  return daftar.find((item) => item.regex.test(teks));
}

let envChatIdAsli;

beforeEach(() => {
  envChatIdAsli = process.env.TELEGRAM_CHAT_ID;
  process.env.TELEGRAM_CHAT_ID = '123456';
});

afterEach(() => {
  if (envChatIdAsli === undefined) {
    delete process.env.TELEGRAM_CHAT_ID;
  } else {
    process.env.TELEGRAM_CHAT_ID = envChatIdAsli;
  }
  vi.restoreAllMocks();
});

describe('bot handler /start', () => {
  it('membalas daftar perintah untuk admin', async () => {
    const { bot, daftar } = buatBotPalsu();
    registerStartHandler(bot);

    const handler = cariHandler(daftar, '/start');
    await handler.cb({ chat: { id: 123456 } });

    expect(bot.sendMessage).toHaveBeenCalledTimes(1);
    const teks = bot.sendMessage.mock.calls[0][1];
    expect(teks).toContain('/statistik');
    expect(teks).toContain('/materi');
    expect(teks).toContain('/soal');
  });

  it('membalas pesan penolakan tanpa data untuk non-admin', async () => {
    const { bot, daftar } = buatBotPalsu();
    registerStartHandler(bot);

    const handler = cariHandler(daftar, '/start');
    await handler.cb({ chat: { id: 999999 } });

    expect(bot.sendMessage).toHaveBeenCalledTimes(1);
    const teks = bot.sendMessage.mock.calls[0][1];
    expect(teks).toContain('khusus admin');
    expect(teks).not.toContain('/statistik');
  });

  it('tidak cocok dengan teks /startxyz', () => {
    const { bot, daftar } = buatBotPalsu();
    registerStartHandler(bot);

    expect(cariHandler(daftar, '/startxyz')).toBeUndefined();
  });
});

describe('bot handler /statistik', () => {
  it('memanggil hitungStatistik dan membalas angka untuk admin', async () => {
    const { bot, daftar } = buatBotPalsu();
    registerStatistikHandler(bot);
    const statSpy = vi
      .spyOn(riwayatService, 'hitungStatistik')
      .mockResolvedValue({ totalMateri: 12, totalSoal: 7, totalKuis: 3 });

    await cariHandler(daftar, '/statistik').cb({ chat: { id: '123456' } });

    expect(statSpy).toHaveBeenCalledTimes(1);
    expect(bot.sendMessage).toHaveBeenCalledTimes(1);
    const teks = bot.sendMessage.mock.calls[0][1];
    expect(teks).toContain('12');
    expect(teks).toContain('7');
    expect(teks).toContain('3');
  });

  it('mengabaikan non-admin tanpa memanggil sendMessage maupun hitungStatistik', async () => {
    const { bot, daftar } = buatBotPalsu();
    registerStatistikHandler(bot);
    const statSpy = vi.spyOn(riwayatService, 'hitungStatistik');

    await cariHandler(daftar, '/statistik').cb({ chat: { id: '999999' } });

    expect(statSpy).not.toHaveBeenCalled();
    expect(bot.sendMessage).not.toHaveBeenCalled();
  });

  it('membalas pesan gagal jika hitungStatistik menolak', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { bot, daftar } = buatBotPalsu();
    registerStatistikHandler(bot);
    vi.spyOn(riwayatService, 'hitungStatistik').mockRejectedValue(new Error('DB mati'));

    await cariHandler(daftar, '/statistik').cb({ chat: { id: 123456 } });

    expect(bot.sendMessage).toHaveBeenCalledWith(123456, 'Gagal mengambil data. Silakan coba lagi.');
  });
});

describe('bot handler /materi dan /soal', () => {
  it('memanggil daftarRiwayat limit 5 dan menampilkan pesan kosong saat materi/soal belum ada', async () => {
    const { bot, daftar } = buatBotPalsu();
    registerRiwayatHandler(bot);
    const listSpy = vi.spyOn(riwayatService, 'daftarRiwayat').mockResolvedValue([]);

    await cariHandler(daftar, '/materi').cb({ chat: { id: 123456 } });
    expect(listSpy).toHaveBeenLastCalledWith({ jenis: 'materi', limit: 5 });
    expect(bot.sendMessage).toHaveBeenLastCalledWith(123456, 'Belum ada materi tersimpan.');

    await cariHandler(daftar, '/soal').cb({ chat: { id: 123456 } });
    expect(listSpy).toHaveBeenLastCalledWith({ jenis: 'soal', limit: 5 });
    expect(bot.sendMessage).toHaveBeenLastCalledWith(123456, 'Belum ada soal tersimpan.');
  });

  it('menampilkan daftar bernomor saat materi dan soal tersedia', async () => {
    const { bot, daftar } = buatBotPalsu();
    registerRiwayatHandler(bot);
    vi.spyOn(riwayatService, 'daftarRiwayat')
      .mockResolvedValueOnce([barisMateri])
      .mockResolvedValueOnce([barisSoal]);

    await cariHandler(daftar, '/materi').cb({ chat: { id: 123456 } });
    const teksMateri = bot.sendMessage.mock.calls[0][1];
    expect(teksMateri).toContain('1. Wudu');

    await cariHandler(daftar, '/soal').cb({ chat: { id: 123456 } });
    const teksSoal = bot.sendMessage.mock.calls[1][1];
    expect(teksSoal).toContain('1. Rukun Islam');
  });

  it('mengabaikan non-admin pada /materi dan /soal', async () => {
    const { bot, daftar } = buatBotPalsu();
    registerRiwayatHandler(bot);
    const listSpy = vi.spyOn(riwayatService, 'daftarRiwayat');

    await cariHandler(daftar, '/materi').cb({ chat: { id: 999999 } });
    await cariHandler(daftar, '/soal').cb({ chat: { id: 999999 } });

    expect(listSpy).not.toHaveBeenCalled();
    expect(bot.sendMessage).not.toHaveBeenCalled();
  });
});

describe('startBot', () => {
  it('tidak melempar error dan tidak menyalakan polling saat bot null (mode test)', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(() => startBot()).not.toThrow();
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Bot Telegram tidak aktif'));
  });
});
