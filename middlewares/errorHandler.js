// Penangkap error terpusat: detail teknis hanya masuk log server, tidak dikirim ke klien
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // JSON dari klien rusak (dilempar oleh express.json)
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Format JSON tidak valid.',
    });
  }

  // Body terlalu besar
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Data yang dikirim terlalu besar.',
    });
  }

  console.error('Error tak terduga:', err.message);
  return res.status(500).json({
    success: false,
    message: 'Terjadi kesalahan pada server.',
  });
}

module.exports = errorHandler;