"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = __dirname;
const DASH_DIR_NAME = "ssj(fienfZSdfkn";
const DASH_BASE = "/HDBacnnjDUWU348y343/" + DASH_DIR_NAME;
const ADMIN_DIR = path.join(ROOT, "HDBacnnjDUWU348y343", DASH_DIR_NAME);
const DATA_DIR = path.join(ADMIN_DIR, "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

const FILES = {
  wedding: path.join(DATA_DIR, "wedding.json"),
  rsvps: path.join(DATA_DIR, "rsvps.json"),
  guests: path.join(DATA_DIR, "guests.json"),
  users: path.join(DATA_DIR, "users.json")
};

const PORT = Number(process.env.PORT) || 3000;
const MAX_BODY = 20 * 1024 * 1024;
const IMAGE_MAX = 8 * 1024 * 1024;
const AUDIO_MAX = 10 * 1024 * 1024;
const SESSION_COOKIE = "wedding_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".oga": "audio/ogg",
  ".wav": "audio/wav",
  ".aac": "audio/aac",
  ".webm": "audio/webm",
  ".flac": "audio/flac",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8"
};

function ensureStore() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  if (!fs.existsSync(FILES.wedding)) {
    fs.writeFileSync(FILES.wedding, JSON.stringify(loadDefaults(), null, 2), "utf8");
  }
  if (!fs.existsSync(FILES.rsvps)) {
    fs.writeFileSync(FILES.rsvps, "[]\n", "utf8");
  }
  if (!fs.existsSync(FILES.guests)) {
    fs.writeFileSync(FILES.guests, "[]\n", "utf8");
  }
  if (!fs.existsSync(FILES.users)) {
    fs.writeFileSync(FILES.users, JSON.stringify({ users: [] }, null, 2) + "\n", "utf8");
  }
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    return fallback;
  }
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf8");
}

const sessions = new Map();
const loginFailures = new Map();

function getUsers() {
  const store = readJson(FILES.users, { users: [] });
  if (!store || !Array.isArray(store.users)) return { users: [] };
  return store;
}

function writeUsers(store) {
  writeJson(FILES.users, store);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return { salt: salt, hash: hash };
}

function verifyPassword(password, user) {
  if (!user || !user.salt || !user.hash) return false;
  const hash = crypto.scryptSync(String(password), user.salt, 64);
  const expected = Buffer.from(user.hash, "hex");
  return hash.length === expected.length && crypto.timingSafeEqual(hash, expected);
}

function parseCookies(req) {
  const raw = req.headers.cookie || "";
  const out = {};
  raw.split(";").forEach(function (part) {
    const index = part.indexOf("=");
    if (index === -1) return;
    const key = part.slice(0, index).trim();
    let value = part.slice(index + 1).trim();
    try { value = decodeURIComponent(value); } catch (error) { /* keep raw */ }
    if (key) out[key] = value;
  });
  return out;
}

function createSession(user) {
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, { userId: user.id, expires: Date.now() + SESSION_TTL_MS });
  return token;
}

function getSessionUser(req) {
  const token = parseCookies(req)[SESSION_COOKIE];
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expires < Date.now()) {
    sessions.delete(token);
    return null;
  }
  const user = getUsers().users.find(function (item) { return item.id === session.userId; });
  if (!user) {
    sessions.delete(token);
    return null;
  }
  return user;
}

function requireUser(req, res, role) {
  const user = getSessionUser(req);
  if (!user) {
    sendJson(res, 401, { ok: false, error: "Silakan masuk terlebih dahulu." });
    return null;
  }
  if (role && user.role !== role) {
    sendJson(res, 403, { ok: false, error: "Anda tidak memiliki akses ke fitur ini." });
    return null;
  }
  return user;
}

function publicUser(user) {
  return { id: user.id, name: user.name, username: user.username, role: user.role };
}

function clientUser(store) {
  return (store || getUsers()).users.find(function (item) { return item.role === "client"; }) || null;
}

function loginKey(req) {
  return req.socket.remoteAddress || "unknown";
}

function isLoginBlocked(key) {
  const entry = loginFailures.get(key);
  if (!entry) return false;
  if (Date.now() - entry.start > LOGIN_WINDOW_MS) {
    loginFailures.delete(key);
    return false;
  }
  return entry.count >= LOGIN_MAX_ATTEMPTS;
}

function recordLoginFailure(key) {
  const now = Date.now();
  const entry = loginFailures.get(key);
  if (!entry || now - entry.start > LOGIN_WINDOW_MS) {
    loginFailures.set(key, { start: now, count: 1 });
    return;
  }
  entry.count += 1;
}

function clearLoginFailures(key) {
  loginFailures.delete(key);
}

function ensureDeveloper() {
  const store = getUsers();
  let developer = store.users.find(function (item) { return item.role === "developer"; });

  if (!developer) {
    const username = String(process.env.DEV_USERNAME || "developer").trim().toLowerCase();
    const password = String(process.env.DEV_PASSWORD || "developer123");
    developer = Object.assign({
      id: uid(),
      username: username,
      name: String(process.env.DEV_NAME || "Developer").trim() || "Developer",
      role: "developer",
      createdAt: new Date().toISOString()
    }, hashPassword(password));
    store.users.push(developer);
    writeUsers(store);
    console.log("Akun developer dibuat -> username: " + username + " | password: " + password);
    return;
  }

  if (process.env.DEV_PASSWORD && !verifyPassword(process.env.DEV_PASSWORD, developer)) {
    Object.assign(developer, hashPassword(process.env.DEV_PASSWORD));
    if (process.env.DEV_USERNAME) developer.username = String(process.env.DEV_USERNAME).trim().toLowerCase();
    if (process.env.DEV_NAME) developer.name = String(process.env.DEV_NAME).trim();
    writeUsers(store);
    console.log("Akun developer diperbarui dari environment.");
  }
}

function loadDefaults() {
  const loaded = require(path.join(ROOT, "assets", "js", "config.js"));
  return JSON.parse(JSON.stringify(loaded || {}));
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function deepMerge(base, override) {
  if (!isPlainObject(base) || !isPlainObject(override)) {
    return override === undefined ? base : override;
  }
  const result = Object.assign({}, base);
  Object.keys(override).forEach(function (key) {
    result[key] = isPlainObject(base[key]) && isPlainObject(override[key])
      ? deepMerge(base[key], override[key])
      : override[key];
  });
  return result;
}

function getEffectiveConfig() {
  return deepMerge(loadDefaults(), readJson(FILES.wedding, {}));
}

function getPublicConfig() {
  const config = getEffectiveConfig();
  config.rsvp = config.rsvp || {};
  config.rsvp.endpoint = "/api/rsvp";
  config.rsvp.api = "/api/rsvps";
  return config;
}

function send(res, status, body, headers) {
  const output = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
  res.writeHead(status, Object.assign({
    "Content-Length": output.length,
    "Cache-Control": "no-store"
  }, headers || {}));
  res.end(output);
}

function sendJson(res, status, data) {
  send(res, status, JSON.stringify(data), { "Content-Type": MIME[".json"] });
}

function readBody(req) {
  return new Promise(function (resolve, reject) {
    let size = 0;
    const chunks = [];
    req.on("data", function (chunk) {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error("Payload terlalu besar"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", function () {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(new Error("JSON tidak valid"));
      }
    });
    req.on("error", reject);
  });
}

function safeJoin(base, target) {
  const resolved = path.resolve(base, "." + path.posix.normalize("/" + target));
  if (resolved !== base && !resolved.startsWith(base + path.sep)) return null;
  return resolved;
}

function serveFile(res, filePath, status) {
  fs.readFile(filePath, function (error, buffer) {
    if (error) {
      send(res, 404, "Tidak ditemukan", { "Content-Type": MIME[".txt"] });
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    send(res, status || 200, buffer, { "Content-Type": MIME[ext] || "application/octet-stream" });
  });
}

function baseUrl(req) {
  const proto = String(req.headers["x-forwarded-proto"] || "http").split(",")[0].trim();
  const host = req.headers.host || "localhost:" + PORT;
  return proto + "://" + host;
}

function guestWithLink(req, guest) {
  const link = baseUrl(req) + "/?nama=" + encodeURIComponent(guest.name || "") +
    (guest.address ? "&alamat=" + encodeURIComponent(guest.address) : "") +
    "&kode=" + encodeURIComponent(guest.token || "");
  return Object.assign({}, guest, { link: link });
}

function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString("hex");
}

function token() {
  return crypto.randomBytes(6).toString("hex");
}

async function handleUpload(req, res) {
  const body = await readBody(req);
  const match = /^data:((?:image|audio)\/[a-z0-9.+-]+);base64,(.+)$/i.exec(String(body.data || ""));
  if (!match) {
    sendJson(res, 400, { ok: false, error: "Format file tidak valid." });
    return;
  }
  const mime = match[1].toLowerCase();
  const extensions = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/svg+xml": "svg",
    "audio/mpeg": "mp3",
    "audio/mp3": "mp3",
    "audio/mp4": "m4a",
    "audio/x-m4a": "m4a",
    "audio/m4a": "m4a",
    "audio/ogg": "ogg",
    "audio/oga": "ogg",
    "audio/wav": "wav",
    "audio/wave": "wav",
    "audio/x-wav": "wav",
    "audio/aac": "aac",
    "audio/webm": "webm",
    "audio/flac": "flac",
    "audio/x-flac": "flac"
  };
  const ext = extensions[mime];
  if (!ext) {
    sendJson(res, 400, { ok: false, error: "Tipe file tidak didukung." });
    return;
  }
  const isAudio = mime.indexOf("audio/") === 0;
  const buffer = Buffer.from(match[2], "base64");
  const maxSize = isAudio ? AUDIO_MAX : IMAGE_MAX;
  if (buffer.length > maxSize) {
    sendJson(res, 400, {
      ok: false,
      error: isAudio ? "Ukuran audio maksimal 10 MB." : "Ukuran gambar maksimal 8 MB."
    });
    return;
  }
  const rawName = String(body.filename || "file")
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9._-]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "file";
  const filename = Date.now() + "-" + crypto.randomBytes(4).toString("hex") + "-" + rawName + "." + ext;
  fs.writeFileSync(path.join(UPLOAD_DIR, filename), buffer);
  sendJson(res, 200, { ok: true, url: "/uploads/" + encodeURIComponent(filename) });
}

async function handleApi(req, res, pathname) {
  const method = req.method;

  if (pathname === "/api/client-config") {
    if (method !== "GET" && method !== "HEAD") {
      sendJson(res, 405, { ok: false, error: "Metode tidak diizinkan." });
      return true;
    }
    send(res, 200, "window.WEDDING_CONFIG = " + JSON.stringify(getPublicConfig(), null, 2) + ";\n", {
      "Content-Type": MIME[".js"]
    });
    return true;
  }

  if (pathname === "/api/login") {
    if (method !== "POST") {
      sendJson(res, 405, { ok: false, error: "Metode tidak diizinkan." });
      return true;
    }
    const key = loginKey(req);
    if (isLoginBlocked(key)) {
      sendJson(res, 429, { ok: false, error: "Terlalu banyak percobaan. Coba lagi dalam beberapa menit." });
      return true;
    }
    const body = await readBody(req);
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const user = getUsers().users.find(function (item) { return item.username === username; });

    if (!user || !verifyPassword(password, user)) {
      recordLoginFailure(key);
      sendJson(res, 401, { ok: false, error: "Username atau password salah." });
      return true;
    }

    clearLoginFailures(key);
    const sessionToken = createSession(user);
    const proto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
    const secure = proto === "https" || Boolean(req.socket.encrypted);
    res.setHeader("Set-Cookie", SESSION_COOKIE + "=" + sessionToken + "; HttpOnly; Path=/; SameSite=Lax; Max-Age=" +
      Math.floor(SESSION_TTL_MS / 1000) + (secure ? "; Secure" : ""));
    sendJson(res, 200, { ok: true, user: publicUser(user) });
    return true;
  }

  if (pathname === "/api/logout") {
    if (method !== "POST") {
      sendJson(res, 405, { ok: false, error: "Metode tidak diizinkan." });
      return true;
    }
    const sessionToken = parseCookies(req)[SESSION_COOKIE];
    if (sessionToken) sessions.delete(sessionToken);
    res.setHeader("Set-Cookie", SESSION_COOKIE + "=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0");
    sendJson(res, 200, { ok: true });
    return true;
  }

  if (pathname === "/api/me" && method === "GET") {
    const user = requireUser(req, res);
    if (!user) return true;
    sendJson(res, 200, { ok: true, user: publicUser(user) });
    return true;
  }

  if (pathname === "/api/client") {
    const actor = requireUser(req, res, "developer");
    if (!actor) return true;

    const store = getUsers();

    if (method === "GET") {
      const client = clientUser(store);
      sendJson(res, 200, { ok: true, client: client ? publicUser(client) : null });
      return true;
    }

    if (method === "POST") {
      if (clientUser(store)) {
        sendJson(res, 409, { ok: false, error: "Client sudah ada. Maksimal satu akun client." });
        return true;
      }
      const body = await readBody(req);
      const name = String(body.name || "").trim().slice(0, 80);
      const username = String(body.username || "").trim().toLowerCase();
      const password = String(body.password || "");
      if (name.length < 2) {
        sendJson(res, 400, { ok: false, error: "Nama client minimal 2 karakter." });
        return true;
      }
      if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
        sendJson(res, 400, { ok: false, error: "Username 3-32 karakter, hanya huruf, angka, titik, garis bawah, atau strip." });
        return true;
      }
      if (store.users.some(function (item) { return item.username === username; })) {
        sendJson(res, 409, { ok: false, error: "Username sudah digunakan." });
        return true;
      }
      if (password.length < 6) {
        sendJson(res, 400, { ok: false, error: "Password client minimal 6 karakter." });
        return true;
      }
      const client = Object.assign({
        id: uid(),
        username: username,
        name: name,
        role: "client",
        createdAt: new Date().toISOString()
      }, hashPassword(password));
      store.users.push(client);
      writeUsers(store);
      sendJson(res, 201, { ok: true, client: publicUser(client) });
      return true;
    }

    if (method === "PUT") {
      const client = clientUser(store);
      if (!client) {
        sendJson(res, 404, { ok: false, error: "Belum ada client yang dapat diperbarui." });
        return true;
      }
      const body = await readBody(req);
      const name = body.name !== undefined ? String(body.name).trim().slice(0, 80) : client.name;
      const username = body.username !== undefined ? String(body.username).trim().toLowerCase() : client.username;
      const password = body.password !== undefined ? String(body.password) : "";

      if (name.length < 2) {
        sendJson(res, 400, { ok: false, error: "Nama client minimal 2 karakter." });
        return true;
      }
      if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
        sendJson(res, 400, { ok: false, error: "Username 3-32 karakter, hanya huruf, angka, titik, garis bawah, atau strip." });
        return true;
      }
      if (store.users.some(function (item) { return item.username === username && item.id !== client.id; })) {
        sendJson(res, 409, { ok: false, error: "Username sudah digunakan." });
        return true;
      }
      if (password && password.length < 6) {
        sendJson(res, 400, { ok: false, error: "Password client minimal 6 karakter." });
        return true;
      }

      client.name = name;
      client.username = username;
      if (password) {
        Object.assign(client, hashPassword(password));
        sessions.forEach(function (session, sessionToken) {
          if (session.userId === client.id) sessions.delete(sessionToken);
        });
      }
      writeUsers(store);
      sendJson(res, 200, { ok: true, client: publicUser(client) });
      return true;
    }

    if (method === "DELETE") {
      const client = clientUser(store);
      if (!client) {
        sendJson(res, 404, { ok: false, error: "Belum ada client." });
        return true;
      }
      store.users = store.users.filter(function (item) { return item.id !== client.id; });
      writeUsers(store);
      sessions.forEach(function (session, sessionToken) {
        if (session.userId === client.id) sessions.delete(sessionToken);
      });
      sendJson(res, 200, { ok: true });
      return true;
    }

    sendJson(res, 405, { ok: false, error: "Metode tidak diizinkan." });
    return true;
  }

  if (pathname === "/api/config") {
    const actor = requireUser(req, res, "developer");
    if (!actor) return true;
    if (method === "GET") {
      sendJson(res, 200, { ok: true, config: getEffectiveConfig() });
      return true;
    }
    if (method === "PUT" || method === "POST") {
      const body = await readBody(req);
      const config = body && body.config ? body.config : body;
      if (!isPlainObject(config)) {
        sendJson(res, 400, { ok: false, error: "Data konfigurasi tidak valid." });
        return true;
      }
      writeJson(FILES.wedding, config);
      sendJson(res, 200, { ok: true, config: getEffectiveConfig() });
      return true;
    }
    sendJson(res, 405, { ok: false, error: "Metode tidak diizinkan." });
    return true;
  }

  if (pathname === "/api/rsvp") {
    if (method !== "POST") {
      sendJson(res, 405, { ok: false, error: "Metode tidak diizinkan." });
      return true;
    }
    const body = await readBody(req);
    const name = String(body.name || "").trim();
    if (name.length < 2) {
      sendJson(res, 400, { ok: false, error: "Nama wajib diisi." });
      return true;
    }
    const record = {
      id: uid(),
      name: name.slice(0, 120),
      attendance: body.attendance === "declined" ? "declined" : "accepted",
      guests: Number(body.guests) || 0,
      message: String(body.message || "").slice(0, 1000),
      submittedAt: new Date().toISOString()
    };
    const list = readJson(FILES.rsvps, []);
    list.push(record);
    writeJson(FILES.rsvps, list);
    sendJson(res, 201, { ok: true, rsvp: record });
    return true;
  }

  if (pathname === "/api/rsvps" && method === "GET") {
    const list = readJson(FILES.rsvps, []);
    sendJson(res, 200, list);
    return true;
  }

  const rsvpMatch = /^\/api\/rsvps\/([^/]+)$/.exec(pathname);
  if (rsvpMatch) {
    const actor = requireUser(req, res, "developer");
    if (!actor) return true;
    const id = decodeURIComponent(rsvpMatch[1]);
    const list = readJson(FILES.rsvps, []);
    const index = list.findIndex(function (item) { return item.id === id; });

    if (index === -1) {
      sendJson(res, 404, { ok: false, error: "RSVP tidak ditemukan." });
      return true;
    }

    if (method === "DELETE") {
      list.splice(index, 1);
      writeJson(FILES.rsvps, list);
      sendJson(res, 200, { ok: true });
      return true;
    }

    if (method === "PUT") {
      const body = await readBody(req);
      const current = list[index];
      list[index] = {
        id: current.id,
        name: body.name !== undefined ? String(body.name).slice(0, 120) : current.name,
        attendance: body.attendance === "declined" ? "declined" : (body.attendance === "accepted" ? "accepted" : current.attendance),
        guests: body.guests !== undefined ? Number(body.guests) || 0 : current.guests,
        message: body.message !== undefined ? String(body.message).slice(0, 1000) : current.message,
        submittedAt: body.submittedAt || current.submittedAt
      };
      writeJson(FILES.rsvps, list);
      sendJson(res, 200, { ok: true, rsvp: list[index] });
      return true;
    }

    sendJson(res, 405, { ok: false, error: "Metode tidak diizinkan." });
    return true;
  }

  if (pathname === "/api/guests") {
    const actor = requireUser(req, res);
    if (!actor) return true;
    if (method === "GET") {
      const list = readJson(FILES.guests, []);
      sendJson(res, 200, list.map(function (guest) { return guestWithLink(req, guest); }));
      return true;
    }
    if (method === "POST") {
      const body = await readBody(req);
      const name = String(body.name || "").trim();
      if (name.length < 2) {
        sendJson(res, 400, { ok: false, error: "Nama tamu wajib diisi." });
        return true;
      }
      const guest = {
        id: uid(),
        token: token(),
        name: name.slice(0, 120),
        address: String(body.address || "").slice(0, 200),
        createdAt: new Date().toISOString()
      };
      const list = readJson(FILES.guests, []);
      list.push(guest);
      writeJson(FILES.guests, list);
      sendJson(res, 201, { ok: true, guest: guestWithLink(req, guest) });
      return true;
    }
    sendJson(res, 405, { ok: false, error: "Metode tidak diizinkan." });
    return true;
  }

  const guestMatch = /^\/api\/guests\/([^/]+)$/.exec(pathname);
  if (guestMatch) {
    const actor = requireUser(req, res);
    if (!actor) return true;
    const id = decodeURIComponent(guestMatch[1]);
    const list = readJson(FILES.guests, []);
    const index = list.findIndex(function (item) { return item.id === id; });

    if (index === -1) {
      sendJson(res, 404, { ok: false, error: "Tamu tidak ditemukan." });
      return true;
    }

    if (method === "DELETE") {
      list.splice(index, 1);
      writeJson(FILES.guests, list);
      sendJson(res, 200, { ok: true });
      return true;
    }

    if (method === "PUT") {
      const body = await readBody(req);
      list[index] = Object.assign({}, list[index], {
        name: body.name !== undefined ? String(body.name).slice(0, 120) : list[index].name,
        address: body.address !== undefined ? String(body.address).slice(0, 200) : list[index].address
      });
      writeJson(FILES.guests, list);
      sendJson(res, 200, { ok: true, guest: guestWithLink(req, list[index]) });
      return true;
    }

    sendJson(res, 405, { ok: false, error: "Metode tidak diizinkan." });
    return true;
  }

  if (pathname === "/api/upload" && method === "POST") {
    const actor = requireUser(req, res, "developer");
    if (!actor) return true;
    await handleUpload(req, res);
    return true;
  }

  return false;
}

function isBlocked(pathname) {
  if (pathname === "/server.js" ||
      pathname === "/package.json" ||
      pathname === "/package-lock.json" ||
      pathname.startsWith("/.git") ||
      pathname.startsWith("/data")) {
    return true;
  }
  if (pathname === DASH_BASE + "/data" || pathname.startsWith(DASH_BASE + "/data/")) {
    return true;
  }
  if (pathname.startsWith("/HDBacnnjDUWU348y343") &&
      pathname !== DASH_BASE &&
      !pathname.startsWith(DASH_BASE + "/")) {
    return true;
  }
  return false;
}

const server = http.createServer(function (req, res) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, baseUrl(req)).pathname);
  } catch (error) {
    send(res, 400, "Permintaan tidak valid", { "Content-Type": MIME[".txt"] });
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD" && !pathname.startsWith("/api/")) {
    send(res, 405, "Metode tidak diizinkan", { "Content-Type": MIME[".txt"] });
    return;
  }

  if (pathname.startsWith("/api/")) {
    handleApi(req, res, pathname).then(function (handled) {
      if (!handled) sendJson(res, 404, { ok: false, error: "Endpoint tidak ditemukan." });
    }).catch(function (error) {
      sendJson(res, 500, { ok: false, error: error.message || "Terjadi kesalahan server." });
    });
    return;
  }

  if (isBlocked(pathname)) {
    send(res, 403, "Akses ditolak", { "Content-Type": MIME[".txt"] });
    return;
  }

  if (pathname === "/assets/js/config.js") {
    send(res, 200, "window.WEDDING_CONFIG = " + JSON.stringify(getPublicConfig(), null, 2) + ";\n", {
      "Content-Type": MIME[".js"]
    });
    return;
  }

  if (pathname.startsWith("/uploads/")) {
    const filePath = safeJoin(UPLOAD_DIR, pathname.slice("/uploads/".length));
    if (!filePath) {
      send(res, 403, "Akses ditolak", { "Content-Type": MIME[".txt"] });
      return;
    }
    serveFile(res, filePath);
    return;
  }

  if (pathname === DASH_BASE || pathname === DASH_BASE + "/") {
    serveFile(res, path.join(ADMIN_DIR, "index.html"));
    return;
  }

  if (pathname.startsWith(DASH_BASE + "/")) {
    const filePath = safeJoin(ADMIN_DIR, pathname.slice(DASH_BASE.length + 1));
    if (!filePath) {
      send(res, 403, "Akses ditolak", { "Content-Type": MIME[".txt"] });
      return;
    }
    serveFile(res, filePath);
    return;
  }

  if (pathname === "/" || pathname === "/index.html") {
    serveFile(res, path.join(ROOT, "index.html"));
    return;
  }

  const filePath = safeJoin(ROOT, pathname.replace(/^\/+/, ""));
  if (!filePath) {
    send(res, 403, "Akses ditolak", { "Content-Type": MIME[".txt"] });
    return;
  }
  serveFile(res, filePath);
});

ensureStore();
ensureDeveloper();

server.listen(PORT, function () {
  console.log("Undangan : http://localhost:" + PORT + "/");
  console.log("Dashboard: http://localhost:" + PORT + DASH_BASE + "/");
  console.log("Login dashboard memakai username dan password akun Developer/Client.");
});
