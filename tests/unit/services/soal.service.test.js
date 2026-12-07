import { describe, it, expect, vi, afterEach } from 'vitest';
const { ai } = require('../../../config/gemini');
const { generateSoal, normalisasiSoal } = require('../../../services/soal.service');
const { generateMateri } = require('../../../services/materi.service');
const { soalValid } = require('../../fixtures/data');

const balasan = (text) => vi.spyOn(ai.models, 'generateContent').mockResolvedValue({ text });

afterEach(() => vi.restoreAllMocks());

describe('normalisasiSoal', () => {
  it('menerima soal lengkap dan membesarkan huruf kunci', () => {
    expect(normalisasiSoal({ ...soalValid, jawaban: ' a ' }).jawaban).toBe('A');
  });

  it.each([
    ['kosong', null],
    ['tanpa pilihan', { pertanyaan: 'x' }],
    ['pilihan kurang', { ...soalValid, pilihan: { A: 'a' } }],
    ['kunci di luar A-D', { ...soalValid, jawaban: 'E' }],
  ])('menolak soal %s', (_nama, item) => {
    expect(normalisasiSoal(item)).toBeNull();
  });
});

describe('generateSoal', () => {
  it('membaca JSON yang dibungkus pagar kode', async () => {
    balasan('```json\n' + JSON.stringify({ soal: [soalValid] }) + '\n```');
    await expect(generateSoal('Rukun Islam', 1)).resolves.toHaveLength(1);
  });

  it.each([
    ['balasan kosong', '', 502],
    ['bukan JSON', 'halo', 502],
    ['topik bukan PAI', '{"error":"TOPIK_BUKAN_PAI"}', 422],
    ['tanpa soal valid', '{"soal":[]}', 502],
  ])('melempar error untuk %s', async (_nama, text, status) => {
    balasan(text);
    await expect(generateSoal('x', 1)).rejects.toMatchObject({ status });
  });
});

describe('generateMateri', () => {
  it('mengembalikan materi tanpa spasi berlebih', async () => {
    balasan('  JUDUL: Wudu  ');
    await expect(generateMateri('Wudu')).resolves.toBe('JUDUL: Wudu');
  });

  it('menolak topik bukan PAI dengan status 422', async () => {
    balasan('TOPIK_BUKAN_PAI');
    await expect(generateMateri('Sepak bola')).rejects.toMatchObject({ status: 422 });
  });

  it('menolak balasan kosong', async () => {
    balasan('');
    await expect(generateMateri('Wudu')).rejects.toThrow('Respons AI kosong');
  });
});