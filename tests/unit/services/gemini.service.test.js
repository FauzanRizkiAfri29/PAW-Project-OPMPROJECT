import { describe, it, expect, vi, afterEach } from 'vitest';
const { ai } = require('../../../config/gemini');
const telegramService = require('../../../services/telegram.service');
const { generateText, generateReply } = require('../../../services/gemini.service');

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('gemini.service', () => {
  it('mengembalikan teks balasan dari Gemini (mock)', async () => {
    const mock = vi.spyOn(ai.models, 'generateContent').mockResolvedValue({ text: 'Halo' });

    await expect(generateText('hai', 'instruksi')).resolves.toBe('Halo');
    expect(mock).toHaveBeenCalledWith(expect.objectContaining({ model: 'model-test', contents: 'hai' }));
  });

  it('memberi jawaban cadangan jika balasan kosong', async () => {
    vi.spyOn(ai.models, 'generateContent').mockResolvedValue({ text: '' });

    await expect(generateReply('hai')).resolves.toContain('Maaf');
  });

  it('menyertakan materi referensi guru ke instruksi sistem', async () => {
    const mock = vi.spyOn(ai.models, 'generateContent').mockResolvedValue({ text: 'ok' });

    await generateReply('hai', 'Materi tentang wudu');

    expect(mock.mock.calls[0][0].config.systemInstruction).toContain('Materi tentang wudu');
  });

  it('mengulang otomatis jika layanan sibuk (503)', async () => {
    vi.useFakeTimers(); // agar jeda retry tidak benar-benar ditunggu
    const mock = vi
      .spyOn(ai.models, 'generateContent')
      .mockRejectedValueOnce(Object.assign(new Error('sibuk'), { status: 503 }))
      .mockResolvedValue({ text: 'berhasil' });

    const hasil = generateText('hai', 'instruksi');
    await vi.runAllTimersAsync();

    await expect(hasil).resolves.toBe('berhasil');
    expect(mock).toHaveBeenCalledTimes(2);
  });

  it('tidak mengulang untuk error selain sibuk', async () => {
    const mock = vi
      .spyOn(ai.models, 'generateContent')
      .mockRejectedValue(Object.assign(new Error('kunci salah'), { status: 401 }));

    await expect(generateText('hai', 'instruksi')).rejects.toThrow('kunci salah');
    expect(mock).toHaveBeenCalledTimes(1);
  });

  it('memanggil kirimNotifikasiAiGagal tepat satu kali saat Gemini gagal', async () => {
    vi.spyOn(ai.models, 'generateContent').mockRejectedValue(
      Object.assign(new Error('kunci salah'), { status: 401 })
    );
    const notifSpy = vi.spyOn(telegramService, 'kirimNotifikasiAiGagal').mockResolvedValue(false);

    await expect(generateText('hai', 'instruksi')).rejects.toThrow('kunci salah');
    expect(notifSpy).toHaveBeenCalledTimes(1);
  });
});