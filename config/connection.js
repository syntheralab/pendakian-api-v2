// config/connection.js - MySQL connection pool
const mysql = require('mysql2/promise');

module.exports = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '', // set your MySQL password here or via env
  database: process.env.DB_NAME || 'pendakian_db',
  dateStrings: true, // return DATE columns as 'YYYY-MM-DD' strings (avoids timezone shifts in JSON)
  waitForConnections: true,
  connectionLimit: 10
});
