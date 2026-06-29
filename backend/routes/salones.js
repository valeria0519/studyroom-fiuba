// ============================================================
// routes/salones.js
// GET  /api/salones              → lista con equipamiento
// GET  /api/salones/:id          → detalle + equipamiento
// POST /api/salones              → crear salón (admin)
// PUT  /api/salones/:id          → editar salón (admin)
// DEL  /api/salones/:id          → eliminar (admin)
// ============================================================

const router = require('express').Router();
const db     = require('../db');

// ── GET /api/salones ──────────────────────────────────────────
// Devuelve todos los salones con su equipamiento como array.
// JOIN con equipamiento agrupado con array_agg.
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT
        s.id,
        s.salon_nombre,
        s.tipo,
        s.piso,
        s.capacidad,
        s.estado,
        ROUND(s.media_puntuacion, 2) AS media_puntuacion,
        COALESCE(
          json_agg(
            json_build_object('id', e.id, 'objeto', e.objeto, 'funciona', e.funciona)
          ) FILTER (WHERE e.id IS NOT NULL),
          '[]'
        ) AS equipamiento
      FROM salones s
      LEFT JOIN equipamiento e ON e.id_salon = s.id
      GROUP BY s.id
      ORDER BY s.media_puntuacion DESC, s.salon_nombre
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener salones' });
  }
});

// ── GET /api/salones/:id ──────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT
        s.*,
        COALESCE(
          json_agg(
            json_build_object('id', e.id, 'objeto', e.objeto, 'funciona', e.funciona)
          ) FILTER (WHERE e.id IS NOT NULL),
          '[]'
        ) AS equipamiento
      FROM salones s
      LEFT JOIN equipamiento e ON e.id_salon = s.id
      WHERE s.id = $1
      GROUP BY s.id
    `, [req.params.id]);

    if (rows.length === 0) return res.status(404).json({ error: 'Salón no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener salón' });
  }
});

// ── POST /api/salones ─────────────────────────────────────────
// Body: { salon_nombre, tipo, piso, capacidad, compartida,
//         puntaje_minimo, estado, equipamiento: ['Proyector', ...] }
router.post('/', async (req, res) => {
  const {
    salon_nombre, tipo, piso, capacidad,
    estado = 'disponible', equipamiento = []
  } = req.body;

  if (!salon_nombre || !tipo || piso == null || !capacidad) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }

  const client = await db.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(`
      INSERT INTO salones (salon_nombre, tipo, piso, capacidad, estado)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id
    `, [salon_nombre, tipo, piso, capacidad, estado]);

    const salonId = rows[0].id;

    // 2. Insertar equipamiento (si viene)
    for (const objeto of equipamiento) {
      await client.query(
        'INSERT INTO equipamiento (id_salon, objeto) VALUES ($1, $2)',
        [salonId, objeto]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ id: salonId, message: 'Salón creado correctamente' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Error al crear salón' });
  } finally {
    client.release();
  }
});

// ── PUT /api/salones/:id/estado ───────────────────────────────
// Cambia solo el estado del salón (disponible / ocupado / mantenimiento)
router.put('/:id/estado', async (req, res) => {
  const { estado } = req.body;
  const validos = ['disponible', 'ocupado', 'mantenimiento'];
  if (!validos.includes(estado)) {
    return res.status(400).json({ error: `Estado inválido. Valores aceptados: ${validos.join(', ')}` });
  }
  try {
    const { rows } = await db.query(
      'UPDATE salones SET estado = $1 WHERE id = $2 RETURNING id, salon_nombre, estado',
      [estado, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Salón no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al cambiar estado del salón' });
  }
});

// ── PUT /api/salones/:id ──────────────────────────────────────
router.put('/:id', async (req, res) => {
  const { salon_nombre, tipo, piso, capacidad, estado } = req.body;
  try {
    await db.query(`
      UPDATE salones
      SET salon_nombre = $1, tipo = $2, piso = $3, capacidad = $4, estado = $5
      WHERE id = $6
    `, [salon_nombre, tipo, piso, capacidad, estado, req.params.id]);
    res.json({ message: 'Salón actualizado' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al actualizar salón' });
  }
});

// ── DELETE /api/salones/:id ───────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM salones WHERE id = $1', [req.params.id]);
    res.json({ message: 'Salón eliminado' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al eliminar salón' });
  }
});

module.exports = router;
