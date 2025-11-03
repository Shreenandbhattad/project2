const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const multer = require('multer');
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

require('dotenv').config();

const app = express();
app.use(cors());
app.use(bodyParser.json());

const pool = new Pool({ connectionString: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/crowdmap' });
const JWT_SECRET = process.env.JWT_SECRET || 'supersecret';
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOAD_DIR));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, Date.now() + '_' + file.originalname)
});
const upload = multer({ storage });

async function query(sql, params) { const res = await pool.query(sql, params); return res; }

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'no token' });
  const token = header.split(' ')[1];
  try { req.user = jwt.verify(token, JWT_SECRET); next(); } catch (e) { res.status(401).json({ error: 'invalid token' }); }
}

// auth endpoints
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!email || !password || !name) return res.status(400).json({ error: 'missing fields' });
  const hash = await bcrypt.hash(password, 10);
  try {
    const r = await query('INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id,name,email', [name,email,hash]);
    res.json({ user: r.rows[0] });
  } catch (e) { res.status(400).json({ error: e.message }); }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'missing fields' });
  const r = await query('SELECT id,name,email,password_hash,role FROM users WHERE email=$1', [email]);
  if (!r.rows.length) return res.status(400).json({ error: 'user not found' });
  const user = r.rows[0];
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(400).json({ error: 'invalid credentials' });
  const token = jwt.sign({ id: user.id, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

// create issue
app.post('/api/issues', authMiddleware, upload.single('image'), async (req, res) => {
  const { title, description, type, lat, lng } = req.body;
  if (!title || !lat || !lng) return res.status(400).json({ error: 'missing fields' });
  const image_path = req.file ? path.basename(req.file.path) : null;
  const sql = `INSERT INTO issues(title,description,type,reporter_id,image_path,location) VALUES($1,$2,$3,$4,$5, ST_SetSRID(ST_MakePoint($6,$7),4326)) RETURNING id`;
  const vals = [title,description,type,req.user.id,image_path, parseFloat(lng), parseFloat(lat)];
  try {
    const r = await query(sql, vals);
    res.json({ id: r.rows[0].id });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// list issues
app.get('/api/issues', async (req, res) => {
  const { type, status, q } = req.query;
  let where = [];
  let vals = [];
  if (type) { vals.push(type); where.push(`type=$${vals.length}`); }
  if (status) { vals.push(status); where.push(`status=$${vals.length}`); }
  if (q) { vals.push('%' + q + '%'); where.push(`(title ILIKE $${vals.length} OR description ILIKE $${vals.length})`); }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const sql = `SELECT id,title,description,type,status,upvotes,image_path, ST_X(location::geometry) AS lng, ST_Y(location::geometry) AS lat, created_at FROM issues ${whereSql} ORDER BY created_at DESC`;
  try {
    const r = await query(sql, vals);
    res.json(r.rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// upvote
app.post('/api/issues/:id/upvote', authMiddleware, async (req, res) => {
  const id = req.params.id;
  try {
    await query('UPDATE issues SET upvotes = upvotes + 1 WHERE id=$1', [id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// admin status update
app.post('/api/issues/:id/status', authMiddleware, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'forbidden' });
  const { status } = req.body;
  const id = req.params.id;
  try {
    await query('UPDATE issues SET status=$1 WHERE id=$2', [status, id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

const port = process.env.PORT || 4000;
app.listen(port, () => console.log('backend listening on', port));
