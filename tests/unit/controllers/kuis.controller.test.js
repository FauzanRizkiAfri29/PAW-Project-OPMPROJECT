import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
const Riwayat = require('../../../models/riwayat.model');
const kuisController = require('../../../controllers/kuis.controller');
const { barisSoal } = require('../../fixtures/data');

const buatRes = () => ({ status: vi.fn().mockReturnThis(), json: vi.fn() });

beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => vi.restoreAllMocks());

describe('kuis.controller', () => {
  it('tidak mengirim kunci jawaban ke siswa', async () => {
    vi.spyOn(Riwayat, 'findOne').mockResolvedValue(barisSoal);
    const res = buatRes();

    await kuisController.ambil({ params: { id: '1' } }, res);

    const soal = res.json.mock.calls[0][0].data.soal[0];
    expect(soal).not.toHaveProperty('jawaban');
    expect(soal).not.toHaveProperty('pembahasan');
  });

  it('menghitung nilai 100 jika jawaban benar semua', async () => {
    vi.spyOn(Riwayat, 'findOne').mockResolvedValue(barisSoal);
    const res = buatRes();

    await kuisController.nilai({ params: { id: '1' }, body: { jawaban: ['A'] } }, res);

    expect(res.json.mock.calls[0][0].data).toMatchObject({ benar: 1, total: 1, nilai: 100 });
  });

  it('mengembalikan 503 jika database mati', async () => {
    const err = Object.assign(new Error('mati'), { name: 'SequelizeConnectionRefusedError' });
    vi.spyOn(Riwayat, 'findAll').mockRejectedValue(err);
    const res = buatRes();

    await kuisController.daftar({}, res);

    expect(res.status).toHaveBeenCalledWith(503);
  });
});