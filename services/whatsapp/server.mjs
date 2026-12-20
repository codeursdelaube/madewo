/**
 * Service WhatsApp de Madéwo (Baileys).
 *
 * Garde une session WhatsApp ouverte (appareil lié) et expose une petite API HTTP,
 * protégée par un jeton, que l'app Madéwo appelle pour envoyer ses messages :
 *   GET  /status            état de la connexion
 *   POST /pair  {phone}     code d'appairage (« Lier avec un numéro de téléphone »)
 *   GET  /qr                QR code de connexion (PNG), si une connexion est en attente
 *   POST /send  {phone,text} envoi d'un message (mis en file, espacé)
 *
 * Variables : WHATSAPP_SERVICE_TOKEN (obligatoire), PORT (8080), AUTH_DIR (./auth),
 * SEND_GAP_MS (4000 : pause minimale entre deux messages).
 */
import { createServer } from "node:http";
import { rm } from "node:fs/promises";
import { timingSafeEqual } from "node:crypto";
import { Boom } from "@hapi/boom";
import makeWASocket, {
  Browsers,
  DisconnectReason,
  useMultiFileAuthState,
} from "@whiskeysockets/baileys";
import pino from "pino";
import QRCode from "qrcode";

const TOKEN = process.env.WHATSAPP_SERVICE_TOKEN ?? "";
const PORT = Number(process.env.PORT ?? 8080);
const AUTH_DIR = process.env.AUTH_DIR ?? "./auth";
const SEND_GAP_MS = Number(process.env.SEND_GAP_MS ?? 4000);
if (TOKEN.length < 24) {
  console.error("WHATSAPP_SERVICE_TOKEN manquant ou trop court (24 caractères minimum).");
  process.exit(1);
}

const logger = pino({ level: process.env.LOG_LEVEL ?? "warn" });
let sock = null;
let state = "connecting";
let lastQr = null;

async function connect() {
  const { state: auth, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
  sock = makeWASocket({
    auth,
    logger,
    browser: Browsers.ubuntu("Madéwo"),
    markOnlineOnConnect: false,
    syncFullHistory: false,
  });
  sock.ev.on("creds.update", saveCreds);
  sock.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
    if (qr) lastQr = qr;
    if (connection === "open") {
      state = "open";
      lastQr = null;
      console.log("WhatsApp connecté :", sock.user?.id ?? "");
    }
    if (connection === "close") {
      state = "close";
      const code = new Boom(lastDisconnect?.error)?.output?.statusCode;
      if (code === DisconnectReason.loggedOut) {
        // Appareil retiré depuis le téléphone : on repart d'une session vierge.
        console.warn("Session déconnectée depuis le téléphone : nouvel appairage nécessaire.");
        await rm(AUTH_DIR, { recursive: true, force: true });
      }
      state = "connecting";
      setTimeout(() => connect().catch((e) => console.error(e)), 2000);
    }
  });
}

/* ── File d'envoi : un message à la fois, espacés (limite le risque de blocage) ── */
let queue = Promise.resolve();
let lastSent = 0;
function enqueue(task) {
  const run = queue.then(async () => {
    const wait = lastSent + SEND_GAP_MS + Math.floor(Math.random() * 2000) - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    try {
      return await task();
    } finally {
      lastSent = Date.now();
    }
  });
  queue = run.catch(() => undefined);
  return run;
}

async function sendText(phone, text) {
  if (state !== "open" || !sock) throw Object.assign(new Error("not_connected"), { status: 503 });
  const digits = String(phone).replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15)
    throw Object.assign(new Error("invalid_phone"), { status: 400 });
  const [found] = (await sock.onWhatsApp(digits)) ?? [];
  if (!found?.exists) throw Object.assign(new Error("not_on_whatsapp"), { status: 422 });
  const sent = await sock.sendMessage(found.jid, { text: String(text).slice(0, 4000) });
  return sent?.key?.id ?? null;
}

/* ── API HTTP ──────────────────────────────────────────────────────────────── */
function authorized(req) {
  const given = Buffer.from(req.headers.authorization ?? "");
  const expected = Buffer.from(`Bearer ${TOKEN}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

function json(res, status, body) {
  res.writeHead(status, {
    "content-type": "application/json",
    "x-content-type-options": "nosniff",
    "cache-control": "no-store",
  });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 20_000) throw Object.assign(new Error("too_large"), { status: 413 });
  }
  try {
    return raw ? JSON.parse(raw) : {};
  } catch {
    throw Object.assign(new Error("invalid_json"), { status: 400 });
  }
}

const server = createServer(async (req, res) => {
  const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
  if (pathname === "/health") return json(res, 200, { ok: true });
  if (!authorized(req)) return json(res, 401, { error: "unauthorized" });
  try {
    if (req.method === "GET" && pathname === "/status")
      return json(res, 200, { state, me: sock?.user?.id ?? null });

    if (req.method === "GET" && pathname === "/qr") {
      if (!lastQr) return json(res, 404, { error: "no_qr" });
      const png = await QRCode.toBuffer(lastQr, { width: 400, margin: 2 });
      res.writeHead(200, {
        "content-type": "image/png",
        "x-content-type-options": "nosniff",
        "cache-control": "no-store",
      });
      return res.end(png);
    }

    if (req.method === "POST" && pathname === "/pair") {
      const { phone } = await readJson(req);
      const digits = String(phone ?? "").replace(/\D/g, "");
      if (digits.length < 8 || digits.length > 15)
        return json(res, 400, { error: "invalid_phone" });
      if (sock?.authState?.creds?.registered)
        return json(res, 409, { error: "already_paired" });
      const code = await sock.requestPairingCode(digits);
      return json(res, 200, { code });
    }

    if (req.method === "POST" && pathname === "/send") {
      const { phone, text } = await readJson(req);
      if (!phone || !text) return json(res, 400, { error: "phone_and_text_required" });
      const id = await enqueue(() => sendText(phone, text));
      return json(res, 200, { ok: true, id });
    }

    return json(res, 404, { error: "not_found" });
  } catch (e) {
    if (e.status && e.status < 500) {
      return json(res, e.status, { error: e.message ?? "error" });
    }
    console.error("[whatsapp]", e.message ?? e);
    return json(res, e.status ?? 500, { error: "internal_error" });
  }
});

await connect();
server.listen(PORT, () => console.log(`Service WhatsApp Madéwo sur le port ${PORT}`));
