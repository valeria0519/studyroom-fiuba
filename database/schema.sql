-- ============================================================
-- StudyRoom FIUBA — schema.sql
-- Versión adaptada al pedido del profesor:
--   • Equipamiento por sala (proyector, pizarrón, etc.)
--   • Ranking de aulas (media_puntuacion)
--   • Ranking de usuarios por puntaje
--   • Acceso a salas según nivel de puntaje del usuario
-- ============================================================

CREATE TABLE usuarios (
    id            SERIAL PRIMARY KEY,
    usuario       VARCHAR(50)  UNIQUE NOT NULL,
    nombre        VARCHAR(100) NOT NULL,
    rol           VARCHAR(20)  NOT NULL
                      CHECK (rol IN ('usuario', 'administrador')),
    puntaje       INT          DEFAULT 100,   -- baja si rompe algo / cancela tarde
    email         VARCHAR(150) UNIQUE NOT NULL,
    num_telefono  VARCHAR(20)
);

-- Nivel de acceso derivado del puntaje (para consultas):
--   puntaje >= 150 → acceso a todas las salas (PREMIUM)
--   puntaje >= 80  → acceso a salas estándar  (NORMAL)
--   puntaje <  80  → solo salas básicas        (RESTRINGIDO)

CREATE TABLE salones (
    id              SERIAL PRIMARY KEY,
    salon_nombre    VARCHAR(100) NOT NULL,
    tipo            VARCHAR(50)  NOT NULL,
    piso            INT          NOT NULL,
    media_puntuacion DECIMAL     DEFAULT 0.00,
    capacidad       INT          NOT NULL,
    estado          VARCHAR(20)  NOT NULL
                        CHECK (estado IN ('disponible', 'ocupado', 'mantenimiento'))
    -- El estado 'mantenimiento' reemplaza a cualquier tabla separada de mantenimientos.
    -- El admin cambia el estado directamente desde el panel de salas.
);

CREATE TABLE reservas (
    id                 SERIAL PRIMARY KEY,
    id_usuario         INT NOT NULL REFERENCES usuarios(id),
    id_salon           INT NOT NULL REFERENCES salones(id),
    fecha_hora_inicio  TIMESTAMP NOT NULL,
    fecha_hora_fin     TIMESTAMP NOT NULL,
    estado             VARCHAR(20) NOT NULL
                           CHECK (estado IN ('pendiente', 'en curso', 'finalizada', 'cancelada'))
);

CREATE TABLE calificaciones_salones (
    id          SERIAL PRIMARY KEY,
    id_usuario  INT NOT NULL REFERENCES usuarios(id),
    id_salon    INT NOT NULL REFERENCES salones(id),
    puntuacion  INT NOT NULL
                    CHECK (puntuacion BETWEEN 1 AND 5),
    resena      TEXT,
    fecha       TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE equipamiento (
    id        SERIAL PRIMARY KEY,
    id_salon  INT REFERENCES salones(id) ON DELETE CASCADE,
    objeto    VARCHAR(100) NOT NULL,  -- 'proyector', 'pizarrón', 'PCs', 'WiFi', etc.
    funciona  BOOLEAN DEFAULT TRUE    -- FALSE si fue reportado como roto
);

-- ── ÍNDICES útiles para las consultas de ranking ─────────────
CREATE INDEX idx_reservas_usuario ON reservas(id_usuario);
CREATE INDEX idx_reservas_salon   ON reservas(id_salon);
CREATE INDEX idx_usuarios_puntaje ON usuarios(puntaje DESC);
CREATE INDEX idx_salones_ranking  ON salones(media_puntuacion DESC);
