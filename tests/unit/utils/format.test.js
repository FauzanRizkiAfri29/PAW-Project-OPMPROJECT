import { describe, it, expect } from 'vitest';
const { formatRupiah, formatUptime } = require('../../../utils/format');

describe('utils/format', () => {
  it('mengubah detik menjadi jam, menit, detik', () => {
    expect(formatUptime(3661)).toBe('1j 1m 1d');
  });

  it('memformat angka menjadi rupiah', () => {
    expect(formatRupiah(10000)).toContain('10.000');
  });
});