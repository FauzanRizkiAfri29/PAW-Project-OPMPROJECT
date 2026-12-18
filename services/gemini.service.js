const { ai, MODEL } = require("../config/gemini");
const { buildSystemInstruction } = require("../config/aiPrompt");
const telegramService = require("./telegram.service");

const MAX_RETRY = 3;
const RETRYABLE_STATUS = [429, 500, 503];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Ambil jumlah token dari respons Gemini (bisa kosong jika API tidak mengirimnya)
function bacaToken(response) {
  const u = (response && response.usageMetadata) || {};
  return {
    prompt: u.promptTokenCount ?? null,
    jawaban: u.candidatesTokenCount ?? null,
    total: u.totalTokenCount ?? null,
  };
}

// Fungsi umum: kirim isi + instruksi sistem ke Gemini, ulangi otomatis jika layanan sibuk.
// Mengembalikan teks beserta latency (ms) dan jumlah token. Dipakai bersama oleh chat, materi, dan soal.
async function generateTextWithMetrics(contents, systemInstruction, extraConfig = {}) {
  if (!ai) {
    const err = new Error("GEMINI_API_KEY belum diisi di file .env");
    err.code = "NO_API_KEY";
    telegramService.kirimNotifikasiAiGagal(err);
    throw err;
  }
  let lastError;
  const mulai = Date.now();

  for (let attempt = 1; attempt <= MAX_RETRY; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents,
        config: { systemInstruction, ...extraConfig },
      });

      const hasil = {
        text: response.text || null,
        latencyMs: Date.now() - mulai,
        token: bacaToken(response),
        percobaan: attempt,
      };

      // Catat metrik di log server (tidak dicetak saat test berjalan)
      if (process.env.NODE_ENV !== "test") {
        const t = hasil.token;
        console.log(
          `[AI] model=${MODEL} latency=${hasil.latencyMs}ms percobaan=${attempt} token(prompt=${t.prompt}, jawaban=${t.jawaban}, total=${t.total})`
        );
      }
      return hasil;
    } catch (err) {
      lastError = err;
      const status = Number(err.status || err.code);
      const bisaDiulang =
        RETRYABLE_STATUS.includes(status) ||
        /UNAVAILABLE|high demand/i.test(err.message || "");

      if (!bisaDiulang || attempt === MAX_RETRY) break;
      await sleep(attempt * 2000);
    }
  }

  telegramService.kirimNotifikasiAiGagal(lastError);
  throw lastError;
}

// Versi lama: hanya mengembalikan teks (dipakai materi dan soal)
async function generateText(contents, systemInstruction, extraConfig = {}) {
  const { text } = await generateTextWithMetrics(contents, systemInstruction, extraConfig);
  return text;
}

const JAWABAN_KOSONG =
  "Maaf, aku belum bisa menjawab itu. Coba tanyakan dengan cara lain atau tanya Bapak/Ibu guru ya.";

// Fungsi khusus chat siswa
async function generateReply(message, context) {
  const text = await generateText(message, buildSystemInstruction(context));
  return text || JAWABAN_KOSONG;
}

// Seperti generateReply, tetapi mengembalikan juga latency dan token (dipakai skrip evaluasi)
async function generateReplyWithMetrics(message, context) {
  const hasil = await generateTextWithMetrics(message, buildSystemInstruction(context));
  return { ...hasil, text: hasil.text || JAWABAN_KOSONG };
}

module.exports = { generateText, generateTextWithMetrics, generateReply, generateReplyWithMetrics };