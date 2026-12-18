// middleware/validasiGunung.js - reject POST /gunung when required fields are empty
module.exports = (req, res, next) => {
  const { nama, provinsi, ketinggian_mdpl } = req.body;

  if (!nama || !provinsi || !ketinggian_mdpl) {
    return res.status(400).json({
      message: 'Nama, provinsi, dan ketinggian_mdpl gunung wajib diisi'
    });
  }

  next();
};