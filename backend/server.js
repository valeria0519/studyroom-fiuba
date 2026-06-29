// ============================================================
// server.js — StudyRoom FIUBA
// Punto de entrada del backend Express
// ============================================================

const express = require('express');
const cors    = require('cors');
const app     = express();

// ── Middleware ────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ── Rutas ─────────────────────────────────────────────────────
app.use('/api/usuarios',     require('./routes/usuarios'));
app.use('/api/salones',      require('./routes/salones'));
app.use('/api/reservas',     require('./routes/reservas'));
app.use('/api/equipamiento', require('./routes/equipamiento'));
app.use('/api/ranking',      require('./routes/ranking'));

// ── Healthcheck ───────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', ts: new Date() });
});

// ── Arranque ──────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`StudyRoom API corriendo en http://localhost:${PORT}`);
});
