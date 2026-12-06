const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const { authRequired } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MENTOR_IDS = ["andira", "rizky", "nadia", "fajar", "salsabila", "dimas"];

function buatToken(user) {
  return jwt.sign(
    { id: user.id, nama: user.nama, email: user.email, role: user.role, mentorId: user.mentor_id || null },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

function publicUser(user) {
  return {
    id: user.id,
    nama: user.nama,
    email: user.email,
    role: user.role,
    mentorId: user.mentor_id || null,
    masukPada: new Date().toISOString(),
  };
}

async function daftar(req, res, role) {
  const { nama, email, password, mentorId } = req.body || {};
  const n = String(nama || "").trim();
  const e = String(email || "").trim().toLowerCase();

  if (!n) return res.status(400).json({ ok: false, message: "Nama lengkap wajib diisi." });
  if (!EMAIL_RE.test(e)) return res.status(400).json({ ok: false, message: "Format email tidak valid." });
  if (typeof password !== "string" || password.length < 6) {
    return res.status(400).json({ ok: false, message: "Password minimal 6 karakter." });
  }
  if (role === "tentor" && !MENTOR_IDS.includes(mentorId)) {
    return res.status(400).json({ ok: false, message: "Silakan pilih profil mentor yang tersedia." });
  }

  const exists = await pool.query("SELECT id FROM app_users WHERE lower(email) = $1", [e]);
  if (exists.rowCount) return res.status(409).json({ ok: false, message: "Email sudah terdaftar. Gunakan masuk." });

  const hash = await bcrypt.hash(password, 12);
  const result = await pool.query(
    `INSERT INTO app_users (nama, email, password_hash, role, mentor_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, nama, email, role, mentor_id`,
    [n, e, hash, role, role === "tentor" ? mentorId : null]
  );
  const user = result.rows[0];
  return res.status(201).json({ ok: true, message: "Akun berhasil dibuat.", user: publicUser(user), token: buatToken(user) });
}

async function masuk(req, res, role) {
  const { email, password } = req.body || {};
  const e = String(email || "").trim().toLowerCase();

  if (!EMAIL_RE.test(e)) return res.status(400).json({ ok: false, message: "Format email tidak valid." });
  if (typeof password !== "string" || password.length < 6) {
    return res.status(400).json({ ok: false, message: "Password minimal 6 karakter." });
  }

  const result = await pool.query(
    "SELECT id, nama, email, password_hash, role, mentor_id FROM app_users WHERE lower(email) = $1 AND role = $2",
    [e, role]
  );
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ ok: false, message: role === "tentor" ? "Akun tentor tidak ditemukan atau password salah." : "Akun tidak ditemukan atau password salah." });
  }

  return res.json({ ok: true, message: "Berhasil masuk.", user: publicUser(user), token: buatToken(user) });
}

router.post("/mahasiswa/register", asyncHandler((req, res) => daftar(req, res, "mahasiswa")));
router.post("/mahasiswa/login", asyncHandler((req, res) => masuk(req, res, "mahasiswa")));
router.post("/tentor/register", asyncHandler((req, res) => daftar(req, res, "tentor")));
router.post("/tentor/login", asyncHandler((req, res) => masuk(req, res, "tentor")));

router.get("/me", authRequired, asyncHandler(async (req, res) => {
  const result = await pool.query(
    "SELECT id, nama, email, role, mentor_id FROM app_users WHERE id = $1",
    [req.user.id]
  );
  if (!result.rowCount) return res.status(404).json({ ok: false, message: "Akun tidak ditemukan." });
  res.json({ ok: true, user: publicUser(result.rows[0]) });
}));

module.exports = router;
