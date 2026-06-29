// ============================================================
// routes/usuarios.js
// GET  /api/usuarios          → lista de usuarios
// GET  /api/usuarios/:id      → detalle de usuario
// POST /api/usuarios          → registrar usuario
// PUT  /api/usuarios/:id/puntaje → ajustar puntaje (admin)
// ============================================================

const router = require('express').Router();
const db     = require('../db');

// ── GET /api/usuarios ─────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT id, usuario, nombre, rol, puntaje, email, num_telefono
      FROM usuarios
      ORDER BY puntaje DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener usuarios' });
  }
});

// ── GET /api/usuarios/:id ─────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, usuario, nombre, rol, puntaje, email, num_telefono FROM usuarios WHERE id = $1',
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener usuario' });
  }
});

// ── POST /api/usuarios ────────────────────────────────────────
router.post('/', async (req, res) => {
  const { usuario, nombre, email, rol = 'usuario', num_telefono } = req.body;
  if (!usuario || !nombre || !email) {
    return res.status(400).json({ error: 'usuario, nombre y email son obligatorios' });
  }
  try {
    const { rows } = await db.query(`
      INSERT INTO usuarios (usuario, nombre, email, rol, num_telefono)
      VALUES ($1, $2, $3, $4, $5) RETURNING id
    `, [usuario, nombre, email, rol, num_telefono || null]);
    res.status(201).json({ id: rows[0].id });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Usuario o email ya existe' });
    res.status(500).json({ error: 'Error al crear usuario' });
  }
});

// ── PUT /api/usuarios/:id/puntaje ─────────────────────────────
// Permite al admin sumar o restar puntos manualmente.
// Body: { delta: -20 }  (negativo para penalizar)
router.put('/:id/puntaje', async (req, res) => {
  const { delta } = req.body;
  if (delta == null) return res.status(400).json({ error: 'Falta el campo delta' });
  try {
    const { rows } = await db.query(`
      UPDATE usuarios
      SET puntaje = GREATEST(0, puntaje + $1)
      WHERE id = $2
      RETURNING puntaje
    `, [delta, req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json({ puntaje_nuevo: rows[0].puntaje });
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar puntaje' });
  }
});

module.exports = router;

// ── PUT /api/usuarios/:id ─────────────────────────────────────
// Solo permite editar nombre y num_telefono
router.put('/:id', async (req, res) => {
  const { nombre, num_telefono } = req.body;
  if (!nombre) return res.status(400).json({ error: 'El nombre es obligatorio' });
  try {
    const { rows } = await db.query(
      'UPDATE usuarios SET nombre = $1, num_telefono = $2 WHERE id = $3 RETURNING id, nombre, num_telefono',
      [nombre, num_telefono || null, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar usuario' });
  }
});
