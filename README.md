# Skillup Academy Backend — Vercel + Supabase

Backend Express untuk frontend Skillup Academy:
https://anomaly-develop.github.io/Skillup-Academy/

## Fitur yang tersedia

- Register/login mahasiswa
- Register/login tentor
- Validasi sesi melalui JWT (`GET /api/auth/me`)
- Pendaftaran kelas
- Daftar pendaftaran kelas milik mahasiswa
- Daftar pendaftaran kelas yang masuk ke tentor
- Update status pendaftaran oleh tentor
- Pengajuan pendaftaran mentor
- Health check database (`GET /api/health`)

> Catatan: katalog kelas/mentor dan sebagian progres dashboard masih berasal dari data statis/localStorage frontend. Backend ini belum otomatis mengganti pemanggilan localStorage pada frontend. Frontend harus diubah agar memanggil endpoint API.

## 1. Buat database Supabase

1. Buat project di https://supabase.com/
2. Buka SQL Editor.
3. Jalankan seluruh isi `database/setup.sql`.
4. Buka Project Settings > Database > Connection string.
5. Pilih Transaction Pooler untuk serverless bila tersedia (umumnya port 6543), lalu salin URI.
6. Ganti placeholder username/password dengan kredensial project kamu.

Jangan bagikan connection string atau password database.

## 2. Deploy ke Vercel

1. Upload folder `skillup_backend_custom` ini ke repository GitHub baru (atau folder backend pada repository terpisah).
2. Buka https://vercel.com/new lalu import repository.
3. Pastikan Root Directory adalah folder yang berisi `index.js`, `package.json`, dan `vercel.json`.
4. Deploy.
5. Buka Project Settings > Environment Variables dan tambahkan:

| Name | Value |
|---|---|
| `DATABASE_URL` | URI Supabase Transaction Pooler |
| `JWT_SECRET` | Secret acak panjang minimal 32 karakter |
| `JWT_EXPIRES_IN` | `7d` |
| `FRONTEND_URL` | `https://anomaly-develop.github.io` |

6. Redeploy setelah environment variables disimpan.

`FRONTEND_URL` adalah origin saja. Jangan menambahkan `/Skillup-Academy/`.

## 3. Tes deployment

Jika domain Vercel kamu misalnya `https://skillup-api.vercel.app`, buka:

- `https://skillup-api.vercel.app/api/health`

Respons sukses:

```json
{
  "ok": true,
  "message": "Skillup Academy API aktif.",
  "database": "connected"
}
```

## 4. Endpoint API

| Method | Endpoint | Kegunaan |
|---|---|---|
| POST | `/api/auth/mahasiswa/register` | Daftar mahasiswa |
| POST | `/api/auth/mahasiswa/login` | Login mahasiswa |
| POST | `/api/auth/tentor/register` | Daftar tentor |
| POST | `/api/auth/tentor/login` | Login tentor |
| GET | `/api/auth/me` | Validasi token |
| POST | `/api/pendaftaran/kelas` | Buat pendaftaran kelas |
| GET | `/api/pendaftaran/kelas/saya` | Pendaftaran mahasiswa |
| GET | `/api/pendaftaran/kelas/masuk` | Pendaftaran untuk tentor |
| PATCH | `/api/pendaftaran/kelas/:kode/status` | Tentor menerima/menolak |
| POST | `/api/pendaftaran/mentor` | Pengajuan menjadi mentor |

Endpoint yang memerlukan autentikasi harus mengirim header:

`Authorization: Bearer <token>`

## 5. Hubungkan frontend GitHub Pages

Frontend dibangun dengan Vite. Tambahkan environment variable pada repository frontend saat proses build:

```env
VITE_API_URL=https://NAMA-PROJECT-VERCEL.vercel.app/api
```

Lalu pada frontend, gunakan `import.meta.env.VITE_API_URL` sebagai base URL API. Karena frontend dipublikasikan sebagai static site GitHub Pages, nilai ini harus tersedia saat `npm run build` di GitHub Actions.

Contoh pemanggilan:

```js
const API_URL = import.meta.env.VITE_API_URL;

const response = await fetch(`${API_URL}/auth/mahasiswa/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password }),
});

const result = await response.json();
```

Setelah login/register, simpan `result.token` dan `result.user` sesuai pola state aplikasi. Untuk endpoint terproteksi, kirim:

```js
headers: {
  "Content-Type": "application/json",
  "Authorization": `Bearer ${token}`,
}
```

Frontend yang saat ini menggunakan localStorage perlu diubah pada hook autentikasi, form pendaftaran, dan dashboard agar data benar-benar berasal dari API. Mengatur `VITE_API_URL` saja tidak cukup.

## 6. Menjalankan lokal

```bash
npm install
cp .env.example .env
npm run dev
```

Pastikan `.env` diisi dengan URI Supabase dan JWT secret. Tes:

`http://localhost:5000/api/health`

## Keamanan

- Jangan commit `.env`.
- Jangan pernah memasukkan `DATABASE_URL` atau `JWT_SECRET` ke frontend.
- Jangan mengekspos Supabase database password atau service credentials.
- Terapkan validasi dan otorisasi pada semua endpoint yang mengubah data.
- Pengajuan akun tentor pada versi ini mengikuti pilihan mentor frontend untuk kebutuhan demo; untuk produksi sebaiknya memerlukan persetujuan admin.
