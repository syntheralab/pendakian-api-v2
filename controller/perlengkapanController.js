// controller/perlengkapanController.js - gear checklist, access checked through the owning hike
const db = require('../config/connection');

async function ownsHike(userId, hikeId) {
  const [rows] = await db.query(
    'SELECT id FROM pendakian WHERE id = ? AND id_user = ?',
    [hikeId, userId]
  );
  return rows.length > 0;
}

// GET /perlengkapan?id_pendakian=1
exports.getAll = async (req, res) => {
  const { id_pendakian } = req.query;
  if (!id_pendakian) return res.status(400).json({ error: 'id_pendakian is required' });
  if (!(await ownsHike(req.user.id, id_pendakian))) {
    return res.status(404).json({ error: 'Not found' });
  }
  const [rows] = await db.query('SELECT * FROM perlengkapan WHERE id_pendakian = ?', [id_pendakian]);
  res.json(rows);
};

exports.getOne = async (req, res) => {
  const [rows] = await db.query(
    `SELECT pl.* FROM perlengkapan pl
     JOIN pendakian p ON pl.id_pendakian = p.id
     WHERE pl.id = ? AND p.id_user = ?`,
    [req.params.id, req.user.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json(rows[0]);
};

exports.create = async (req, res) => {
  const { id_pendakian, nama_barang, jumlah, sudah_dibawa } = req.body;
  if (!(await ownsHike(req.user.id, id_pendakian))) {
    return res.status(404).json({ error: 'Hike not found' });
  }
  const [result] = await db.query(
    'INSERT INTO perlengkapan (id_pendakian, nama_barang, jumlah, sudah_dibawa) VALUES (?, ?, ?, ?)',
    [id_pendakian, nama_barang, jumlah ?? 1, sudah_dibawa ? 1 : 0]
  );
  res.status(201).json({ id: result.insertId });
};

exports.update = async (req, res) => {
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
};

exports.remove = async (req, res) => {
  const [result] = await db.query(
    `DELETE pl FROM perlengkapan pl
     JOIN pendakian p ON pl.id_pendakian = p.id
     WHERE pl.id = ? AND p.id_user = ?`,
    [req.params.id, req.user.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ message: 'Deleted' });
};
