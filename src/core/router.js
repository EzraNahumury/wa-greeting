const { getGreetingReply } = require("../handlers/commandHandler");
const { isRateLimited, randomDelay } = require("../utils/throttle");
const { logger, maskPhone } = require("../utils/logger");

// MODE GREETING-ONLY:
// Bot HANYA membalas pesan greeting (halo/hi/selamat pagi/assalamualaikum/menu/dll).
// Semua pesan lain (tanya harga, order, kirim gambar, dsb) DIABAIKAN — bot diam,
// biar diteruskan ke admin manusia. AI (Ollama) & command lain dimatikan.
async function routeMessage(sock, msg) {
  try {
    const jid = msg.key.remoteJid;

    // Skip group, broadcast, status
    if (jid.endsWith("@g.us")) return;
    if (jid === "status@broadcast" || jid.includes("broadcast")) return;

    // Extract text dari berbagai tipe pesan
    const text =
      msg.message?.conversation ||
      msg.message?.extendedTextMessage?.text ||
      msg.message?.imageMessage?.caption ||
      msg.message?.videoMessage?.caption ||
      "";

    if (!text || text.trim() === "") return;

    // Cuma greeting yang dibalas; selain itu bot diam.
    const greetingReply = getGreetingReply(text);
    if (!greetingReply) {
      logger.debug({ jid: maskPhone(jid) }, "Bukan greeting — diabaikan");
      return;
    }

    const phone = jid.replace("@s.whatsapp.net", "");

    // Rate limit (anti-spam greeting)
    if (isRateLimited(phone)) {
      logger.warn({ phone: maskPhone(phone) }, "Rate limited (greeting)");
      return;
    }

    logger.info({ phone: maskPhone(phone) }, "Greeting diterima — membalas");
    await randomDelay();
    await sendMessage(sock, jid, greetingReply);
  } catch (err) {
    logger.error({ err: err.message }, "routeMessage error");
  }
}

async function sendMessage(sock, jid, text) {
  try {
    await sock.sendMessage(jid, { text });
  } catch (err) {
    logger.error({ jid, err: err.message }, "Failed to send message");
  }
}

module.exports = { routeMessage };
