// controller/authController.js - register & login (public endpoints)
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/connection');
const { JWT_SECRET } = require('../middleware/auth');

exports.register = async (req, res) => {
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
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const [rows] = await db.query('SELECT * FROM user WHERE email = ?', [email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password || '', user.password))) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '1d' });
  res.json({ token, role: user.role });
};
