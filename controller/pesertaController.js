// controller/pesertaController.js - access is checked through the owning hike
const db = require('../config/connection');

async function ownsHike(userId, hikeId) {
  const [rows] = await db.query(
    'SELECT id FROM pendakian WHERE id = ? AND id_user = ?',
    [hikeId, userId]
  );
  return rows.length > 0;
}

// GET /peserta?id_pendakian=1
exports.getAll = async (req, res) => {
  const { id_pendakian } = req.query;
  if (!id_pendakian) return res.status(400).json({ error: 'id_pendakian is required' });
  if (!(await ownsHike(req.user.id, id_pendakian))) {
    return res.status(404).json({ error: 'Not found' });
  }
  const [rows] = await db.query('SELECT * FROM peserta WHERE id_pendakian = ?', [id_pendakian]);
  res.json(rows);
};

exports.getOne = async (req, res) => {
  const [rows] = await db.query(
    `SELECT ps.* FROM peserta ps
     JOIN pendakian p ON ps.id_pendakian = p.id
     WHERE ps.id = ? AND p.id_user = ?`,
    [req.params.id, req.user.id]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json(rows[0]);
};

exports.create = async (req, res) => {
  const { id_pendakian, nama, kontak } = req.body;
  if (!(await ownsHike(req.user.id, id_pendakian))) {
    return res.status(404).json({ error: 'Hike not found' });
  }
  const [result] = await db.query(
    'INSERT INTO peserta (id_pendakian, nama, kontak) VALUES (?, ?, ?)',
    [id_pendakian, nama, kontak ?? null]
  );
  res.status(201).json({ id: result.insertId });
};

exports.update = async (req, res) => {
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
};

exports.remove = async (req, res) => {
  const [result] = await db.query(
    `DELETE ps FROM peserta ps
     JOIN pendakian p ON ps.id_pendakian = p.id
     WHERE ps.id = ? AND p.id_user = ?`,
    [req.params.id, req.user.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ message: 'Deleted' });
};
