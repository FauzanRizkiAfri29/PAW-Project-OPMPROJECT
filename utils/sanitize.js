// Membersihkan teks pendek (misalnya topik) sebelum divalidasi dan disimpan
function bersihkanTeks(teks) {
  return String(teks)
    .replace(/<[^>]*>/g, '')                // buang tag HTML lengkap, contoh <b>...</b>
    .replace(/[<>]/g, '')                   // buang sisa tanda < atau > yang tidak berpasangan
    .replace(/[\u0000-\u001F\u007F]/g, ' ') // ganti karakter kontrol dengan spasi
    .replace(/\s+/g, ' ')                   // rapikan spasi berlebih
    .trim();
}

module.exports = { bersihkanTeks };