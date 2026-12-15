// controller/jalurController.js - shared master table "jalur"
const db = require('../config/connection');

// GET /jalur or /jalur?id_gunung=1
exports.getAll = async (req, res) => {
  let sql = 'SELECT * FROM jalur';
  const params = [];
  if (req.query.id_gunung) {
    sql += ' WHERE id_gunung = ?';
    params.push(req.query.id_gunung);
  }
  const [rows] = await db.query(sql, params);
  res.json(rows);
};

exports.getOne = async (req, res) => {
  const [rows] = await db.query('SELECT * FROM jalur WHERE id = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json(rows[0]);
};

exports.create = async (req, res) => {
  const { id_gunung, nama_jalur, jarak_km } = req.body;
  const [result] = await db.query(
    'INSERT INTO jalur (id_gunung, nama_jalur, jarak_km) VALUES (?, ?, ?)',
    [id_gunung ?? null, nama_jalur ?? null, jarak_km ?? null]
  );
  res.status(201).json({ id: result.insertId });
};

exports.update = async (req, res) => {
  const { id_gunung, nama_jalur, jarak_km } = req.body;
  const [result] = await db.query(
    'UPDATE jalur SET id_gunung = ?, nama_jalur = ?, jarak_km = ? WHERE id = ?',
    [id_gunung ?? null, nama_jalur ?? null, jarak_km ?? null, req.params.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ message: 'Updated' });
};

exports.remove = async (req, res) => {
  const [result] = await db.query('DELETE FROM jalur WHERE id = ?', [req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ message: 'Deleted' });
};
