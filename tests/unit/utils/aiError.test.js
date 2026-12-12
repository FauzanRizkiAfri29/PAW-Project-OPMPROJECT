import { describe, it, expect } from 'vitest';
const { pesanErrorAI } = require('../../../utils/aiError');

describe('pesanErrorAI', () => {
  it('mengenali API key yang belum diisi', () => {
    const hasil = pesanErrorAI(Object.assign(new Error('x'), { code: 'NO_API_KEY' }));
    expect(hasil.status).toBe(503);
    expect(hasil.message).toMatch(/belum dikonfigurasi/);
  });

  it('mengenali API key tidak valid (401)', () => {
    expect(pesanErrorAI(Object.assign(new Error('x'), { status: 401 })).message).toMatch(/tidak valid/);
  });

  it('mengenali kuota habis (429)', () => {
    expect(pesanErrorAI(Object.assign(new Error('x'), { status: 429 })).message).toMatch(/Kuota/);
  });

  it('mengenali layanan sibuk (503)', () => {
    expect(pesanErrorAI(Object.assign(new Error('x'), { status: 503 })).message).toMatch(/sibuk/);
  });

  it('mengembalikan null untuk error lain', () => {
    expect(pesanErrorAI(new Error('lain'))).toBeNull();
  });
});