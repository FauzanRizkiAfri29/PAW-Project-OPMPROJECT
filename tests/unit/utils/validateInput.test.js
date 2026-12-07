import { describe, it, expect, vi } from 'vitest';
const validateChatInput = require('../../../middlewares/validateChatInput');
const validateMateriInput = require('../../../middlewares/validateMateriInput');
const validateSoalInput = require('../../../middlewares/validateSoalInput');
const validateRiwayatInput = require('../../../middlewares/validateRiwayatInput');
const { soalValid } = require('../../fixtures/data');

// Jalankan middleware dengan req/res/next palsu
function jalankan(middleware, body) {
  const req = { body };
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  const next = vi.fn();
  middleware(req, res, next);
  return { req, res, next };
}

describe('validateChatInput', () => {
  it('meloloskan pesan valid dan memangkas spasi', () => {
    const { req, next } = jalankan(validateChatInput, { message: '  Apa itu wudu?  ' });
    expect(next).toHaveBeenCalled();
    expect(req.body.message).toBe('Apa itu wudu?');
  });

  it.each([
    ['pesan kosong', { message: '   ' }],
    ['pesan bukan teks', { message: 123 }],
    ['pesan terlalu panjang', { message: 'a'.repeat(501) }],
    ['context bukan teks', { message: 'halo', context: 5 }],
    ['body tidak ada', undefined],
  ])('menolak %s dengan status 400', (_nama, body) => {
    const { res, next } = jalankan(validateChatInput, body);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });
});

describe('validateMateriInput', () => {
  it('meloloskan topik valid', () => {
    const { req, next } = jalankan(validateMateriInput, { topik: ' Wudu ' });
    expect(next).toHaveBeenCalled();
    expect(req.body.topik).toBe('Wudu');
  });

  it.each([[undefined], [{ topik: '' }], [{ topik: 'ab' }], [{ topik: 'a'.repeat(101) }]])(
    'menolak body %j',
    (body) => {
      const { res, next } = jalankan(validateMateriInput, body);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(next).not.toHaveBeenCalled();
    }
  );
});

describe('validateSoalInput', () => {
  it('memakai jumlah bawaan 5 jika kosong', () => {
    const { req, next } = jalankan(validateSoalInput, { topik: 'Zakat' });
    expect(next).toHaveBeenCalled();
    expect(req.body.jumlah).toBe(5);
  });

  it('mengubah jumlah teks menjadi angka', () => {
    const { req } = jalankan(validateSoalInput, { topik: 'Zakat', jumlah: '3' });
    expect(req.body.jumlah).toBe(3);
  });

  it.each([
    [undefined],
    [{ topik: 'ab' }],
    [{ topik: 'Zakat', jumlah: 0 }],
    [{ topik: 'Zakat', jumlah: 11 }],
    [{ topik: 'Zakat', jumlah: 2.5 }],
  ])('menolak body %j', (body) => {
    const { res, next } = jalankan(validateSoalInput, body);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });
});

describe('validateRiwayatInput', () => {
  it('meloloskan materi valid', () => {
    const { next } = jalankan(validateRiwayatInput, { jenis: 'materi', topik: 'Wudu', isi: ' isi ' });
    expect(next).toHaveBeenCalled();
  });

  it('menyimpan daftar soal sebagai teks JSON', () => {
    const { req, next } = jalankan(validateRiwayatInput, { jenis: 'soal', topik: 'Zakat', isi: [soalValid] });
    expect(next).toHaveBeenCalled();
    expect(JSON.parse(req.body.isi)).toHaveLength(1);
  });

  it.each([
    [undefined],
    [{ jenis: 'lain', topik: 'Wudu', isi: 'x' }],
    [{ jenis: 'materi', topik: 'ab', isi: 'x' }],
    [{ jenis: 'materi', topik: 'Wudu', isi: '' }],
    [{ jenis: 'materi', topik: 'Wudu', isi: 'a'.repeat(10001) }],
    [{ jenis: 'soal', topik: 'Zakat', isi: [] }],
    [{ jenis: 'soal', topik: 'Zakat', isi: [{ pertanyaan: 'x' }] }],
  ])('menolak data riwayat tidak valid (kasus %#)', (body) => {
    const { res, next } = jalankan(validateRiwayatInput, body);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });
});