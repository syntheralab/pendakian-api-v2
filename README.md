# Pencatat Pendakian Gunung (Node.js + MySQL)

## Cara menjalankan
1. Install dependency: `npm install`
2. Buka MySQL, lalu jalankan isi `schema.sql` (membuat database, 5 tabel, dan data awal gunung + jalur).
3. Isi password MySQL kamu di `db.js` (atau lewat environment variable `DB_PASSWORD`).
4. Jalankan server: `node app.js`, lalu buka `http://localhost:3000`.

## 5 tabel
`user`, `gunung`, `jalur`, `pendakian`, `peserta`

## Alur pemakaian (contoh dengan curl)
```bash
# 1. Register
curl -X POST localhost:3000/register -H "Content-Type: application/json" \
  -d '{"nama":"Mega","email":"mega@mail.com","password":"rahasia123"}'

# 2. Login, simpan token dari response
curl -X POST localhost:3000/login -H "Content-Type: application/json" \
  -d '{"email":"mega@mail.com","password":"rahasia123"}'

# 3. Catat pendakian (ganti TOKEN)
curl -X POST localhost:3000/pendakian -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"id_jalur":1,"tgl_naik":"2026-11-20","tgl_turun":"2026-11-21","jumlah_peserta":4,"catatan":"Cerah"}'

# 4. Lihat semua pendakian milik sendiri, lalu statistik
curl localhost:3000/pendakian -H "Authorization: Bearer TOKEN"
curl localhost:3000/statistik -H "Authorization: Bearer TOKEN"
```

## Daftar endpoint
| Method | Endpoint | Keterangan |
|---|---|---|
| POST | /register, /login | Publik, login mengembalikan token JWT |
| GET, POST | /gunung, /jalur | List dan tambah (jalur bisa difilter `?id_gunung=`) |
| GET, PUT, DELETE | /gunung/:id, /jalur/:id | Detail, ubah, hapus |
| GET, POST | /pendakian | List milik sendiri (`?tahun=`, `?id_gunung=`) dan tambah |
| GET, PUT, DELETE | /pendakian/:id | Detail, ubah, hapus |
| GET | /pendakian/:id/detail | Gabungan pendakian + jalur + gunung + peserta |
| GET, POST | /peserta | List (`?id_pendakian=` wajib) dan tambah |
| GET, PUT, DELETE | /peserta/:id | Detail, ubah, hapus |
| GET | /statistik | Total pendakian, gunung, mdpl, dan pendakian terlama |

Semua endpoint selain `/register` dan `/login` wajib memakai header `Authorization: Bearer <token>`.
