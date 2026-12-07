import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
const request = require('supertest');
const app = require('../../app');
const Riwayat = require('../../models/riwayat.model');
const { barisSoal, barisMateri } = require('../fixtures/data');

// Database dipalsukan, jadi data asli tidak tersentuh
beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe('API riwayat', () => {
  it('POST /api/riwayat menyimpan materi', async () => {
    vi.spyOn(Riwayat, 'create').mockResolvedValue(barisMateri);
    const res = await request(app).post('/api/riwayat').send({ jenis: 'materi', topik: 'Wudu', isi: 'isi' });
    expect(res.status).toBe(201);
    expect(res.body.data.id).toBe(2);
  });

  it('GET /api/riwayat menampilkan daftar', async () => {
    const mock = vi.spyOn(Riwayat, 'findAll').mockResolvedValue([barisSoal]);
    const res = await request(app).get('/api/riwayat?jenis=soal');
    expect(res.status).toBe(200);
    expect(mock).toHaveBeenCalledWith(expect.objectContaining({ where: { jenis: 'soal' } }));
  });

  it('GET /api/riwayat/:id mengembalikan 404 jika tidak ada', async () => {
    vi.spyOn(Riwayat, 'findByPk').mockResolvedValue(null);
    const res = await request(app).get('/api/riwayat/99');
    expect(res.status).toBe(404);
  });

  it('GET /api/riwayat/:id menolak id tidak valid', async () => {
    const res = await request(app).get('/api/riwayat/abc');
    expect(res.status).toBe(400);
  });

  it('DELETE /api/riwayat/:id menghapus data', async () => {
    vi.spyOn(Riwayat, 'destroy').mockResolvedValue(1);
    const res = await request(app).delete('/api/riwayat/1');
    expect(res.status).toBe(200);
  });

  it('PATCH /api/riwayat/:id/kuis menandai soal sebagai kuis', async () => {
    const baris = { ...barisSoal, untukKuis: false, save: vi.fn() };
    vi.spyOn(Riwayat, 'findByPk').mockResolvedValue(baris);
    const res = await request(app).patch('/api/riwayat/1/kuis').send({ untukKuis: true });
    expect(res.status).toBe(200);
    expect(baris.save).toHaveBeenCalled();
  });

  it('PATCH menolak materi dijadikan kuis', async () => {
    vi.spyOn(Riwayat, 'findByPk').mockResolvedValue(barisMateri);
    const res = await request(app).patch('/api/riwayat/2/kuis').send({ untukKuis: true });
    expect(res.status).toBe(400);
  });
});

describe('API kuis', () => {
  it('POST /api/kuis/:id/nilai menilai jawaban', async () => {
    vi.spyOn(Riwayat, 'findOne').mockResolvedValue(barisSoal);
    const res = await request(app).post('/api/kuis/1/nilai').send({ jawaban: ['B'] });
    expect(res.status).toBe(200);
    expect(res.body.data.nilai).toBe(0);
  });
});

describe('halaman', () => {
  it.each(['/', '/chat', '/guru/materi', '/guru/soal', '/guru/riwayat', '/kuis', '/api/status'])(
    'GET %s mengembalikan 200',
    async (url) => {
      const res = await request(app).get(url);
      expect(res.status).toBe(200);
    }
  );

  it('GET alamat yang tidak ada mengembalikan 404', async () => {
    const res = await request(app).get('/tidak-ada');
    expect(res.status).toBe(404);
    expect(res.text).toContain('Halaman tidak ditemukan');
  });
});