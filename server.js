const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "CHANGE-THIS-PASSWORD";
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "submissions.json");
const sessions = new Set();

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, "[]", "utf8");

app.use(express.urlencoded({ extended: false, limit: "40kb" }));
app.use(express.json({ limit: "40kb" }));
app.use(express.static(path.join(__dirname, "public")));

function readSubmissions() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); }
  catch { return []; }
}
function saveSubmissions(items) {
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(items, null, 2), "utf8");
  fs.renameSync(tmp, DATA_FILE);
}
function clean(value, max = 500) {
  return String(value ?? "").trim().slice(0, max);
}
function requireAdmin(req, res, next) {
  const token = req.headers.cookie?.split(";").map(x => x.trim()).find(x => x.startsWith("crown_admin="))?.split("=")[1];
  if (!token || !sessions.has(token)) return res.status(401).json({ error: "غير مصرح" });
  next();
}

app.get("/api/health", (req, res) => res.json({ ok: true, app: "Crown RP Forms" }));

app.post("/api/submit", (req, res) => {
  const type = clean(req.body.type, 20);
  if (!["partner", "promotion"].includes(type)) return res.status(400).json({ error: "نوع الطلب غير صحيح" });
  const fields = req.body.fields && typeof req.body.fields === "object" ? req.body.fields : {};
  const normalized = {};
  for (const [key, value] of Object.entries(fields)) {
    normalized[clean(key, 60)] = clean(value, 1000);
  }
  const required = type === "partner"
    ? ["name", "discord", "platform", "profile", "followers", "reason"]
    : ["name", "discord", "offerType", "description", "contact"];
  if (required.some(k => !normalized[k])) return res.status(400).json({ error: "يرجى إكمال الحقول المطلوبة" });

  const items = readSubmissions();
  const item = {
    id: crypto.randomBytes(5).toString("hex").toUpperCase(),
    type,
    status: "جديد",
    createdAt: new Date().toISOString(),
    fields: normalized
  };
  items.unshift(item);
  saveSubmissions(items);
  res.json({ ok: true, id: item.id });
});

app.post("/api/admin/login", (req, res) => {
  const password = clean(req.body.password, 200);
  const a = Buffer.from(password);
  const b = Buffer.from(ADMIN_PASSWORD);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: "كلمة المرور غير صحيحة" });
  }
  const token = crypto.randomBytes(32).toString("hex");
  sessions.add(token);
  res.setHeader("Set-Cookie", `crown_admin=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`);
  res.json({ ok: true });
});

app.get("/api/admin/submissions", requireAdmin, (req, res) => {
  res.json(readSubmissions());
});

app.patch("/api/admin/submissions/:id", requireAdmin, (req, res) => {
  const allowed = ["جديد", "قيد المراجعة", "مقبول", "مرفوض"];
  const status = clean(req.body.status, 30);
  if (!allowed.includes(status)) return res.status(400).json({ error: "حالة غير صحيحة" });
  const items = readSubmissions();
  const item = items.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: "الطلب غير موجود" });
  item.status = status;
  saveSubmissions(items);
  res.json({ ok: true });
});

app.post("/api/admin/logout", requireAdmin, (req, res) => {
  const token = req.headers.cookie?.split(";").map(x => x.trim()).find(x => x.startsWith("crown_admin="))?.split("=")[1];
  sessions.delete(token);
  res.setHeader("Set-Cookie", "crown_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0");
  res.json({ ok: true });
});

app.get("/admin", (req, res) => res.sendFile(path.join(__dirname, "public", "admin.html")));
app.get("/partners", (req, res) => res.sendFile(path.join(__dirname, "public", "form.html")));
app.get("/promotions", (req, res) => res.sendFile(path.join(__dirname, "public", "form.html")));

app.listen(PORT, () => console.log(`Crown RP Forms running on port ${PORT}`));
