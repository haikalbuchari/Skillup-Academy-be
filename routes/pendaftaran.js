
const express = require("express");
const crypto = require("crypto");
const pool = require("../config/db");
const { authRequired, allowRoles } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

const MENTOR_PER_KELAS = {
  1: "andira",
  2: "andira",
  3: "rizky",
  4: "fajar",
  5: "salsabila",
  6: "nadia",
  7: "dimas",
  8: "dimas",
  9: "rizky",
  10: "andira",
  11: "rizky",
  12: "fajar",
};

const buatKode = (prefix) =>
  `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

// =====================================
// PENDAFTARAN KELAS
// =====================================

router.post("/kelas", asyncHandler(async (req, res) => {
  const {
    nama,
    email,
    noHp,
    idKelas,
    namaKelas,
    metode,
    catatan,
    totalBayar,
  } = req.body || {};

  const kelasId = Number(idKelas);

  if (!String(nama || "").trim() ||
      !String(email || "").trim() ||
      !String(noHp || "").trim()) {
    return res.status(400).json({
      ok: false,
      message: "Nama, email, dan nomor HP wajib diisi.",
    });
  }

  if (!Number.isInteger(kelasId) || !MENTOR_PER_KELAS[kelasId]) {
    return res.status(400).json({
      ok: false,
      message: "Kelas yang dipilih tidak valid.",
    });
  }

  if (!["transfer-bank", "e-wallet", "qris"].includes(metode)) {
    return res.status(400).json({
      ok: false,
      message: "Metode pembayaran tidak valid.",
    });
  }

  const kode = buatKode("KLS");

  const result = await pool.query(
    `INSERT INTO app_pendaftaran_kelas
      (kode, nama, email, no_hp, id_kelas, nama_kelas,
       metode, catatan, total_bayar, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'menunggu')
     RETURNING kode, dibuat, nama, email,
       no_hp AS "noHp",
       id_kelas AS "idKelas",
       nama_kelas AS "namaKelas",
       metode, catatan,
       total_bayar AS "totalBayar",
       status`,
    [
      kode,
      String(nama).trim(),
      String(email).trim().toLowerCase(),
      String(noHp).trim(),
      kelasId,
      String(namaKelas || "").trim(),
      metode,
      String(catatan || "").trim(),
      Number(totalBayar) || 0,
    ]
  );

  res.status(201).json({
    ok: true,
    pendaftaran: result.rows[0],
  });
}));

// =====================================
// RIWAYAT PENDAFTARAN KELAS MAHASISWA
// =====================================

router.get("/kelas/saya", authRequired, allowRoles("mahasiswa"), asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT kode, dibuat, nama, email,
      no_hp AS "noHp",
      id_kelas AS "idKelas",
      nama_kelas AS "namaKelas",
      metode, catatan,
      total_bayar AS "totalBayar",
      status
     FROM app_pendaftaran_kelas
     WHERE lower(email) = lower($1)
     ORDER BY dibuat DESC`,
    [req.user.email]
  );

  res.json({
    ok: true,
    data: result.rows,
  });
}));

// =====================================
// PENDAFTARAN KELAS MASUK UNTUK TENTOR
// =====================================

router.get("/kelas/masuk", authRequired, allowRoles("tentor"), asyncHandler(async (req, res) => {
  const ids = Object.entries(MENTOR_PER_KELAS)
    .filter(([, mentorId]) => mentorId === req.user.mentorId)
    .map(([id]) => Number(id));

  const result = await pool.query(
    `SELECT kode, dibuat, nama, email,
      no_hp AS "noHp",
      id_kelas AS "idKelas",
      nama_kelas AS "namaKelas",
      metode, catatan,
      total_bayar AS "totalBayar",
      status
     FROM app_pendaftaran_kelas
     WHERE id_kelas = ANY($1::int[])
     ORDER BY dibuat DESC`,
    [ids]
  );

  res.json({
    ok: true,
    data: result.rows,
  });
}));

// =====================================
// UPDATE STATUS PENDAFTARAN KELAS
// =====================================

router.patch("/kelas/:kode/status", authRequired, allowRoles("tentor"), asyncHandler(async (req, res) => {
  const { status } = req.body || {};

  if (!["diterima", "ditolak"].includes(status)) {
    return res.status(400).json({
      ok: false,
      message: "Status harus diterima atau ditolak.",
    });
  }

  const ids = Object.entries(MENTOR_PER_KELAS)
    .filter(([, mentorId]) => mentorId === req.user.mentorId)
    .map(([id]) => Number(id));

  const result = await pool.query(
    `UPDATE app_pendaftaran_kelas
     SET status = $1
     WHERE kode = $2
       AND id_kelas = ANY($3::int[])
     RETURNING kode, status`,
    [status, req.params.kode, ids]
  );

  if (!result.rowCount) {
    return res.status(404).json({
      ok: false,
      message: "Pendaftaran tidak ditemukan pada kelas yang kamu ampu.",
    });
  }

  res.json({
    ok: true,
    pendaftaran: result.rows[0],
  });
}));

// =====================================
// PENDAFTARAN MENTOR
// =====================================

router.post("/mentor", asyncHandler(async (req, res) => {
  const {
    nama,
    email,
    noHp,
    bidang,
    idKategori,
    namaKategori,
    pengalaman,
    porto,
  } = req.body || {};

  if (
    ![
      nama,
      email,
      noHp,
      bidang,
      idKategori,
      pengalaman,
      porto,
    ].every((v) => String(v || "").trim())
  ) {
    return res.status(400).json({
      ok: false,
      message: "Semua kolom wajib diisi.",
    });
  }

  const kode = buatKode("MTR");

  const result = await pool.query(
    `INSERT INTO app_pendaftaran_mentor
      (kode, nama, email, no_hp, bidang, id_kategori,
       nama_kategori, pengalaman, portofolio, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'baru')
     RETURNING kode, dibuat, nama, email,
       no_hp AS "noHp",
       bidang,
       id_kategori AS "idKategori",
       nama_kategori AS "namaKategori",
       pengalaman,
       portofolio AS porto,
       status`,
    [
      kode,
      String(nama).trim(),
      String(email).trim().toLowerCase(),
      String(noHp).trim(),
      String(bidang).trim(),
      String(idKategori).trim(),
      String(namaKategori || "").trim(),
      String(pengalaman).trim(),
      String(porto).trim(),
    ]
  );

  res.status(201).json({
    ok: true,
    pendaftaran: result.rows[0],
  });
}));

module.exports = router;
