// ============================================================
// routes/equipamiento.js
// GET  /api/equipamiento/salon/:id   → equipo de un salón
// PUT  /api/equipamiento/:id/roto    → reportar equipo roto
//       → penaliza al último usuario que tuvo reserva en esa sala
// POST /api/equipamiento             → agregar equipo a un salón
// ============================================================

const router = require('express').Router();
const db     = require('../db');

// ── GET /api/equipamiento/salon/:id ──────────────────────────
router.get('/salon/:id', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM equipamiento WHERE id_salon = $1 ORDER BY objeto',
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener equipamiento' });
  }
});

// ── PUT /api/equipamiento/:id/roto ───────────────────────────
// Marca el objeto como roto y penaliza al último usuario
// que finalizó una reserva en ese salón (-20 puntos).
router.put('/:id/roto', async (req, res) => {
  const client = await db.connect();
  try {
    await client.query('BEGIN');

    // 1. Obtener el equipo y su salón
    const { rows: [equipo] } = await client.query(
      'SELECT * FROM equipamiento WHERE id = $1', [req.params.id]
    );
    if (!equipo) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Equipo no encontrado' });
    }

    // 2. Marcar como roto
    await client.query(
      'UPDATE equipamiento SET funciona = FALSE WHERE id = $1', [req.params.id]
    );

    // 3. Encontrar al último usuario con reserva finalizada en esa sala
    const { rows: [ultimaReserva] } = await client.query(`
      SELECT id_usuario FROM reservas
      WHERE id_salon = $1
        AND estado = 'finalizada'
      ORDER BY fecha_hora_fin DESC
      LIMIT 1
    `, [equipo.id_salon]);

    let usuarioPenalizado = null;
    if (ultimaReserva) {
      // Penalizar -20 puntos (mínimo 0)
      const { rows: [u] } = await client.query(`
        UPDATE usuarios
        SET puntaje = GREATEST(0, puntaje - 20)
        WHERE id = $1
        RETURNING id, nombre, puntaje
      `, [ultimaReserva.id_usuario]);
      usuarioPenalizado = u;
    }

    await client.query('COMMIT');
    res.json({
      message: `Equipo "${equipo.objeto}" marcado como roto`,
      usuario_penalizado: usuarioPenalizado
    });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Error al reportar equipo roto' });
  } finally {
    client.release();
  }
});

// ── POST /api/equipamiento ────────────────────────────────────
router.post('/', async (req, res) => {
  const { id_salon, objeto, funciona = true } = req.body;
  if (!id_salon || !objeto) {
    return res.status(400).json({ error: 'id_salon y objeto son obligatorios' });
  }
  try {
    const { rows } = await db.query(
      'INSERT INTO equipamiento (id_salon, objeto, funciona) VALUES ($1, $2, $3) RETURNING id',
      [id_salon, objeto, funciona]
    );
    res.status(201).json({ id: rows[0].id });
  } catch (err) {
    res.status(500).json({ error: 'Error al agregar equipo' });
  }
});

router.put('/:id', async (req, res) => {
  const { id_salon, objeto, funciona } = req.body;
  try {
    const { rows } = await db.query(`
      UPDATE equipamiento
      SET id_salon = COALESCE($1, id_salon),
          objeto = COALESCE($2, objeto),
          funciona = COALESCE($3, funciona)
      WHERE id = $4
      RETURNING id, id_salon, objeto, funciona
    `, [id_salon || null, objeto || null, funciona ?? null, req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Equipo no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar equipo' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { rows } = await db.query('DELETE FROM equipamiento WHERE id = $1 RETURNING id', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Equipo no encontrado' });
    res.json({ message: 'Equipo eliminado' });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar equipo' });
  }
});

module.exports = router;
