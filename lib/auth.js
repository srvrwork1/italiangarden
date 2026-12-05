"use strict";

const crypto = require("crypto");
const store = require("./blob-store");

const COOKIE = "wedding_session";
const TTL_MS = 24 * 60 * 60 * 1000;

function secret() {
  return (
    process.env.SESSION_SECRET ||
    process.env.BLOB_READ_WRITE_TOKEN ||
    "italiangarden-dev-secret-change-me"
  );
}

function base64url(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64url(input) {
  return Buffer.from(String(input).replace(/-/g, "+").replace(/_/g, "/"), "base64");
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

function publicUser(user) {
  return { id: user.id, name: user.name, username: user.username, role: user.role };
}

function envMarker(password) {
  return crypto.createHash("sha256").update(String(password)).digest("hex");
}

async function syncDeveloperFromEnv(data) {
  if (!process.env.DEV_PASSWORD) return;
  const developer = (data.users || []).find(function (item) {
    return item.role === "developer";
  });
  if (!developer) return;
  const marker = envMarker(process.env.DEV_PASSWORD);
  if (developer.envSync === marker) return;

  Object.assign(developer, hashPassword(process.env.DEV_PASSWORD));
  if (process.env.DEV_USERNAME) developer.username = String(process.env.DEV_USERNAME).trim().toLowerCase();
  if (process.env.DEV_NAME) developer.name = String(process.env.DEV_NAME).trim() || "Developer";
  developer.envSync = marker;
  try {
    await store.writeJson("users.json", data);
  } catch (error) {
    /* ignore if store not configured */
  }
}

async function ensureUsers() {
  const data = await store.readJson("users.json", null);
  if (data && Array.isArray(data.users) && data.users.length) {
    await syncDeveloperFromEnv(data);
    return data;
  }

  const users = [];
  const devUsername = String(process.env.DEV_USERNAME || "developer").trim().toLowerCase();
  const devPassword = String(process.env.DEV_PASSWORD || "developer123");
  users.push(
    Object.assign(
      {
        id: crypto.randomUUID(),
        username: devUsername,
        name: String(process.env.DEV_NAME || "Developer").trim() || "Developer",
        role: "developer",
        createdAt: new Date().toISOString(),
        envSync: process.env.DEV_PASSWORD ? envMarker(devPassword) : undefined
      },
      hashPassword(devPassword)
    )
  );

  const clientUsername = String(process.env.CLIENT_USERNAME || "").trim().toLowerCase();
  const clientPassword = String(process.env.CLIENT_PASSWORD || "");
  if (clientUsername && clientPassword) {
    users.push(
      Object.assign(
        {
          id: crypto.randomUUID(),
          username: clientUsername,
          name: String(process.env.CLIENT_NAME || clientUsername).trim() || clientUsername,
          role: "client",
          createdAt: new Date().toISOString()
        },
        hashPassword(clientPassword)
      )
    );
  }

  const output = { users: users };
  try {
    await store.writeJson("users.json", output);
  } catch (error) {
    /* store may not be configured yet; keep seed in memory */
  }
  return output;
}

async function getUsers() {
  return ensureUsers();
}

async function saveUsers(data) {
  await store.writeJson("users.json", data);
}

function parseCookies(req) {
  const raw = (req && req.headers && req.headers.cookie) || "";
  const out = {};
  raw.split(";").forEach(function (part) {
    const index = part.indexOf("=");
    if (index === -1) return;
    const key = part.slice(0, index).trim();
    let value = part.slice(index + 1).trim();
    try {
      value = decodeURIComponent(value);
    } catch (error) {
      /* keep raw */
    }
    if (key) out[key] = value;
  });
  return out;
}

function sign(payload) {
  const body = base64url(JSON.stringify(payload));
  const signature = base64url(crypto.createHmac("sha256", secret()).update(body).digest());
  return body + "." + signature;
}

function verifyToken(token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 2) return null;
  const body = parts[0];
  const signature = parts[1];
  const expected = base64url(crypto.createHmac("sha256", secret()).update(body).digest());
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(fromBase64url(body).toString("utf8"));
    if (!payload || !payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch (error) {
    return null;
  }
}

function isSecure(req) {
  const proto = String((req && req.headers && req.headers["x-forwarded-proto"]) || "")
    .split(",")[0]
    .trim();
  return proto === "https";
}

function setSessionCookie(req, res, user) {
  const payload = {
    u: user.username,
    r: user.role,
    n: user.name || user.username,
    exp: Date.now() + TTL_MS
  };
  const token = sign(payload);
  const cookie =
    COOKIE + "=" + token + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + Math.floor(TTL_MS / 1000);
  res.setHeader("Set-Cookie", isSecure(req) ? cookie + "; Secure" : cookie);
}

function clearSessionCookie(res) {
  res.setHeader("Set-Cookie", COOKIE + "=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0");
}

function getSession(req) {
  return verifyToken(parseCookies(req)[COOKIE]);
}

async function getSessionUser(req) {
  const session = getSession(req);
  if (!session) return null;
  const data = await getUsers();
  const user = (data.users || []).find(function (item) {
    return item.username === session.u;
  });
  if (user) return user;
  return { username: session.u, name: session.n || session.u, role: session.r };
}

async function requireUser(req, res, role) {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ ok: false, error: "Silakan masuk terlebih dahulu." });
    return null;
  }
  if (role && user.role !== role) {
    res.status(403).json({ ok: false, error: "Anda tidak memiliki akses ke fitur ini." });
    return null;
  }
  return user;
}

module.exports = {
  hashPassword,
  verifyPassword,
  publicUser,
  ensureUsers,
  getUsers,
  saveUsers,
  setSessionCookie,
  clearSessionCookie,
  getSessionUser,
  requireUser,
  parseCookies
};
