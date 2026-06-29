// ============================================================
// routes/ranking.js
// GET /api/ranking/salones   → ranking de aulas por puntuación
// GET /api/ranking/usuarios  → ranking de usuarios por puntaje
// POST /api/ranking/calificar → calificar un salón (1-5 ★)
// ============================================================

const router = require('express').Router();
const db     = require('../db');

// ── GET /api/ranking/salones ──────────────────────────────────
// Devuelve salones ordenados por media de calificaciones,
// con conteo de reseñas y equipamiento funcional.
router.get('/salones', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT
        s.id,
        s.salon_nombre,
        s.tipo,
        s.piso,
        s.capacidad,
        s.compartida,
        s.puntaje_minimo,
        s.estado,
        ROUND(s.media_puntuacion, 2)        AS media_puntuacion,
        COUNT(DISTINCT c.id)::int           AS total_calificaciones,
        COUNT(DISTINCT r.id)::int           AS total_reservas,
        -- equipamiento funcional como array
        COALESCE(
          json_agg(
            DISTINCT e.objeto
          ) FILTER (WHERE e.funciona = TRUE),
          '[]'
        ) AS equipamiento_ok,
        -- conteo de equipos rotos
        COUNT(e.id) FILTER (WHERE e.funciona = FALSE)::int AS equipos_rotos
      FROM salones s
      LEFT JOIN calificaciones_salones c ON c.id_salon = s.id
      LEFT JOIN reservas r ON r.id_salon = s.id AND r.estado = 'finalizada'
      LEFT JOIN equipamiento e ON e.id_salon = s.id
      GROUP BY s.id
      ORDER BY s.media_puntuacion DESC, total_calificaciones DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener ranking de salones' });
  }
});

// ── GET /api/ranking/usuarios ─────────────────────────────────
// Devuelve usuarios ordenados por puntaje (mayor = mejor).
// Incluye nivel de acceso derivado del puntaje.
router.get('/usuarios', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT
        u.id,
        u.nombre,
        u.usuario,
        u.puntaje,
        u.rol,
        COUNT(r.id)::int AS total_reservas,
        -- Nivel de acceso según puntaje
        CASE
          WHEN u.puntaje >= 150 THEN 'premium'
          WHEN u.puntaje >= 80  THEN 'normal'
          ELSE 'restringido'
        END AS nivel_acceso
      FROM usuarios u
      LEFT JOIN reservas r ON r.id_usuario = u.id AND r.estado != 'cancelada'
      WHERE u.rol = 'usuario'
      GROUP BY u.id
      ORDER BY u.puntaje DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener ranking de usuarios' });
  }
});

// ── POST /api/ranking/calificar ───────────────────────────────
// Body: { id_usuario, id_salon, puntuacion (1-5), resena? }
// Actualiza media_puntuacion del salón tras calificar.
router.post('/calificar', async (req, res) => {
  const { id_usuario, id_salon, puntuacion, resena } = req.body;

  if (!id_usuario || !id_salon || !puntuacion) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }
  if (puntuacion < 1 || puntuacion > 5) {
    return res.status(400).json({ error: 'La puntuación debe ser entre 1 y 5' });
  }

  // Verificar que el usuario haya tenido una reserva finalizada en esa sala
  const { rows: reservas } = await db.query(`
    SELECT id FROM reservas
    WHERE id_usuario = $1 AND id_salon = $2 AND estado = 'finalizada'
    LIMIT 1
  `, [id_usuario, id_salon]);

  if (reservas.length === 0) {
    return res.status(403).json({ error: 'Solo podés calificar salones que hayas usado' });
  }

  const client = await db.connect();
  try {
    await client.query('BEGIN');

    // Insertar calificación
    await client.query(`
      INSERT INTO calificaciones_salones (id_usuario, id_salon, puntuacion, resena)
      VALUES ($1, $2, $3, $4)
    `, [id_usuario, id_salon, puntuacion, resena || null]);

    // Recalcular media del salón
    await client.query(`
      UPDATE salones
      SET media_puntuacion = (
        SELECT AVG(puntuacion) FROM calificaciones_salones WHERE id_salon = $1
      )
      WHERE id = $1
    `, [id_salon]);

    // Premiar al usuario por calificar: +5 puntos
    await client.query(
      'UPDATE usuarios SET puntaje = puntaje + 5 WHERE id = $1',
      [id_usuario]
    );

    await client.query('COMMIT');
    res.status(201).json({ message: 'Calificación registrada. +5 puntos para vos 🎉' });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Error al registrar calificación' });
  } finally {
    client.release();
  }
});

module.exports = router;
