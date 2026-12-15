// controller/statistikController.js - statistics for the logged-in user
const db = require('../config/connection');

exports.get = async (req, res) => {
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
};
