-- ============================================================
-- StudyRoom FIUBA — seed.sql
-- Datos de prueba para desarrollo y demo
-- ============================================================

-- ── USUARIOS ─────────────────────────────────────────────────
INSERT INTO usuarios (usuario, nombre, rol, puntaje, email, num_telefono) VALUES
('vhuertas',    'Valeria Huertas',   'usuario',        130, 'v.huertas@fi.uba.ar',    '11-4521-3322'),
('mrodriguez',  'Marcos Rodríguez',  'usuario',        100, 'm.rodriguez@fi.uba.ar',  '11-4588-9911'),
('lperez',      'Lucía Pérez',       'usuario',         95, 'l.perez@fi.uba.ar',      NULL),
('jmartinez',   'Juan Martínez',     'usuario',        160, 'j.martinez@fi.uba.ar',   '11-4533-1122'),
('akovacs',     'Ana Kovacs',        'usuario',         60, 'a.kovacs@fi.uba.ar',     '11-4599-8800'),
('pgomez',      'Pedro Gómez',       'usuario',         75, 'p.gomez@fi.uba.ar',      NULL),
('admin',       'Admin FIUBA',       'administrador',  100, 'admin@fi.uba.ar',         '11-4001-0000');

-- ── SALONES ──────────────────────────────────────────────────
INSERT INTO salones (salon_nombre, tipo, piso, capacidad, estado) VALUES
('Sala A-201',            'sala grupal',  2,  8,  'disponible'),
('Lab Grupal B-104',      'laboratorio',  1, 12,  'disponible'),
('Sala Silenciosa C-305', 'silenciosa',   3,  6,  'disponible'),
('Sala E-110',            'sala grupal',  1, 10,  'ocupado'),
('Sala D-002',            'reuniones',    0,  8,  'disponible'),
('Sala F-201',            'laboratorio',  2, 14,  'mantenimiento'),
('Sala VIP G-401',        'sala grupal',  4,  6,  'disponible');

-- ── EQUIPAMIENTO ─────────────────────────────────────────────
-- Sala A-201 (id=1)
INSERT INTO equipamiento (id_salon, objeto, funciona) VALUES
(1, 'Proyector',   TRUE),
(1, 'WiFi',        TRUE),
(1, 'Pizarrón',    TRUE);

-- Lab Grupal B-104 (id=2)
INSERT INTO equipamiento (id_salon, objeto, funciona) VALUES
(2, 'Pizarrón',        TRUE),
(2, 'WiFi',            TRUE),
(2, 'Mesas grupales',  TRUE),
(2, 'PCs',             TRUE);

-- Sala Silenciosa C-305 (id=3)
INSERT INTO equipamiento (id_salon, objeto, funciona) VALUES
(3, 'WiFi',  TRUE),
(3, 'PCs',   TRUE);

-- Sala E-110 (id=4)
INSERT INTO equipamiento (id_salon, objeto, funciona) VALUES
(4, 'PCs',   TRUE),
(4, 'WiFi',  TRUE);

-- Sala D-002 (id=5)
INSERT INTO equipamiento (id_salon, objeto, funciona) VALUES
(5, 'Pantalla',          TRUE),
(5, 'WiFi',              TRUE),
(5, 'Sillas confort',    TRUE),
(5, 'Proyector',         FALSE);   -- roto → baja puntaje del último usuario

-- Sala F-201 (id=6)
INSERT INTO equipamiento (id_salon, objeto, funciona) VALUES
(6, 'Proyector',  TRUE),
(6, 'PCs',        TRUE),
(6, 'WiFi',       TRUE);

-- Sala VIP G-401 (id=7)
INSERT INTO equipamiento (id_salon, objeto, funciona) VALUES
(7, 'Proyector',        TRUE),
(7, 'WiFi',             TRUE),
(7, 'Pizarrón digital', TRUE),
(7, 'Aire acondicionado', TRUE);

-- ── RESERVAS ─────────────────────────────────────────────────
INSERT INTO reservas (id_usuario, id_salon, fecha_hora_inicio, fecha_hora_fin, estado) VALUES
(1, 2, '2026-06-19 14:00', '2026-06-19 16:00', 'en curso'),
(2, 1, '2026-06-19 10:00', '2026-06-19 12:00', 'finalizada'),
(3, 3, '2026-06-19 08:00', '2026-06-19 10:00', 'finalizada'),
(4, 4, '2026-06-19 14:00', '2026-06-19 16:00', 'en curso'),
(5, 5, '2026-06-20 16:00', '2026-06-20 18:00', 'pendiente'),
(1, 3, '2026-06-21 12:00', '2026-06-21 14:00', 'pendiente');

-- ── CALIFICACIONES ───────────────────────────────────────────
INSERT INTO calificaciones_salones (id_usuario, id_salon, puntuacion, resena) VALUES
(2, 1, 5, 'Excelente sala, proyector funcionando perfecto.'),
(3, 1, 4, 'Muy buena, un poco de ruido del pasillo.'),
(1, 2, 5, 'Ideal para trabajar en grupo, muchas PCs.'),
(4, 3, 4, 'Tranquila, perfecta para estudiar solo.'),
(2, 3, 3, 'Bien pero sin climatización en verano.');

-- ── Actualizar media_puntuacion con los datos de las calificaciones ──
UPDATE salones SET media_puntuacion = (
    SELECT COALESCE(AVG(puntuacion), 0)
    FROM calificaciones_salones
    WHERE id_salon = salones.id
);
