module.exports = (req, res, next) => {
  const { id_pendakian, nama_barang, jumlah, sudah_dibawa } = req.body;
  const errors = [];

  if (req.method === 'POST' && !(Number.isInteger(id_pendakian) && id_pendakian > 0)) {
    errors.push('id_pendakian wajib berupa angka bulat positif');
  }
  if (typeof nama_barang !== 'string' || !nama_barang.trim() || nama_barang.length > 100) {
    errors.push('nama_barang wajib diisi (maksimal 100 karakter)');
  }
  if (jumlah !== undefined && !(Number.isInteger(jumlah) && jumlah >= 1 && jumlah <= 1000)) {
    errors.push('jumlah harus angka bulat 1 sampai 1000');
  }
  if (sudah_dibawa !== undefined && ![true, false, 0, 1].includes(sudah_dibawa)) {
    errors.push('sudah_dibawa harus true atau false');
  }

  if (errors.length) return res.status(400).json({ errors });
  next();
};