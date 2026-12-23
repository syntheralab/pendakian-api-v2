// router/route.js - all endpoints in one place
const express = require('express');
const router = express.Router();
const validasiGunung = require('../middleware/ValidasiGunung');

const wrap = require('../middleware/wrap');
const auth = require('../middleware/auth');
const role = require('../middleware/role');
const validasiBarang = require('../middleware/validasiBarang');

const authC = require('../controller/authController');
const gunung = require('../controller/gunungController');
const jalur = require('../controller/jalurController');
const pendakian = require('../controller/pendakianController');
const peserta = require('../controller/pesertaController');
const perlengkapan = require('../controller/perlengkapanController');
const statistik = require('../controller/statistikController');

// ---------- Public ----------
router.post('/register', wrap(authC.register));
router.post('/login', wrap(authC.login));

// ---------- Everything below needs a valid token ----------
router.use(auth);

// Gunung
router.get('/gunung', wrap(gunung.getAll));
router.get('/gunung/:id', wrap(gunung.getOne));
router.post('/gunung', role('admin'), validasiGunung, wrap(gunung.create));
router.put('/gunung/:id', role('admin'), validasiGunung, wrap(gunung.update));
router.delete('/gunung/:id', role('admin'), wrap(gunung.remove));

// Jalur
router.get('/jalur', wrap(jalur.getAll));
router.get('/jalur/:id', wrap(jalur.getOne));
router.post('/jalur', role('admin'), wrap(jalur.create));
router.put('/jalur/:id', role('admin'), wrap(jalur.update));
router.delete('/jalur/:id', role('admin'), wrap(jalur.remove));

// Pendakian (the /detail route must come before /:id)
router.get('/pendakian', wrap(pendakian.getAll));
router.get('/pendakian/:id/detail', wrap(pendakian.getDetail));
router.get('/pendakian/:id', wrap(pendakian.getOne));
router.post('/pendakian', wrap(pendakian.create));
router.put('/pendakian/:id', wrap(pendakian.update));
router.delete('/pendakian/:id', wrap(pendakian.remove));

// Peserta
router.get('/peserta', wrap(peserta.getAll));
router.get('/peserta/:id', wrap(peserta.getOne));
router.post('/peserta', wrap(peserta.create));
router.put('/peserta/:id', wrap(peserta.update));
router.delete('/peserta/:id', wrap(peserta.remove));

// Perlengkapan
router.get('/perlengkapan', wrap(perlengkapan.getAll));
router.get('/perlengkapan/:id', wrap(perlengkapan.getOne));
router.post('/perlengkapan', validasiBarang, wrap(perlengkapan.create));
router.put('/perlengkapan/:id', validasiBarang, wrap(perlengkapan.update));
router.delete('/perlengkapan/:id', wrap(perlengkapan.remove));

// Statistik
router.get('/statistik', wrap(statistik.get));

module.exports = router;