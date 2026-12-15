// controller/pendakianController.js - each row belongs to the logged-in user
const db = require('../config/connection');

// List own hikes, optional filters: ?tahun=2026 and ?id_gunung=1
exports.getAll = async (req, res) => {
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
};

// Combined detail: hike + trail + mountain + participants + gear
exports.getDetail = async (req, res) => {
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
};

exports.getOne = async (req, res) => {
  const [rows] = await db.query(
    'SELECT * FROM pendakian WHERE id = ? AND id_user = ?',
    [req.params.id, req.user.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json(rows[0]);
};

exports.create = async (req, res) => {
  const b = req.body;
  const [result] = await db.query(
    `INSERT INTO pendakian (id_user, id_jalur, tgl_naik, tgl_turun, jumlah_peserta, catatan)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [req.user.id, b.id_jalur, b.tgl_naik, b.tgl_turun ?? null, b.jumlah_peserta ?? null, b.catatan ?? null]
  );
  res.status(201).json({ id: result.insertId });
};

exports.update = async (req, res) => {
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
};

exports.remove = async (req, res) => {
  const [result] = await db.query(
    'DELETE FROM pendakian WHERE id = ? AND id_user = ?',
    [req.params.id, req.user.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ message: 'Deleted' });
};
