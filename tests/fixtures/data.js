// Data contoh yang dipakai bersama oleh unit test dan integration test
const soalValid = {
  pertanyaan: 'Rukun Islam yang pertama adalah?',
  pilihan: { A: 'Syahadat', B: 'Salat', C: 'Zakat', D: 'Puasa' },
  jawaban: 'A',
  pembahasan: 'Syahadat adalah rukun Islam pertama.',
};

const barisSoal = {
  id: 1,
  jenis: 'soal',
  topik: 'Rukun Islam',
  isi: JSON.stringify([soalValid]),
  untukKuis: true,
  createdAt: '2026-12-01T00:00:00.000Z',
};

const barisMateri = {
  id: 2,
  jenis: 'materi',
  topik: 'Wudu',
  isi: 'JUDUL: Wudu',
  untukKuis: false,
  createdAt: '2026-12-01T00:00:00.000Z',
};

module.exports = { soalValid, barisSoal, barisMateri };