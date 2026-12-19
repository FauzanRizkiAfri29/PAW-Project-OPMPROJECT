import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const telegramConfigPath = require.resolve('../../../config/telegram');
const telegramServicePath = require.resolve('../../../services/telegram.service');

// Pastikan entry cache config/telegram tersedia lalu simpan salinannya
require(telegramConfigPath);
const cacheConfigAsli = require.cache[telegramConfigPath];

function muatDenganBot(botPalsu) {
  delete require.cache[telegramServicePath];
  require.cache[telegramConfigPath] = {
    ...cacheConfigAsli,
    exports: botPalsu,
  };
  return require(telegramServicePath);
}

let envChatIdAsli;
let envTokenAsli;

beforeEach(() => {
  envChatIdAsli = process.env.TELEGRAM_CHAT_ID;
  envTokenAsli = process.env.TELEGRAM_BOT_TOKEN;
});

afterEach(() => {
  if (envChatIdAsli === undefined) {
    delete process.env.TELEGRAM_CHAT_ID;
  } else {
    process.env.TELEGRAM_CHAT_ID = envChatIdAsli;
  }

  if (envTokenAsli === undefined) {
    delete process.env.TELEGRAM_BOT_TOKEN;
  } else {
    process.env.TELEGRAM_BOT_TOKEN = envTokenAsli;
  }

  require.cache[telegramConfigPath] = cacheConfigAsli;
  delete require.cache[telegramServicePath];
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('telegram.service utilitas', () => {
  const telegramService = require('../../../services/telegram.service');

  it('potongTeks menjaga teks pendek tetap utuh', () => {
    expect(telegramService.potongTeks('Wudu dan Tayamum')).toBe('Wudu dan Tayamum');
  });

  it('potongTeks memotong teks panjang dan menambahkan elipsis', () => {
    const panjang = 'a'.repeat(70);
    const hasil = telegramService.potongTeks(panjang, 60);
    expect(hasil).toBe(`${'a'.repeat(60)}…`);
    expect(hasil.length).toBe(61);
  });

  it('potongTeks merapikan spasi dan baris baru beruntun', () => {
    expect(telegramService.potongTeks('  Rukun\n\n  Islam \t ada lima  ')).toBe('Rukun Islam ada lima');
  });

  it('potongTeks mengubah null dan undefined menjadi string kosong', () => {
    expect(telegramService.potongTeks(null)).toBe('');
    expect(telegramService.potongTeks(undefined)).toBe('');
  });

  it('maskToken mengganti kemunculan token dengan ***', () => {
    process.env.TELEGRAM_BOT_TOKEN = '12345:RAHASIA_TOKEN';
    expect(telegramService.maskToken('Error pada bot12345:RAHASIA_TOKEN/sendMessage')).toBe(
      'Error pada bot***/sendMessage'
    );
  });

  it('maskToken tidak mengubah teks jika token kosong di env', () => {
    delete process.env.TELEGRAM_BOT_TOKEN;
    expect(telegramService.maskToken('Pesan error biasa')).toBe('Pesan error biasa');
  });

  it('adalahAdmin memeriksa kecocokan chatId (angka/string) dan menolak kosong/placeholder', () => {
    process.env.TELEGRAM_CHAT_ID = '987654321';
    expect(telegramService.adalahAdmin(987654321)).toBe(true);
    expect(telegramService.adalahAdmin('987654321')).toBe(true);
    expect(telegramService.adalahAdmin('111111')).toBe(false);

    process.env.TELEGRAM_CHAT_ID = '';
    expect(telegramService.adalahAdmin('987654321')).toBe(false);

    process.env.TELEGRAM_CHAT_ID = 'isi_chat_id_admin';
    expect(telegramService.adalahAdmin('isi_chat_id_admin')).toBe(false);
  });

  it('formatWaktu menghasilkan string berakhiran WIB', () => {
    const hasil = telegramService.formatWaktu(new Date('2026-12-19T05:00:00Z'));
    expect(hasil.endsWith(' WIB')).toBe(true);
  });
});

describe('telegram.service saat bot null (mode test)', () => {
  it('semua fungsi kirim mengembalikan false tanpa melempar error', async () => {
    const telegramService = require('../../../services/telegram.service');

    await expect(telegramService.kirimPesanAdmin('halo')).resolves.toBe(false);
    await expect(
      telegramService.kirimNotifikasiRiwayatBaru({ jenis: 'materi', topik: 'Wudu' })
    ).resolves.toBe(false);
    await expect(
      telegramService.kirimNotifikasiKuis({ topik: 'Zakat', untukKuis: true })
    ).resolves.toBe(false);
    await expect(telegramService.kirimNotifikasiAiGagal(new Error('gagal'))).resolves.toBe(false);
  });
});

describe('telegram.service dengan bot palsu', () => {
  it('kirimPesanAdmin memanggil sendMessage dengan chat id env dan tanpa parse_mode', async () => {
    process.env.TELEGRAM_CHAT_ID = '999888';
    const botPalsu = { sendMessage: vi.fn().mockResolvedValue({}) };
    const telegramService = muatDenganBot(botPalsu);

    const hasil = await telegramService.kirimPesanAdmin('Tes pesan');

    expect(hasil).toBe(true);
    expect(botPalsu.sendMessage).toHaveBeenCalledTimes(1);
    expect(botPalsu.sendMessage).toHaveBeenCalledWith('999888', 'Tes pesan');
    expect(botPalsu.sendMessage.mock.calls[0][2]).toBeUndefined();
  });

  it('kirimPesanAdmin mengembalikan false jika sendMessage menolak', async () => {
    process.env.TELEGRAM_CHAT_ID = '999888';
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const botPalsu = { sendMessage: vi.fn().mockRejectedValue(new Error('network error')) };
    const telegramService = muatDenganBot(botPalsu);

    await expect(telegramService.kirimPesanAdmin('Tes gagal')).resolves.toBe(false);
  });

  it('kirimNotifikasiRiwayatBaru memuat jenis Materi/Soal, topik, dan tidak memuat isi', async () => {
    process.env.TELEGRAM_CHAT_ID = '999888';
    const botPalsu = { sendMessage: vi.fn().mockResolvedValue({}) };
    const telegramService = muatDenganBot(botPalsu);

    await telegramService.kirimNotifikasiRiwayatBaru({
      jenis: 'materi',
      topik: 'Rukun Wudu',
      isi: 'ISI_RAHASIA_TIDAK_BOLEH_MUNCUL',
    });
    await telegramService.kirimNotifikasiRiwayatBaru({
      jenis: 'soal',
      topik: 'Zakat Fitrah',
      isi: '[]',
    });

    const pesanMateri = botPalsu.sendMessage.mock.calls[0][1];
    expect(pesanMateri).toContain('Riwayat baru tersimpan');
    expect(pesanMateri).toContain('Materi');
    expect(pesanMateri).toContain('Rukun Wudu');
    expect(pesanMateri).not.toContain('ISI_RAHASIA_TIDAK_BOLEH_MUNCUL');

    const pesanSoal = botPalsu.sendMessage.mock.calls[1][1];
    expect(pesanSoal).toContain('Soal');
    expect(pesanSoal).toContain('Zakat Fitrah');
  });

  it('kirimNotifikasiKuis menampilkan status aktif atau dinonaktifkan', async () => {
    process.env.TELEGRAM_CHAT_ID = '999888';
    const botPalsu = { sendMessage: vi.fn().mockResolvedValue({}) };
    const telegramService = muatDenganBot(botPalsu);

    await telegramService.kirimNotifikasiKuis({ topik: 'Salat Wajib', untukKuis: true });
    await telegramService.kirimNotifikasiKuis({ topik: 'Salat Sunnah', untukKuis: false });

    expect(botPalsu.sendMessage.mock.calls[0][1]).toContain('Aktif untuk kuis');
    expect(botPalsu.sendMessage.mock.calls[1][1]).toContain('Dinonaktifkan');
  });

  it('kirimNotifikasiAiGagal menerapkan jeda anti-spam 60 detik lalu mengirim lagi setelah lewat', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-19T00:00:00Z'));

    process.env.TELEGRAM_CHAT_ID = '999888';
    const botPalsu = { sendMessage: vi.fn().mockResolvedValue({}) };
    const telegramService = muatDenganBot(botPalsu);

    const err = Object.assign(new Error('quota exceeded'), { status: 429 });

    const pertama = await telegramService.kirimNotifikasiAiGagal(err);
    const kedua = await telegramService.kirimNotifikasiAiGagal(err);

    expect(pertama).toBe(true);
    expect(kedua).toBe(false);
    expect(botPalsu.sendMessage).toHaveBeenCalledTimes(1);
    expect(botPalsu.sendMessage.mock.calls[0][1]).toContain('Layanan AI bermasalah');
    expect(botPalsu.sendMessage.mock.calls[0][1]).toContain('Kuota layanan AI');

    vi.setSystemTime(new Date('2026-12-19T00:01:01Z'));
    const ketiga = await telegramService.kirimNotifikasiAiGagal(err);

    expect(ketiga).toBe(true);
    expect(botPalsu.sendMessage).toHaveBeenCalledTimes(2);
  });
});
