import { describe, it, expect, vi, afterEach } from 'vitest';
const { Op } = require('sequelize');
const Riwayat = require('../../../models/riwayat.model');
const telegramService = require('../../../services/telegram.service');
const riwayatService = require('../../../services/riwayat.service');
const { barisMateri, barisSoal } = require('../../fixtures/data');

afterEach(() => {
  vi.restoreAllMocks();
});

describe('riwayat.service', () => {
  describe('simpanRiwayat', () => {
    it('memanggil Riwayat.create lalu mengirim notifikasi setelah sukses', async () => {
      const createSpy = vi.spyOn(Riwayat, 'create').mockResolvedValue(barisMateri);
      const notifSpy = vi
        .spyOn(telegramService, 'kirimNotifikasiRiwayatBaru')
        .mockResolvedValue(false);

      const hasil = await riwayatService.simpanRiwayat({
        jenis: 'materi',
        topik: 'Wudu',
        isi: 'JUDUL: Wudu',
      });

      expect(hasil).toEqual(barisMateri);
      expect(createSpy).toHaveBeenCalledWith({
        jenis: 'materi',
        topik: 'Wudu',
        isi: 'JUDUL: Wudu',
      });
      expect(notifSpy).toHaveBeenCalledWith(barisMateri);
      expect(createSpy.mock.invocationCallOrder[0]).toBeLessThan(
        notifSpy.mock.invocationCallOrder[0]
      );
    });

    it('meneruskan error jika create gagal dan tidak memanggil notifikasi', async () => {
      vi.spyOn(Riwayat, 'create').mockRejectedValue(new Error('DB gagal'));
      const notifSpy = vi.spyOn(telegramService, 'kirimNotifikasiRiwayatBaru');

      await expect(
        riwayatService.simpanRiwayat({ jenis: 'materi', topik: 'Wudu', isi: 'isi' })
      ).rejects.toThrow('DB gagal');
      expect(notifSpy).not.toHaveBeenCalled();
    });
  });

  describe('daftarRiwayat', () => {
    it('memakai filter jenis valid dan mengabaikan jenis tidak valid', async () => {
      const findSpy = vi.spyOn(Riwayat, 'findAll').mockResolvedValue([barisSoal]);

      await riwayatService.daftarRiwayat({ jenis: 'soal' });
      expect(findSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ where: { jenis: 'soal' }, limit: 50 })
      );

      await riwayatService.daftarRiwayat({ jenis: 'tidak_valid' });
      expect(findSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ where: {}, limit: 50 })
      );
    });

    it('memakai limit angka positif jika diberikan dan default 50 jika tanpa limit', async () => {
      const findSpy = vi.spyOn(Riwayat, 'findAll').mockResolvedValue([]);

      await riwayatService.daftarRiwayat({ limit: 5 });
      expect(findSpy).toHaveBeenLastCalledWith(expect.objectContaining({ limit: 5 }));

      await riwayatService.daftarRiwayat({});
      expect(findSpy).toHaveBeenLastCalledWith(expect.objectContaining({ limit: 50 }));
    });

    it('meng-escape karakter % dan _ pada pencarian q di pola LIKE', async () => {
      const findSpy = vi.spyOn(Riwayat, 'findAll').mockResolvedValue([]);

      await riwayatService.daftarRiwayat({ q: '100%_test' });

      expect(findSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            topik: { [Op.like]: '%100\\%\\_test%' },
          },
        })
      );
    });
  });

  describe('aturKuis', () => {
    it('mengembalikan null jika id tidak ditemukan', async () => {
      vi.spyOn(Riwayat, 'findByPk').mockResolvedValue(null);
      const notifSpy = vi.spyOn(telegramService, 'kirimNotifikasiKuis');

      await expect(riwayatService.aturKuis(999, true)).resolves.toBeNull();
      expect(notifSpy).not.toHaveBeenCalled();
    });

    it('melempar error code BUKAN_SOAL jika jenis bukan soal', async () => {
      vi.spyOn(Riwayat, 'findByPk').mockResolvedValue(barisMateri);
      const notifSpy = vi.spyOn(telegramService, 'kirimNotifikasiKuis');

      await expect(riwayatService.aturKuis(2, true)).rejects.toMatchObject({
        code: 'BUKAN_SOAL',
      });
      expect(notifSpy).not.toHaveBeenCalled();
    });

    it('menyimpan perubahan dan memanggil notifikasi kuis saat sukses', async () => {
      const baris = { ...barisSoal, untukKuis: false, save: vi.fn().mockResolvedValue() };
      vi.spyOn(Riwayat, 'findByPk').mockResolvedValue(baris);
      const notifSpy = vi.spyOn(telegramService, 'kirimNotifikasiKuis').mockResolvedValue(false);

      const hasil = await riwayatService.aturKuis(1, true);

      expect(baris.untukKuis).toBe(true);
      expect(baris.save).toHaveBeenCalledTimes(1);
      expect(notifSpy).toHaveBeenCalledWith(baris);
      expect(hasil).toBe(baris);
    });
  });

  describe('hitungStatistik', () => {
    it('mengembalikan totalMateri, totalSoal, dan totalKuis dari tiga hasil count', async () => {
      const countSpy = vi
        .spyOn(Riwayat, 'count')
        .mockResolvedValueOnce(10)
        .mockResolvedValueOnce(5)
        .mockResolvedValueOnce(2);

      const hasil = await riwayatService.hitungStatistik();

      expect(countSpy).toHaveBeenCalledTimes(3);
      expect(hasil).toEqual({ totalMateri: 10, totalSoal: 5, totalKuis: 2 });
    });
  });
});
