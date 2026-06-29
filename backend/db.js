// ============================================================
// db.js — Pool de conexión a PostgreSQL
// Se reutiliza en todas las rutas con require('../db')
// ============================================================

const { Pool } = require('pg');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  user:     process.env.DB_USER     || 'studyroom',
  password: process.env.DB_PASSWORD || 'studyroom123',
  database: process.env.DB_NAME     || 'studyroom',
});

// Función helper: ejecuta una query y devuelve las filas
// Uso: const { rows } = await db.query('SELECT ...', [params])
module.exports = pool;
