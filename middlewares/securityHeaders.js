// Header keamanan untuk semua respons
const CSP = [
  "default-src 'self'",     // semua sumber hanya dari server sendiri
  "script-src 'self'",      // script inline dan dari domain lain diblokir
  "style-src 'self'",       // style inline dan dari domain lain diblokir
  "img-src 'self' data:",
  "connect-src 'self'",     // fetch hanya ke server sendiri
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'", // halaman tidak boleh dibuka dalam iframe
].join('; ');

function securityHeaders(req, res, next) {
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
}

module.exports = securityHeaders;