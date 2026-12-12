const { pesanErrorAI } = require("../utils/aiError");
const { generateReply } = require("../services/gemini.service");

async function chat(req, res) {
  try {
    const reply = await generateReply(req.body.message, req.body.context);

    return res.status(200).json({
      success: true,
      data: { reply },
    });
  } catch (err) {
    console.error("Gemini error:", err.message);

    const dikenal = pesanErrorAI(err);
    if (dikenal) {
      return res.status(dikenal.status).json({ success: false, message: dikenal.message });
    }

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat memproses pertanyaan.",
    });
  }
}

// GET /chat
function renderChatPage(req, res) {
  res.render("chat", { title: "Tanya PAI" });
}

module.exports = { chat, renderChatPage };