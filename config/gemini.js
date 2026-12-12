require("dotenv").config();
const { GoogleGenAI } = require("@google/genai");

// Jika API key kosong, aplikasi tetap menyala (ai = null). Error ditangani saat fitur AI dipakai.
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

module.exports = { ai, MODEL };