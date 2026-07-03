// ============================================================
// routes/reservas.js
// GET  /api/reservas              → todas las reservas
// GET  /api/reservas/usuario/:id  → reservas de un usuario
// POST /api/reservas              → crear reserva
// PUT  /api/reservas/:id/estado   → cambiar estado
// ============================================================

const router = require('express').Router();
const db     = require('../db');

// ── GET /api/reservas ─────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT
        r.id,
        r.id_usuario,
        r.id_salon,
        r.estado,
        r.fecha_hora_inicio,
        r.fecha_hora_fin,
        u.nombre        AS usuario_nombre,
        u.email         AS usuario_email,
        u.puntaje       AS usuario_puntaje,
        s.salon_nombre,
        s.piso,
        s.capacidad
      FROM reservas r
      JOIN usuarios u ON u.id = r.id_usuario
      JOIN salones  s ON s.id = r.id_salon
      ORDER BY r.fecha_hora_inicio DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener reservas' });
  }
});

// ── GET /api/reservas/usuario/:id ────────────────────────────
router.get('/usuario/:id', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT r.*, s.salon_nombre, s.piso
      FROM reservas r
      JOIN salones s ON s.id = r.id_salon
      WHERE r.id_usuario = $1
      ORDER BY r.fecha_hora_inicio DESC
    `, [req.params.id]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener reservas del usuario' });
  }
});

// ── POST /api/reservas ────────────────────────────────────────
// Valida que el usuario tenga puntaje suficiente para el salón.
// Valida que no haya superposición de horarios.
router.post('/', async (req, res) => {
  const { id_usuario, id_salon, fecha_hora_inicio, fecha_hora_fin } = req.body;

  if (!id_usuario || !id_salon || !fecha_hora_inicio || !fecha_hora_fin) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }

  const client = await db.connect();
  try {
    await client.query('BEGIN');

    // 1. Verificar que el usuario existe y tiene suficiente puntaje
    const { rows: [usuario] } = await client.query(
      'SELECT puntaje FROM usuarios WHERE id = $1', [id_usuario]
    );
    if (!usuario) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // 2. Verificar puntaje mínimo del salón
    const { rows: [salon] } = await client.query(
      'SELECT puntaje_minimo, estado FROM salones WHERE id = $1', [id_salon]
    );
    if (!salon) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Salón no encontrado' });
    }
    if (salon.estado !== 'disponible') {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'El salón no está disponible' });
    }
    if (usuario.puntaje < salon.puntaje_minimo) {
      await client.query('ROLLBACK');
      return res.status(403).json({
        error: `Tu puntaje (${usuario.puntaje}) es insuficiente para esta sala (mínimo ${salon.puntaje_minimo})`
      });
    }

    // 3. Verificar superposición de horarios
    const { rows: conflictos } = await client.query(`
      SELECT id FROM reservas
      WHERE id_salon = $1
        AND estado NOT IN ('cancelada', 'finalizada')
        AND (fecha_hora_inicio, fecha_hora_fin) OVERLAPS ($2::timestamp, $3::timestamp)
    `, [id_salon, fecha_hora_inicio, fecha_hora_fin]);

    if (conflictos.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'El horario solicitado ya está ocupado' });
    }

    // 4. Crear la reserva
    const { rows: [nueva] } = await client.query(`
      INSERT INTO reservas (id_usuario, id_salon, fecha_hora_inicio, fecha_hora_fin, estado)
      VALUES ($1, $2, $3, $4, 'pendiente')
      RETURNING id
    `, [id_usuario, id_salon, fecha_hora_inicio, fecha_hora_fin]);

    await client.query('COMMIT');
    res.status(201).json({ id: nueva.id, message: 'Reserva creada correctamente' });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Error al crear reserva' });
  } finally {
    client.release();
  }
});

// PUT /api/reservas/:id - actualizacion administrativa de reserva
router.put('/:id', async (req, res) => {
  const { id_usuario, id_salon, fecha_hora_inicio, fecha_hora_fin, estado = 'pendiente' } = req.body;
  const estadosValidos = ['pendiente', 'en curso', 'finalizada', 'cancelada'];

  if (!id_usuario || !id_salon || !fecha_hora_inicio || !fecha_hora_fin) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }
  if (!estadosValidos.includes(estado)) {
    return res.status(400).json({ error: 'Estado invalido' });
  }

  try {
    const { rows } = await db.query(`
      UPDATE reservas
      SET id_usuario = $1,
          id_salon = $2,
          fecha_hora_inicio = $3,
          fecha_hora_fin = $4,
          estado = $5
      WHERE id = $6
      RETURNING id
    `, [id_usuario, id_salon, fecha_hora_inicio, fecha_hora_fin, estado, req.params.id]);

    if (!rows.length) return res.status(404).json({ error: 'Reserva no encontrada' });
    res.json({ message: 'Reserva actualizada correctamente' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al actualizar reserva' });
  }
});

// ── PUT /api/reservas/:id/estado ─────────────────────────────
// Cambia el estado. Si se cancela, penaliza al usuario -10 puntos.
router.put('/:id/estado', async (req, res) => {
  const { estado } = req.body;
  const estadosValidos = ['pendiente', 'en curso', 'finalizada', 'cancelada'];

  if (!estadosValidos.includes(estado)) {
    return res.status(400).json({ error: 'Estado inválido' });
  }

  const client = await db.connect();
  try {
    await client.query('BEGIN');

    // Obtener reserva actual
    const { rows: [reserva] } = await client.query(
      'SELECT * FROM reservas WHERE id = $1', [req.params.id]
    );
    if (!reserva) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Reserva no encontrada' });
    }

    // Si se cancela → penalizar usuario -10 puntos
    if (estado === 'cancelada' && reserva.estado !== 'cancelada') {
      await client.query(
        'UPDATE usuarios SET puntaje = GREATEST(0, puntaje - 10) WHERE id = $1',
        [reserva.id_usuario]
      );
    }

    await client.query(
      'UPDATE reservas SET estado = $1 WHERE id = $2',
      [estado, req.params.id]
    );

    await client.query('COMMIT');
    res.json({ message: `Reserva actualizada a "${estado}"` });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Error al actualizar estado' });
  } finally {
    client.release();
  }
});

module.exports = router;
