require("dotenv").config();

const express = require("express");
const cors = require("cors");
const pool = require("./config/db");
const authRoutes = require("./routes/auth");
const pendaftaranRoutes = require("./routes/pendaftaran");

const app = express();

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL belum diatur pada Environment Variables.");
}

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET belum diatur pada Environment Variables.");
}

const origins = (process.env.FRONTEND_URL ||
  "https://anomaly-develop.github.io,http://localhost:5173")
  .split(",")
  .map((item) => item.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    // Requests tanpa Origin (mis. curl/Postman/server-to-server) tetap diizinkan.
    if (!origin || origins.includes(origin.replace(/\/$/, ""))) {
      return callback(null, true);
    }
    return callback(new Error("Origin tidak diizinkan oleh kebijakan CORS."));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

app.use(express.json({ limit: "1mb" }));

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({
      ok: true,
      message: "Skillup Academy API aktif.",
      database: "connected",
    });
  } catch (error) {
    console.error("Health check database gagal:", error.message);
    res.status(503).json({
      ok: false,
      message: "API aktif, tetapi database belum terhubung.",
      database: "disconnected",
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/pendaftaran", pendaftaranRoutes);

app.use((req, res) => {
  res.status(404).json({ ok: false, message: "Endpoint tidak ditemukan." });
});

app.use((err, req, res, next) => {
  console.error(err);
  if (err.code === "23505") {
    return res.status(409).json({ ok: false, message: "Data sudah terdaftar." });
  }
  if (err.message && err.message.includes("Origin tidak diizinkan")) {
    return res.status(403).json({ ok: false, message: "Origin tidak diizinkan oleh CORS." });
  }
  return res.status(500).json({
    ok: false,
    message: "Terjadi kesalahan pada server.",
  });
});

// Lokal: jalankan sebagai server biasa.
// Vercel: ekspor app agar ditangani sebagai serverless function.
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Skillup Academy API berjalan di http://localhost:${PORT}`);
  });
}

module.exports = app;
