const router = require('express').Router();
const db = require('../db');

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

router.get('/:id', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, usuario, nombre, rol, puntaje, email, num_telefono FROM usuarios WHERE id = $1',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener usuario' });
  }
});

router.post('/', async (req, res) => {
  const { usuario, nombre, email, rol = 'usuario', num_telefono } = req.body;
  if (!usuario || !nombre || !email) {
    return res.status(400).json({ error: 'usuario, nombre y email son obligatorios' });
  }

  try {
    const { rows } = await db.query(`
      INSERT INTO usuarios (usuario, nombre, email, rol, num_telefono)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id
    `, [usuario, nombre, email, rol, num_telefono || null]);
    res.status(201).json({ id: rows[0].id });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Usuario o email ya existe' });
    res.status(500).json({ error: 'Error al crear usuario' });
  }
});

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
    if (!rows.length) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json({ puntaje_nuevo: rows[0].puntaje });
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar puntaje' });
  }
});

router.put('/:id', async (req, res) => {
  const { usuario, nombre, email, rol, puntaje, num_telefono } = req.body;
  if (!nombre) return res.status(400).json({ error: 'El nombre es obligatorio' });

  try {
    const { rows } = await db.query(`
      UPDATE usuarios
      SET usuario = COALESCE($1, usuario),
          nombre = $2,
          email = COALESCE($3, email),
          rol = COALESCE($4, rol),
          puntaje = COALESCE($5, puntaje),
          num_telefono = $6
      WHERE id = $7
      RETURNING id, usuario, nombre, email, rol, puntaje, num_telefono
    `, [usuario || null, nombre, email || null, rol || null, puntaje ?? null, num_telefono || null, req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Usuario o email ya existe' });
    res.status(500).json({ error: 'Error al actualizar usuario' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { rows } = await db.query('DELETE FROM usuarios WHERE id = $1 RETURNING id', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json({ message: 'Usuario eliminado' });
  } catch (err) {
    if (err.code === '23503') {
      return res.status(409).json({ error: 'No se puede eliminar un usuario con reservas asociadas' });
    }
    res.status(500).json({ error: 'Error al eliminar usuario' });
  }
});

module.exports = router;
