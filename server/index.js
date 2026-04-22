const path = require("path");
const express = require("express");
const cors = require("cors");
const compression = require("compression");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const dotenv = require("dotenv");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { Pool } = require("pg");

dotenv.config({ path: path.join(__dirname, "..", ".env") });

const PORT = Number(process.env.PORT || 3000);
const NODE_ENV = process.env.NODE_ENV || "development";
const IS_PROD = NODE_ENV === "production";

const JWT_SECRET = process.env.JWT_SECRET || "prmak-dev-secret-o'zgartiring";
const DATABASE_URL =
  process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/prmaktest";

const PG_POOL_MAX = Math.max(2, Math.min(100, Number(process.env.PG_POOL_MAX || 20)));
const BCRYPT_ROUNDS = Math.max(8, Math.min(14, Number(process.env.BCRYPT_ROUNDS || 10)));

if (IS_PROD && (!process.env.JWT_SECRET || JWT_SECRET.length < 32)) {
  console.error("XATO: production uchun .env da JWT_SECRET kamida 32 belgi bo'lishi kerak.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  max: PG_POOL_MAX,
  idleTimeoutMillis: Number(process.env.PG_IDLE_MS || 30_000),
  connectionTimeoutMillis: Number(process.env.PG_CONNECT_TIMEOUT_MS || 10_000),
  allowExitOnIdle: false
});

pool.on("error", (err) => {
  console.error("PostgreSQL pool xatosi:", err.message);
});

const app = express();

if (process.env.TRUST_PROXY === "1") {
  app.set("trust proxy", 1);
}

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
  })
);
app.use(compression());
app.use(express.json({ limit: "256kb" }));

const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  : null;

app.use(
  cors({
    origin: corsOrigins && corsOrigins.length ? corsOrigins : true,
    credentials: true,
    maxAge: 86400
  })
);

const WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000);
const API_MAX = Number(process.env.RATE_LIMIT_MAX || 400);
const AUTH_MAX = Number(process.env.AUTH_RATE_LIMIT_MAX || 40);

const healthLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: Number(process.env.HEALTH_RATE_LIMIT_MAX || 120),
  standardHeaders: true,
  legacyHeaders: false
});

const apiLimiter = rateLimit({
  windowMs: WINDOW_MS,
  max: API_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "So'rovlar juda ko'p. Bir ozdan keyin qayta urinib ko'ring." }
});

const authLimiter = rateLimit({
  windowMs: WINDOW_MS,
  max: AUTH_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Kirish urinishlari juda ko'p. 15 daqiqadan keyin qayta urinib ko'ring." }
});

app.get("/api/health", healthLimiter, async (req, res) => {
  try {
    await pool.query("SELECT 1 AS ok");
    res.json({
      ok: true,
      db: true,
      t: Date.now(),
      pool: { max: PG_POOL_MAX }
    });
  } catch (e) {
    console.error("Health DB:", e.message);
    res.status(503).json({ ok: false, db: false, message: "Ma'lumotlar bazasi mavjud emas" });
  }
});

app.use("/api/", apiLimiter);

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      phone VARCHAR(16) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      first_name VARCHAR(100) NOT NULL,
      last_name VARCHAR(100) NOT NULL,
      region VARCHAR(120) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'student';
  `);
  await pool.query(`
    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'users_role_check'
      ) THEN
        ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('student', 'admin'));
      END IF;
    END $$;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS tests (
      id SERIAL PRIMARY KEY,
      title VARCHAR(200) NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      is_published BOOLEAN NOT NULL DEFAULT false,
      created_by INT REFERENCES users (id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS questions (
      id SERIAL PRIMARY KEY,
      test_id INT NOT NULL REFERENCES tests (id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      options JSONB NOT NULL,
      correct_index SMALLINT NOT NULL,
      sort_order INT NOT NULL DEFAULT 0
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS attempts (
      id SERIAL PRIMARY KEY,
      user_id INT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      test_id INT NOT NULL REFERENCES tests (id) ON DELETE CASCADE,
      score INT NOT NULL,
      total INT NOT NULL,
      answers JSONB NOT NULL DEFAULT '[]',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`CREATE INDEX IF NOT EXISTS idx_users_region ON users (region);`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_users_created_at ON users (created_at DESC);`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_tests_published ON tests (is_published);`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_questions_test ON questions (test_id);`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_attempts_user ON attempts (user_id);`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_attempts_test ON attempts (test_id);`);
  await pool.query(`
    ALTER TABLE questions ADD COLUMN IF NOT EXISTS explanation TEXT NOT NULL DEFAULT '';
  `);
}

async function ensureInitialAdmin() {
  const phone = normalizePhone(process.env.INITIAL_ADMIN_PHONE);
  const pass = process.env.INITIAL_ADMIN_PASSWORD;
  if (!phone || !pass || pass.length < 6) return;

  const passwordHash = await bcrypt.hash(pass, BCRYPT_ROUNDS);
  await pool.query(
    `INSERT INTO users (phone, password_hash, first_name, last_name, region, role)
     VALUES ($1, $2, 'Admin', 'Tizim', 'Toshkent shahri', 'admin')
     ON CONFLICT (phone) DO UPDATE SET
       password_hash = EXCLUDED.password_hash,
       role = 'admin',
       first_name = 'Admin',
       last_name = 'Tizim'`,
    [phone, passwordHash]
  );
  console.log("Bosh admin tayyor:", phone);
}

function normalizePhone(input) {
  const d = String(input || "").replace(/\D/g, "");
  let n = d;
  if (n.startsWith("998")) n = n.slice(3);
  if (n.length !== 9 || !n.startsWith("9")) return null;
  return `+998${n}`;
}

function clipStr(s, max) {
  const t = String(s || "").trim();
  return t.length > max ? t.slice(0, max) : t;
}

function signToken(userRow) {
  const role = userRow.role || "student";
  return jwt.sign({ sub: userRow.id, phone: userRow.phone, role }, JWT_SECRET, { expiresIn: "30d" });
}

function authMiddleware(req, res, next) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Unauthorized" });
  try {
    req.auth = jwt.verify(token, JWT_SECRET);
    if (!req.auth.role) req.auth.role = "student";
    return next();
  } catch {
    return res.status(401).json({ error: "Unauthorized" });
  }
}

function adminMiddleware(req, res, next) {
  if (req.auth?.role !== "admin") {
    return res.status(403).json({ message: "Admin huquqi talab qilinadi" });
  }
  return next();
}

function publicUser(row) {
  return {
    id: row.id,
    phone: row.phone,
    firstName: row.first_name,
    lastName: row.last_name,
    region: row.region,
    role: row.role || "student"
  };
}

function mapQuestionPublic(q) {
  let options = q.options;
  if (typeof options === "string") {
    try {
      options = JSON.parse(options);
    } catch {
      options = [];
    }
  }
  return {
    id: q.id,
    body: q.body,
    options: Array.isArray(options) ? options : [],
    sortOrder: q.sort_order
  };
}

function mapQuestionAdmin(q) {
  const base = mapQuestionPublic(q);
  return { ...base, correctIndex: q.correct_index, explanation: String(q.explanation || "").trim() };
}

function parseOptionsJson(raw) {
  let options = raw;
  if (typeof options === "string") {
    try {
      options = JSON.parse(options);
    } catch {
      options = [];
    }
  }
  return Array.isArray(options) ? options : [];
}

/** PG / JSON ba'zan correct_index ni string qaytaradi — solishtirish uchun. */
function intCorrectIndex(v) {
  const n = Number(v);
  return Number.isInteger(n) ? n : 0;
}

function optionsFromDbRow(raw) {
  if (raw == null) return [];
  if (typeof raw === "string") {
    try {
      const o = JSON.parse(raw);
      return Array.isArray(o) ? o : [];
    } catch {
      return [];
    }
  }
  return Array.isArray(raw) ? raw : [];
}

function validateOptions(options, correctIndex) {
  if (!Array.isArray(options) || options.length < 2 || options.length > 8) {
    return "Variantlar soni 2–8 orasida bo'lishi kerak";
  }
  for (const o of options) {
    if (typeof o !== "string" || !String(o).trim()) return "Har bir variant matni bo'sh bo'lmasin";
  }
  const ci = Number(correctIndex);
  if (!Number.isInteger(ci) || ci < 0 || ci >= options.length) return "To'g'ri javob indeksi noto'g'ri";
  return null;
}

app.post("/api/auth/register", authLimiter, async (req, res) => {
  try {
    const phone = normalizePhone(req.body?.phone);
    const password = String(req.body?.password || "");
    const firstName = clipStr(req.body?.firstName, 100);
    const lastName = clipStr(req.body?.lastName, 100);
    const region = clipStr(req.body?.region, 120);

    if (!phone) return res.status(400).json({ message: "Telefon raqami noto'g'ri (+998)" });
    if (password.length < 6) return res.status(400).json({ message: "Parol kamida 6 belgi bo'lsin" });
    if (password.length > 128) return res.status(400).json({ message: "Parol juda uzun" });
    if (!firstName || !lastName) return res.status(400).json({ message: "Ism va familiya majburiy" });
    if (!region) return res.status(400).json({ message: "Viloyat tanlang" });

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const insert = await pool.query(
      `INSERT INTO users (phone, password_hash, first_name, last_name, region, role)
       VALUES ($1, $2, $3, $4, $5, 'student')
       RETURNING id, phone, first_name, last_name, region, role`,
      [phone, passwordHash, firstName, lastName, region]
    );

    const user = insert.rows[0];
    const token = signToken(user);
    return res.json({ token, user: publicUser(user) });
  } catch (e) {
    if (e.code === "23505") {
      return res.status(409).json({ message: "Bu telefon raqam bilan allaqachon ro'yxatdan o'tilgan" });
    }
    console.error(e);
    return res.status(500).json({ message: "Server xatosi" });
  }
});

app.post("/api/auth/login", authLimiter, async (req, res) => {
  try {
    const phone = normalizePhone(req.body?.phone);
    const password = String(req.body?.password || "");
    if (!phone) return res.status(400).json({ message: "Telefon raqami noto'g'ri (+998)" });
    if (!password) return res.status(400).json({ message: "Parolni kiriting" });
    if (password.length > 128) return res.status(400).json({ message: "Noto'g'ri so'rov" });

    const found = await pool.query(
      `SELECT id, phone, password_hash, first_name, last_name, region, role FROM users WHERE phone = $1`,
      [phone]
    );
    if (found.rowCount === 0) return res.status(401).json({ message: "Telefon yoki parol noto'g'ri" });

    const row = found.rows[0];
    const ok = await bcrypt.compare(password, row.password_hash);
    if (!ok) return res.status(401).json({ message: "Telefon yoki parol noto'g'ri" });

    const token = signToken(row);
    return res.json({ token, user: publicUser(row) });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "Server xatosi" });
  }
});

app.get("/api/auth/me", authMiddleware, async (req, res) => {
  try {
    const id = Number(req.auth.sub);
    if (!Number.isFinite(id)) return res.status(401).json({ error: "Unauthorized" });

    const found = await pool.query(
      `SELECT id, phone, first_name, last_name, region, role FROM users WHERE id = $1`,
      [id]
    );
    if (found.rowCount === 0) return res.status(401).json({ error: "Unauthorized" });
    const row = found.rows[0];
    return res.json({ user: publicUser(row) });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "Server xatosi" });
  }
});

/** Talaba: chop etilgan testlar */
app.get("/api/tests", async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT t.id, t.title, t.description, t.created_at,
        (SELECT COUNT(*)::int FROM questions q WHERE q.test_id = t.id) AS question_count
       FROM tests t
       WHERE t.is_published = true
       ORDER BY t.id DESC`
    );
    res.json({ tests: r.rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server xatosi" });
  }
});

/** Talaba: bitta test (to'g'ri javoblar yashirin) */
app.get("/api/tests/:id", async (req, res) => {
  try {
    const testId = Number(req.params.id);
    if (!Number.isFinite(testId)) return res.status(400).json({ message: "Noto'g'ri test" });

    const t = await pool.query(`SELECT id, title, description, created_at FROM tests WHERE id = $1 AND is_published = true`, [
      testId
    ]);
    if (t.rowCount === 0) return res.status(404).json({ message: "Test topilmadi" });

    const qs = await pool.query(
      `SELECT id, body, options, sort_order FROM questions WHERE test_id = $1 ORDER BY sort_order ASC, id ASC`,
      [testId]
    );

    res.json({
      test: t.rows[0],
      questions: qs.rows.map(mapQuestionPublic)
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server xatosi" });
  }
});

/** Talaba: javoblarni yuborish */
app.post("/api/tests/:id/submit", authMiddleware, async (req, res) => {
  try {
    const testId = Number(req.params.id);
    if (!Number.isFinite(testId)) return res.status(400).json({ message: "Noto'g'ri test" });

    const userId = Number(req.auth.sub);
    const answersIn = Array.isArray(req.body?.answers) ? req.body.answers : null;
    if (!answersIn) return res.status(400).json({ message: "answers massivi kerak" });

    const pub = await pool.query(`SELECT id FROM tests WHERE id = $1 AND is_published = true`, [testId]);
    if (pub.rowCount === 0) return res.status(404).json({ message: "Test topilmadi" });

    const qs = await pool.query(
      `SELECT id, body, options, correct_index, COALESCE(explanation, '') AS explanation
       FROM questions WHERE test_id = $1 ORDER BY sort_order ASC, id ASC`,
      [testId]
    );
    if (qs.rowCount === 0) return res.status(400).json({ message: "Testda savollar yo'q" });

    const byId = new Map(qs.rows.map((q) => [Number(q.id), intCorrectIndex(q.correct_index)]));
    let score = 0;
    const normalized = [];
    const selectedByQ = new Map();

    for (const a of answersIn) {
      const qid = Number(a?.questionId);
      const sel = Number(a?.selectedIndex);
      if (!Number.isFinite(qid) || !byId.has(qid) || !Number.isInteger(sel)) continue;
      const correct = byId.get(qid);
      if (sel === correct) score += 1;
      normalized.push({ questionId: qid, selectedIndex: sel });
      selectedByQ.set(qid, sel);
    }

    const total = qs.rowCount;
    const ins = await pool.query(
      `INSERT INTO attempts (user_id, test_id, score, total, answers)
       VALUES ($1, $2, $3, $4, $5::jsonb)
       RETURNING id, score, total, created_at`,
      [userId, testId, score, total, JSON.stringify(normalized)]
    );

    const review = qs.rows.map((row) => {
      const options = parseOptionsJson(row.options);
      const qid = Number(row.id);
      const sel = selectedByQ.has(qid) ? selectedByQ.get(qid) : null;
      const correctIdx = intCorrectIndex(row.correct_index);
      const isCorrect = Number.isInteger(sel) && sel === correctIdx;
      return {
        questionId: qid,
        body: row.body,
        options,
        selectedIndex: Number.isInteger(sel) ? sel : null,
        correctIndex: correctIdx,
        isCorrect,
        explanation: String(row.explanation || "").trim()
      };
    });

    res.json({
      attempt: ins.rows[0],
      score,
      total,
      percent: total ? Math.round((score / total) * 100) : 0,
      review
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server xatosi" });
  }
});

/** Admin: barcha testlar */
app.get("/api/admin/tests", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT t.*,
        (SELECT COUNT(*)::int FROM questions q WHERE q.test_id = t.id) AS question_count
       FROM tests t
       ORDER BY t.id DESC`
    );
    res.json({ tests: r.rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server xatosi" });
  }
});

app.post("/api/admin/tests", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const title = clipStr(req.body?.title, 200);
    const description = clipStr(req.body?.description, 8000);
    const isPublished = Boolean(req.body?.is_published);
    if (!title) return res.status(400).json({ message: "Sarlavha majburiy" });

    const adminId = Number(req.auth.sub);
    const ins = await pool.query(
      `INSERT INTO tests (title, description, is_published, created_by, updated_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING *`,
      [title, description, isPublished, Number.isFinite(adminId) ? adminId : null]
    );
    res.json({ test: ins.rows[0] });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server xatosi" });
  }
});

app.get("/api/admin/tests/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const testId = Number(req.params.id);
    if (!Number.isFinite(testId)) return res.status(400).json({ message: "Noto'g'ri test" });

    const t = await pool.query(`SELECT * FROM tests WHERE id = $1`, [testId]);
    if (t.rowCount === 0) return res.status(404).json({ message: "Topilmadi" });

    const qs = await pool.query(
      `SELECT * FROM questions WHERE test_id = $1 ORDER BY sort_order ASC, id ASC`,
      [testId]
    );
    res.json({ test: t.rows[0], questions: qs.rows.map(mapQuestionAdmin) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server xatosi" });
  }
});

app.put("/api/admin/tests/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const testId = Number(req.params.id);
    if (!Number.isFinite(testId)) return res.status(400).json({ message: "Noto'g'ri test" });

    let titleParam = null;
    if (req.body?.title !== undefined) {
      const t = clipStr(req.body.title, 200);
      if (!t) return res.status(400).json({ message: "Sarlavha bo'sh bo'lmasin" });
      titleParam = t;
    }

    let descParam = null;
    if (req.body?.description !== undefined) {
      descParam = clipStr(req.body.description, 8000);
    }

    const isPublished = typeof req.body?.is_published === "boolean" ? req.body.is_published : null;

    const cur = await pool.query(`SELECT id FROM tests WHERE id = $1`, [testId]);
    if (cur.rowCount === 0) return res.status(404).json({ message: "Topilmadi" });

    await pool.query(
      `UPDATE tests SET
        title = COALESCE($2, title),
        description = COALESCE($3, description),
        is_published = COALESCE($4, is_published),
        updated_at = NOW()
       WHERE id = $1`,
      [testId, titleParam, descParam, isPublished]
    );
    const t = await pool.query(`SELECT * FROM tests WHERE id = $1`, [testId]);
    res.json({ test: t.rows[0] });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server xatosi" });
  }
});

app.delete("/api/admin/tests/:id", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const testId = Number(req.params.id);
    if (!Number.isFinite(testId)) return res.status(400).json({ message: "Noto'g'ri test" });

    await pool.query(`DELETE FROM tests WHERE id = $1`, [testId]);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server xatosi" });
  }
});

app.post("/api/admin/tests/:id/questions", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const testId = Number(req.params.id);
    if (!Number.isFinite(testId)) return res.status(400).json({ message: "Noto'g'ri test" });

    const t = await pool.query(`SELECT id FROM tests WHERE id = $1`, [testId]);
    if (t.rowCount === 0) return res.status(404).json({ message: "Test topilmadi" });

    const body = clipStr(req.body?.body, 4000);
    const options = req.body?.options;
    const correctIndex = req.body?.correctIndex;
    const sortOrder = Number(req.body?.sortOrder ?? 0);
    const explanation = clipStr(req.body?.explanation, 12000);

    const err = validateOptions(options, correctIndex);
    if (err) return res.status(400).json({ message: err });
    if (!body) return res.status(400).json({ message: "Savol matni majburiy" });

    const ins = await pool.query(
      `INSERT INTO questions (test_id, body, options, correct_index, sort_order, explanation)
       VALUES ($1, $2, $3::jsonb, $4, $5, $6)
       RETURNING *`,
      [
        testId,
        body,
        JSON.stringify(options.map((x) => String(x).trim())),
        Number(correctIndex),
        sortOrder,
        explanation || ""
      ]
    );
    res.json({ question: mapQuestionAdmin(ins.rows[0]) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server xatosi" });
  }
});

app.put("/api/admin/questions/:qid", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const qid = Number(req.params.qid);
    if (!Number.isFinite(qid)) return res.status(400).json({ message: "Noto'g'ri savol" });

    const cur = await pool.query(`SELECT * FROM questions WHERE id = $1`, [qid]);
    if (cur.rowCount === 0) return res.status(404).json({ message: "Topilmadi" });

    const body = req.body?.body != null ? clipStr(req.body.body, 4000) : null;
    const options = req.body?.options;
    const correctIndex = req.body?.correctIndex;
    const sortOrder = req.body?.sortOrder != null ? Number(req.body.sortOrder) : null;
    const hasExplanation = req.body != null && Object.prototype.hasOwnProperty.call(req.body, "explanation");
    const explanation = hasExplanation ? clipStr(req.body.explanation, 12000) : null;

    let optsJson = null;
    let ci = null;
    if (options != null || correctIndex != null) {
      const o = options != null ? options : optionsFromDbRow(cur.rows[0].options);
      const c = correctIndex != null ? correctIndex : cur.rows[0].correct_index;
      const err = validateOptions(o, c);
      if (err) return res.status(400).json({ message: err });
      optsJson = JSON.stringify(o.map((x) => String(x).trim()));
      ci = Number(c);
    }

    await pool.query(
      `UPDATE questions SET
        body = COALESCE($2, body),
        options = COALESCE($3::jsonb, options),
        correct_index = COALESCE($4, correct_index),
        sort_order = COALESCE($5, sort_order),
        explanation = COALESCE($6::text, explanation)
       WHERE id = $1`,
      [qid, body || null, optsJson, ci, sortOrder, hasExplanation ? explanation || "" : null]
    );

    const row = await pool.query(`SELECT * FROM questions WHERE id = $1`, [qid]);
    res.json({ question: mapQuestionAdmin(row.rows[0]) });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server xatosi" });
  }
});

app.delete("/api/admin/questions/:qid", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const qid = Number(req.params.qid);
    if (!Number.isFinite(qid)) return res.status(400).json({ message: "Noto'g'ri savol" });

    await pool.query(`DELETE FROM questions WHERE id = $1`, [qid]);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server xatosi" });
  }
});

app.use((req, res) => {
  res.status(404).json({ message: "Topilmadi" });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Server xatosi" });
});

let server;

async function start() {
  await initDb();
  await ensureInitialAdmin();
  server = app.listen(PORT, () => {
    console.log(`API http://localhost:${PORT} (${NODE_ENV}, pool max=${PG_POOL_MAX})`);
  });
  server.keepAliveTimeout = Number(process.env.KEEP_ALIVE_TIMEOUT_MS || 65_000);
  server.headersTimeout = Number(process.env.HEADERS_TIMEOUT_MS || 70_000);
}

async function shutdown(signal) {
  console.log(`${signal}: server yopilmoqda...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
  process.exit(0);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

start().catch((e) => {
  console.error("Ishga tushirishda xato:", e.message);
  console.error("PostgreSQL: DATABASE_URL va bazani tekshiring (masalan prmaktest).");
  process.exit(1);
});
