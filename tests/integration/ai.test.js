import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
const request = require('supertest');
const app = require('../../app');
const { ai } = require('../../config/gemini');
const { soalValid } = require('../fixtures/data');

// Hanya Gemini yang dipalsukan; route, middleware, controller, dan service asli
const balasan = (text) => vi.spyOn(ai.models, 'generateContent').mockResolvedValue({ text });
const gagal = (status) =>
  vi.spyOn(ai.models, 'generateContent').mockRejectedValue(Object.assign(new Error('gagal'), { status }));

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe('API AI', () => {
  it('POST /api/ai/chat mengembalikan balasan', async () => {
    balasan('Wudu adalah bersuci.');
    const res = await request(app).post('/api/ai/chat').send({ message: 'Apa itu wudu?' });
    expect(res.status).toBe(200);
    expect(res.body.data.reply).toBe('Wudu adalah bersuci.');
  });

  it('POST /api/ai/chat menolak pesan kosong tanpa memanggil AI', async () => {
    const mock = balasan('x');
    const res = await request(app).post('/api/ai/chat').send({ message: '' });
    expect(res.status).toBe(400);
    expect(mock).not.toHaveBeenCalled();
  });

  it('POST /api/ai/chat mengembalikan 500 untuk error AI', async () => {
    gagal(401);
    const res = await request(app).post('/api/ai/chat').send({ message: 'halo' });
    expect(res.status).toBe(500);
  });

  it('POST /api/ai/materi berhasil', async () => {
    balasan('JUDUL: Wudu');
    const res = await request(app).post('/api/ai/materi').send({ topik: 'Wudu' });
    expect(res.status).toBe(200);
    expect(res.body.data.materi).toContain('Wudu');
  });

  it('POST /api/ai/materi menolak topik bukan PAI (422)', async () => {
    balasan('TOPIK_BUKAN_PAI');
    const res = await request(app).post('/api/ai/materi').send({ topik: 'Sepak bola' });
    expect(res.status).toBe(422);
  });

  it('POST /api/ai/soal berhasil', async () => {
    balasan(JSON.stringify({ soal: [soalValid] }));
    const res = await request(app).post('/api/ai/soal').send({ topik: 'Rukun Islam', jumlah: 1 });
    expect(res.status).toBe(200);
    expect(res.body.data.soal).toHaveLength(1);
  });

  it.each([
    ['bukan JSON', 'halo', 502],
    ['topik bukan PAI', '{"error":"TOPIK_BUKAN_PAI"}', 422],
  ])('POST /api/ai/soal: %s', async (_nama, text, status) => {
    balasan(text);
    const res = await request(app).post('/api/ai/soal').send({ topik: 'Zakat' });
    expect(res.status).toBe(status);
  });
});