// app.js - Express + MySQL + JWT (register & login)
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./config/connection');

const app = express();
app.use(express.json());


const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret';

// Forward errors from async handlers to the error handler at the bottom
const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// ---------- Auth: register & login (public) ----------
app.post('/register', wrap(async (req, res) => {
  const { nama, email, password } = req.body;
  if (!nama || !email || !password) {
    return res.status(400).json({ error: 'nama, email, and password are required' });
  }
  const [exist] = await db.query('SELECT id FROM user WHERE email = ?', [email]);
  if (exist.length > 0) {
    return res.status(409).json({ error: 'Email already registered' });
  }
  const hash = await bcrypt.hash(password, 10); // never store the plain password
  const [result] = await db.query(
    'INSERT INTO user (nama, email, password) VALUES (?, ?, ?)',
    [nama, email, hash]
  );
  res.status(201).json({ id: result.insertId, nama, email });
}));

app.post('/login', wrap(async (req, res) => {
  const { email, password } = req.body;
  const [rows] = await db.query('SELECT * FROM user WHERE email = ?', [email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password || '', user.password))) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }
  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '1d' });
  res.json({ token });
}));

// ---------- Auth middleware: everything below needs a valid token ----------
function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Token required' });
  try {
    req.user = jwt.verify(token, JWT_SECRET); // { id, email }
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}
app.use(auth);
app.use(require('./router/route'));

// ---------- Generic CRUD for shared master tables (gunung, jalur) ----------
// "name" is the table name, "cols" the editable columns, "filterCol" an optional ?query filter.
// All values come from this file, not from the request, so the SQL stays safe.
function makeCrud(name, cols, filterCol) {
  const colList = cols.join(', ');
  const marks = cols.map(() => '?').join(', ');
  const sets = cols.map((c) => `${c} = ?`).join(', ');
  const values = (body) => cols.map((c) => body[c] ?? null);

  app.get(`/${name}`, wrap(async (req, res) => {
    let sql = `SELECT * FROM ${name}`;
    const params = [];
    if (filterCol && req.query[filterCol]) {
      sql += ` WHERE ${filterCol} = ?`;
      params.push(req.query[filterCol]);
    }
    const [rows] = await db.query(sql, params);
    res.json(rows);
  }));

  app.get(`/${name}/:id`, wrap(async (req, res) => {
    const [rows] = await db.query(`SELECT * FROM ${name} WHERE id = ?`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  }));

  app.post(`/${name}`, wrap(async (req, res) => {
    const [result] = await db.query(
      `INSERT INTO ${name} (${colList}) VALUES (${marks})`,
      values(req.body)
    );
    res.status(201).json({ id: result.insertId });
  }));

  app.put(`/${name}/:id`, wrap(async (req, res) => {
    const [result] = await db.query(
      `UPDATE ${name} SET ${sets} WHERE id = ?`,
      [...values(req.body), req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
    res.json({ message: 'Updated' });
  }));

  app.delete(`/${name}/:id`, wrap(async (req, res) => {
    const [result] = await db.query(`DELETE FROM ${name} WHERE id = ?`, [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
    res.json({ message: 'Deleted' });
  }));
}

makeCrud('gunung', ['nama', 'provinsi', 'ketinggian_mdpl', 'kesulitan']);
makeCrud('jalur', ['id_gunung', 'nama_jalur', 'jarak_km'], 'id_gunung');

// ---------- Pendakian (each row belongs to the logged-in user) ----------
// List own hikes, optional filters: ?tahun=2026 and ?id_gunung=1
app.get('/pendakian', wrap(async (req, res) => {
  let sql = `SELECT p.*, j.nama_jalur, g.nama AS nama_gunung
             FROM pendakian p
             JOIN jalur j ON p.id_jalur = j.id
             JOIN gunung g ON j.id_gunung = g.id
             WHERE p.id_user = ?`;
  const params = [req.user.id];
  if (req.query.tahun) {
    sql += ' AND YEAR(p.tgl_naik) = ?';
    params.push(req.query.tahun);
  }
  if (req.query.id_gunung) {
    sql += ' AND g.id = ?';
    params.push(req.query.id_gunung);
  }
  sql += ' ORDER BY p.tgl_naik DESC';
  const [rows] = await db.query(sql, params);
  res.json(rows);
}));

// Combined detail: hike + trail + mountain + participants
app.get('/pendakian/:id/detail', wrap(async (req, res) => {
  const [hike] = await db.query(
    `SELECT p.*, j.nama_jalur, g.nama AS nama_gunung, g.ketinggian_mdpl
     FROM pendakian p
     JOIN jalur j ON p.id_jalur = j.id
     JOIN gunung g ON j.id_gunung = g.id
     WHERE p.id = ? AND p.id_user = ?`,
    [req.params.id, req.user.id]
  );
  if (hike.length === 0) return res.status(404).json({ error: 'Not found' });
  const [peserta] = await db.query('SELECT * FROM peserta WHERE id_pendakian = ?', [req.params.id]);
  const [perlengkapan] = await db.query('SELECT * FROM perlengkapan WHERE id_pendakian = ?', [req.params.id]);
  res.json({ ...hike[0], peserta, perlengkapan });
}));

app.get('/pendakian/:id', wrap(async (req, res) => {
  const [rows] = await db.query(
    'SELECT * FROM pendakian WHERE id = ? AND id_user = ?',
    [req.params.id, req.user.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json(rows[0]);
}));

app.post('/pendakian', wrap(async (req, res) => {
  const b = req.body;
  const [result] = await db.query(
    `INSERT INTO pendakian (id_user, id_jalur, tgl_naik, tgl_turun, jumlah_peserta, catatan)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [req.user.id, b.id_jalur, b.tgl_naik, b.tgl_turun ?? null, b.jumlah_peserta ?? null, b.catatan ?? null]
  );
  res.status(201).json({ id: result.insertId });
}));

app.put('/pendakian/:id', wrap(async (req, res) => {
  const b = req.body;
  const [result] = await db.query(
    `UPDATE pendakian
     SET id_jalur = ?, tgl_naik = ?, tgl_turun = ?, jumlah_peserta = ?, catatan = ?
     WHERE id = ? AND id_user = ?`,
    [b.id_jalur, b.tgl_naik, b.tgl_turun ?? null, b.jumlah_peserta ?? null, b.catatan ?? null,
     req.params.id, req.user.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ message: 'Updated' });
}));

app.delete('/pendakian/:id', wrap(async (req, res) => {
  const [result] = await db.query(
    'DELETE FROM pendakian WHERE id = ? AND id_user = ?',
    [req.params.id, req.user.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ message: 'Deleted' });
}));

// ---------- Peserta (access is checked through the owning hike) ----------
async function ownsHike(userId, hikeId) {
  const [rows] = await db.query(
    'SELECT id FROM pendakian WHERE id = ? AND id_user = ?',
    [hikeId, userId]
  );
  return rows.length > 0;
}

// List participants of one hike: GET /peserta?id_pendakian=1
app.get('/peserta', wrap(async (req, res) => {
  const { id_pendakian } = req.query;
  if (!id_pendakian) return res.status(400).json({ error: 'id_pendakian is required' });
  if (!(await ownsHike(req.user.id, id_pendakian))) {
    return res.status(404).json({ error: 'Not found' });
  }
  const [rows] = await db.query('SELECT * FROM peserta WHERE id_pendakian = ?', [id_pendakian]);
  res.json(rows);
}));

app.get('/peserta/:id', wrap(async (req, res) => {
  const [rows] = await db.query(
    `SELECT ps.* FROM peserta ps
     JOIN pendakian p ON ps.id_pendakian = p.id
     WHERE ps.id = ? AND p.id_user = ?`,
    [req.params.id, req.user.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json(rows[0]);
}));

app.post('/peserta', wrap(async (req, res) => {
  const { id_pendakian, nama, kontak } = req.body;
  if (!(await ownsHike(req.user.id, id_pendakian))) {
    return res.status(404).json({ error: 'Hike not found' });
  }
  const [result] = await db.query(
    'INSERT INTO peserta (id_pendakian, nama, kontak) VALUES (?, ?, ?)',
    [id_pendakian, nama, kontak ?? null]
  );
  res.status(201).json({ id: result.insertId });
}));

app.put('/peserta/:id', wrap(async (req, res) => {
  const { nama, kontak } = req.body;
  const [result] = await db.query(
    `UPDATE peserta ps
     JOIN pendakian p ON ps.id_pendakian = p.id
     SET ps.nama = ?, ps.kontak = ?
     WHERE ps.id = ? AND p.id_user = ?`,
    [nama, kontak ?? null, req.params.id, req.user.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ message: 'Updated' });
}));

app.delete('/peserta/:id', wrap(async (req, res) => {
  const [result] = await db.query(
    `DELETE ps FROM peserta ps
     JOIN pendakian p ON ps.id_pendakian = p.id
     WHERE ps.id = ? AND p.id_user = ?`,
    [req.params.id, req.user.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ message: 'Deleted' });
}));

// ---------- Perlengkapan (gear checklist; access is checked through the owning hike) ----------
// List gear of one hike: GET /perlengkapan?id_pendakian=1
app.get('/perlengkapan', wrap(async (req, res) => {
  const { id_pendakian } = req.query;
  if (!id_pendakian) return res.status(400).json({ error: 'id_pendakian is required' });
  if (!(await ownsHike(req.user.id, id_pendakian))) {
    return res.status(404).json({ error: 'Not found' });
  }
  const [rows] = await db.query('SELECT * FROM perlengkapan WHERE id_pendakian = ?', [id_pendakian]);
  res.json(rows);
}));

app.get('/perlengkapan/:id', wrap(async (req, res) => {
  const [rows] = await db.query(
    `SELECT pl.* FROM perlengkapan pl
     JOIN pendakian p ON pl.id_pendakian = p.id
     WHERE pl.id = ? AND p.id_user = ?`,
    [req.params.id, req.user.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json(rows[0]);
}));

app.post('/perlengkapan', wrap(async (req, res) => {
  const { id_pendakian, nama_barang, jumlah, sudah_dibawa } = req.body;
  if (!(await ownsHike(req.user.id, id_pendakian))) {
    return res.status(404).json({ error: 'Hike not found' });
  }
  const [result] = await db.query(
    'INSERT INTO perlengkapan (id_pendakian, nama_barang, jumlah, sudah_dibawa) VALUES (?, ?, ?, ?)',
    [id_pendakian, nama_barang, jumlah ?? 1, sudah_dibawa ? 1 : 0]
  );
  res.status(201).json({ id: result.insertId });
}));

app.put('/perlengkapan/:id', wrap(async (req, res) => {
  const { nama_barang, jumlah, sudah_dibawa } = req.body;
  const [result] = await db.query(
    `UPDATE perlengkapan pl
     JOIN pendakian p ON pl.id_pendakian = p.id
     SET pl.nama_barang = ?, pl.jumlah = ?, pl.sudah_dibawa = ?
     WHERE pl.id = ? AND p.id_user = ?`,
    [nama_barang, jumlah ?? 1, sudah_dibawa ? 1 : 0, req.params.id, req.user.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ message: 'Updated' });
}));

app.delete('/perlengkapan/:id', wrap(async (req, res) => {
  const [result] = await db.query(
    `DELETE pl FROM perlengkapan pl
     JOIN pendakian p ON pl.id_pendakian = p.id
     WHERE pl.id = ? AND p.id_user = ?`,
    [req.params.id, req.user.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ message: 'Deleted' });
}));

// ---------- Statistics for the logged-in user ----------
app.get('/statistik', wrap(async (req, res) => {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS total_pendakian,
            COUNT(DISTINCT g.id) AS total_gunung,
            COALESCE(SUM(g.ketinggian_mdpl), 0) AS total_mdpl,
            MAX(DATEDIFF(p.tgl_turun, p.tgl_naik) + 1) AS pendakian_terlama_hari
     FROM pendakian p
     JOIN jalur j ON p.id_jalur = j.id
     JOIN gunung g ON j.id_gunung = g.id
     WHERE p.id_user = ?`,
    [req.user.id]
  );
  res.json(rows[0]);
}));

// ---------- Error handler ----------
app.use((err, req, res, next) => {
  console.error(err);
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ error: 'Referenced data does not exist' });
  }
  if (err.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(409).json({ error: 'Data is still used by other records' });
  }
  if (err.code === 'ER_BAD_NULL_ERROR') {
    return res.status(400).json({ error: 'A required field is missing' });
  }
  res.status(500).json({ error: 'Server error' });
});

app.listen(3000, () => console.log('Running on port 3000'));