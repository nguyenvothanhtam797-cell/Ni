const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const crypto = require("crypto");
const path = require("path");
const { XMLParser, XMLBuilder, XMLValidator } = require("fast-xml-parser");
const terser = require("terser");
const { v1: uuidv1, v4: uuidv4 } = require("uuid");

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET = process.env.JWT_SECRET;
if (!SECRET && process.env.NODE_ENV === "production") {
  throw new Error("JWT_SECRET is required in production");
}
const JWT_SECRET = SECRET || "development-only-change-me";
const DATA_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify({ users: [], events: [], settings: { siteName: "DEV TOOLS 38" } }, null, 2));

function readDB() { return JSON.parse(fs.readFileSync(DB_FILE, "utf8")); }
function writeDB(db) { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); }
function record(type, userId = null, detail = "") {
  const db = readDB();
  db.events.push({ type, userId, detail: String(detail).slice(0, 180), at: new Date().toISOString() });
  if (db.events.length > 5000) db.events = db.events.slice(-5000);
  writeDB(db);
}
function sign(user) {
  return jwt.sign({ sub: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: "12h" });
}
function auth(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  try {
    if (!token) throw new Error("missing");
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch { res.status(401).json({ error: "Vui lòng đăng nhập lại." }); }
}
function admin(req, res, next) {
  if (req.user?.role !== "admin") return res.status(403).json({ error: "Bạn không có quyền quản trị." });
  next();
}
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.APP_ORIGIN ? process.env.APP_ORIGIN.split(",") : true }));
app.use(express.json({ limit: "1mb" }));
app.use("/api/", rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: true, legacyHeaders: false }));
app.use(express.static(path.join(__dirname, "public")));

async function ensureAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;
  const db = readDB();
  if (db.users.some(u => u.role === "admin")) return;
  db.users.push({ id: "admin-" + Date.now(), email: email.toLowerCase(), name: "Administrator", password: await bcrypt.hash(password, 12), role: "admin", createdAt: new Date().toISOString() });
  writeDB(db);
}
app.get("/api/health", (req, res) => res.json({ ok: true, name: "DEV TOOLS 38", time: new Date().toISOString() }));

app.post("/api/auth/register", async (req, res) => {
  const { email, password, name } = req.body || {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || "") || typeof password !== "string" || password.length < 10) {
    return res.status(400).json({ error: "Email không hợp lệ hoặc mật khẩu dưới 10 ký tự." });
  }
  const db = readDB();
  if (db.users.some(u => u.email === email.toLowerCase())) return res.status(409).json({ error: "Email đã tồn tại." });
  const user = { id: "u-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8), email: email.toLowerCase(), name: String(name || "Thành viên").slice(0, 60), password: await bcrypt.hash(password, 12), role: "user", createdAt: new Date().toISOString() };
  db.users.push(user); writeDB(db);
  record("register", user.id);
  res.status(201).json({ token: sign(user), user: { id: user.id, email: user.email, name: user.name, role: user.role } });
});
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  const db = readDB();
  const user = db.users.find(u => u.email === String(email || "").toLowerCase());
  if (!user || !(await bcrypt.compare(password || "", user.password))) return res.status(401).json({ error: "Email hoặc mật khẩu không đúng." });
  record("login", user.id);
  res.json({ token: sign(user), user: { id: user.id, email: user.email, name: user.name, role: user.role } });
});
app.get("/api/me", auth, (req, res) => {
  const u = readDB().users.find(x => x.id === req.user.sub);
  if (!u) return res.status(404).json({ error: "Không tìm thấy tài khoản." });
  res.json({ id: u.id, email: u.email, name: u.name, role: u.role });
});
app.post("/api/events", auth, (req, res) => {
  record("tool", req.user.sub, req.body?.tool || "unknown");
  res.json({ ok: true });
});
app.get("/api/admin/overview", auth, admin, (req, res) => {
  const db = readDB();
  const today = new Date().toISOString().slice(0, 10);
  res.json({
    users: db.users.length,
    admins: db.users.filter(u => u.role === "admin").length,
    toolsToday: db.events.filter(e => e.type === "tool" && e.at.startsWith(today)).length,
    events: db.events.slice(-100).reverse(),
    popular: Object.entries(db.events.filter(e => e.type === "tool").reduce((a, e) => (a[e.detail] = (a[e.detail] || 0) + 1, a), {})).sort((a,b) => b[1]-a[1]).slice(0, 10)
  });
});
app.get("/api/admin/users", auth, admin, (req, res) => {
  res.json(readDB().users.map(({ password, ...u }) => u));
});
app.patch("/api/admin/users/:id/role", auth, admin, (req, res) => {
  const db = readDB(); const u = db.users.find(x => x.id === req.params.id);
  if (!u) return res.status(404).json({ error: "Không tìm thấy thành viên." });
  if (!["user", "admin"].includes(req.body.role)) return res.status(400).json({ error: "Vai trò không hợp lệ." });
  if (u.id === req.user.sub && req.body.role !== "admin") return res.status(400).json({ error: "Không thể tự hạ quyền Admin." });
  u.role = req.body.role; writeDB(db); res.json({ ok: true });
});
app.patch("/api/admin/settings", auth, admin, (req, res) => {
  const db = readDB(); db.settings.siteName = String(req.body.siteName || "DEV TOOLS 38").slice(0, 60); writeDB(db); res.json(db.settings);
});
app.post("/api/convert/json-xml", (req, res) => {
  try {
    const { value, direction } = req.body;
    if (direction === "json-xml") {
      const builder = new XMLBuilder({ format: true, ignoreAttributes: false });
      return res.json({ result: builder.build({ root: JSON.parse(value) }) });
    }
    const parsed = new XMLParser({ ignoreAttributes: false }).parse(value);
    res.json({ result: JSON.stringify(parsed.root ?? parsed, null, 2) });
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.post("/api/convert/md5", (req, res) => {
  const value = String(req.body.value || "");
  res.json({ result: crypto.createHash("md5").update(value, "utf8").digest("hex") });
});
app.post("/api/uuid", (req, res) => {
  const count = Math.max(1, Math.min(100, Number(req.body.count) || 1));
  const version = req.body.version === "v1" ? "v1" : "v4";
  const make = version === "v1" ? uuidv1 : uuidv4;
  res.json({ result: Array.from({ length: count }, () => make()).join("\\n") });
});
app.post("/api/convert/js-minify", async (req, res) => {
  try {
    const result = await terser.minify(String(req.body.code || ""));
    res.json({ result: result.code || "" });
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.get("/api/dns", async (req, res) => {
  const domain = String(req.query.domain || "").trim();
  if (!/^(?=.{1,253}$)([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/.test(domain)) return res.status(400).json({ error: "Tên miền không hợp lệ." });
  try {
    const { Resolver } = require("dns").promises;
    const dns = require("dns").promises;
    const types = ["A", "AAAA", "MX", "TXT", "NS", "CNAME"];
    const out = {};
    await Promise.all(types.map(async type => {
      try { out[type] = await dns["resolve" + type](domain); } catch { out[type] = []; }
    }));
    res.json({ domain, records: out });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
ensureAdmin().then(() => app.listen(PORT, () => console.log(`DEV TOOLS 38 listening on ${PORT}`)));
