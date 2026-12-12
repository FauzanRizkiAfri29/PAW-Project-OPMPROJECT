// Memetakan error dari layanan AI menjadi respons yang ramah. Detail teknis hanya masuk log server.
// Mengembalikan null jika error bukan jenis yang dikenal (controller memakai pesan umumnya sendiri).
function pesanErrorAI(err) {
  if (err.code === 'NO_API_KEY') {
    return { status: 503, message: 'Layanan AI belum dikonfigurasi (API key belum diisi). Hubungi admin.' };
  }

  const status = Number(err.status || err.code);

  if (status === 401 || status === 403 || /API key not valid|API_KEY_INVALID/i.test(err.message || '')) {
    return { status: 503, message: 'API key AI tidak valid. Hubungi admin.' };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(err.message || '')) {
    return { status: 503, message: 'Kuota layanan AI sedang habis. Coba lagi nanti.' };
  }
  if (status === 503) {
    return { status: 503, message: 'Layanan AI sedang sibuk. Silakan coba lagi beberapa saat.' };
  }
  return null;
}

module.exports = { pesanErrorAI };