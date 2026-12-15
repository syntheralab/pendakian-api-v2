// controller/gunungController.js - shared master table "gunung"
const db = require('../config/connection');

exports.getAll = async (req, res) => {
  const [rows] = await db.query('SELECT * FROM gunung');
  res.json(rows);
};

exports.getOne = async (req, res) => {
  const [rows] = await db.query('SELECT * FROM gunung WHERE id = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
  res.json(rows[0]);
};

exports.create = async (req, res) => {
  const { nama, provinsi, ketinggian_mdpl, kesulitan } = req.body;
  const [result] = await db.query(
    'INSERT INTO gunung (nama, provinsi, ketinggian_mdpl, kesulitan) VALUES (?, ?, ?, ?)',
    [nama ?? null, provinsi ?? null, ketinggian_mdpl ?? null, kesulitan ?? null]
  );
  res.status(201).json({ id: result.insertId });
};

exports.update = async (req, res) => {
  const { nama, provinsi, ketinggian_mdpl, kesulitan } = req.body;
  const [result] = await db.query(
    'UPDATE gunung SET nama = ?, provinsi = ?, ketinggian_mdpl = ?, kesulitan = ? WHERE id = ?',
    [nama ?? null, provinsi ?? null, ketinggian_mdpl ?? null, kesulitan ?? null, req.params.id]
  );
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ message: 'Updated' });
};

exports.remove = async (req, res) => {
  const [result] = await db.query('DELETE FROM gunung WHERE id = ?', [req.params.id]);
  if (result.affectedRows === 0) return res.status(404).json({ error: 'Not found' });
  res.json({ message: 'Deleted' });
};
