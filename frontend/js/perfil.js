// ============================================================
// perfil.js — StudyRoom FIUBA
// Carga datos del usuario logueado, permite editar nombre y
// teléfono (los campos que admite la tabla usuarios).
// Valida y muestra el nivel de acceso según puntaje.
// ============================================================

// Usuario cargado desde sessionStorage o del backend
let usuarioActual = null;
// Copia original para poder cancelar edición
let datosOriginales = {};

// ── INICIALIZACIÓN ───────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async function () {
  await cargarPerfil();
  await cargarHistorial();
});

// ── CARGAR PERFIL ─────────────────────────────────────────────
async function cargarPerfil() {
  // En producción el id vendría de la sesión autenticada.
  // Para demo usamos sessionStorage; si no hay nada, id=1.
  const raw = sessionStorage.getItem('usuario');
  const idUsuario = raw ? JSON.parse(raw).id : 1;

  try {
    usuarioActual = await StudyRoomAPI.getUsuario(idUsuario);
    datosOriginales = { ...usuarioActual };
    renderPerfil(usuarioActual);
  } catch (err) {
    console.error('Error cargando perfil:', err);
    // Datos de demo si no hay backend
    usuarioActual = {
      id: 1, nombre: 'Valeria Huertas', usuario: 'vhuertas',
      email: 'v.huertas@fi.uba.ar', puntaje: 130,
      rol: 'usuario', num_telefono: '11-4521-3322'
    };
    datosOriginales = { ...usuarioActual };
    renderPerfil(usuarioActual);
  }
}

// ── RENDERIZAR DATOS EN LA UI ─────────────────────────────────
function renderPerfil(u) {
  // Avatar: iniciales del nombre
  const iniciales = u.nombre.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();
  const setId = id => document.getElementById(id);

  setId('p-avatar').textContent         = iniciales;
  setId('p-nombre').textContent         = u.nombre;
  setId('p-usuario').textContent        = '@' + u.usuario;
  setId('p-puntaje').textContent        = u.puntaje + ' pts';
  setId('p-rol').textContent            = u.rol === 'administrador' ? '🏛️ Administrador' : '🎓 Estudiante';
  setId('p-email').textContent          = u.email;
  setId('p-desde').textContent          = 'FIUBA 2026';   // sin fecha real en el schema

  // Barra de puntaje (máximo visual = 200 pts)
  const pct = Math.min((u.puntaje / 200) * 100, 100);
  setId('p-puntaje-bar').style.width = pct + '%';

  // Nivel de acceso
  const nivel = StudyRoomAPI.nivelAcceso(u.puntaje);
  const nivelEl = setId('p-nivel');
  nivelEl.textContent = nivel.label;
  nivelEl.className = 'perfil-nivel';
  if (u.puntaje >= 150)     nivelEl.classList.add('nivel-premium');
  else if (u.puntaje >= 80) nivelEl.classList.add('nivel-normal');
  else                       nivelEl.classList.add('nivel-restringido');

  // Campos del formulario
  setId('edit-nombre').value    = u.nombre || '';
  setId('edit-usuario').value   = u.usuario || '';
  setId('edit-email').value     = u.email || '';
  setId('edit-telefono').value  = u.num_telefono || '';

  // Topbar y sidebar
  const tAvatar = document.getElementById('topbar-avatar');
  const tNombre = document.getElementById('topbar-nombre');
  const sPoints = document.getElementById('sidebar-puntaje');
  if (tAvatar) tAvatar.textContent = iniciales;
  if (tNombre) tNombre.textContent = u.nombre.split(' ')[0];
  if (sPoints) sPoints.textContent = u.puntaje + ' pts';
}

// ── GUARDAR CAMBIOS ───────────────────────────────────────────
// Solo actualiza nombre y teléfono (los editables según el schema).
// El email y usuario son únicos y no deberían cambiar fácilmente.
async function guardarPerfil() {
  const nombre    = document.getElementById('edit-nombre').value.trim();
  const telefono  = document.getElementById('edit-telefono').value.trim();

  if (!nombre) {
    mostrarToast('El nombre no puede estar vacío', 'err');
    return;
  }

  try {
    // PUT /api/usuarios/:id — solo campos editables
    await StudyRoomAPI.actualizarUsuario(usuarioActual.id, {
      nombre,
      num_telefono: telefono || null,
    });

    // Actualizar objeto local y sessionStorage
    usuarioActual.nombre       = nombre;
    usuarioActual.num_telefono = telefono;
    datosOriginales = { ...usuarioActual };

    // Actualizar sessionStorage si existe
    const raw = sessionStorage.getItem('usuario');
    if (raw) {
      const u = JSON.parse(raw);
      u.nombre = nombre;
      sessionStorage.setItem('usuario', JSON.stringify(u));
    }

    renderPerfil(usuarioActual);

    // Mostrar mensaje de éxito
    const msg = document.getElementById('success-msg');
    msg.classList.add('show');
    setTimeout(() => msg.classList.remove('show'), 3000);

    mostrarToast('Perfil actualizado ✓', 'ok');

  } catch (err) {
    // Si no hay backend, actualizar solo en memoria (demo)
    usuarioActual.nombre       = nombre;
    usuarioActual.num_telefono = telefono;
    renderPerfil(usuarioActual);

    const msg = document.getElementById('success-msg');
    msg.classList.add('show');
    setTimeout(() => msg.classList.remove('show'), 3000);
    mostrarToast('Cambios guardados localmente (demo)', 'warn');
  }
}

// ── CANCELAR EDICIÓN ──────────────────────────────────────────
function cancelarEdicion() {
  document.getElementById('edit-nombre').value   = datosOriginales.nombre || '';
  document.getElementById('edit-telefono').value = datosOriginales.num_telefono || '';
  mostrarToast('Cambios descartados', 'warn');
}

// ── CAMBIAR CONTRASEÑA ────────────────────────────────────────
// Demo: solo valida que coincidan. En producción iría al backend
// con hash de la contraseña actual.
function cambiarPassword() {
  const actual   = document.getElementById('pass-actual').value;
  const nueva    = document.getElementById('pass-nueva').value;
  const repetir  = document.getElementById('pass-repetir').value;
  const errEl    = document.getElementById('pass-error');
  const okEl     = document.getElementById('pass-ok');

  errEl.style.display = 'none';
  okEl.style.display  = 'none';

  if (!actual || !nueva || !repetir) {
    errEl.textContent = '⚠ Completá todos los campos.';
    errEl.style.display = 'block';
    return;
  }

  if (nueva.length < 6) {
    errEl.textContent = '⚠ La contraseña debe tener al menos 6 caracteres.';
    errEl.style.display = 'block';
    return;
  }

  if (nueva !== repetir) {
    errEl.textContent = '⚠ Las contraseñas no coinciden.';
    errEl.style.display = 'block';
    return;
  }

  // En producción: PUT /api/usuarios/:id/password
  okEl.style.display = 'block';
  document.getElementById('pass-actual').value  = '';
  document.getElementById('pass-nueva').value   = '';
  document.getElementById('pass-repetir').value = '';
  mostrarToast('Contraseña actualizada ✓', 'ok');
}

// ── HISTORIAL DE RESERVAS ─────────────────────────────────────
async function cargarHistorial() {
  const container = document.getElementById('historial-perfil');
  const idUsuario = usuarioActual?.id || 1;

  try {
    const reservas = await StudyRoomAPI.getReservasUsuario(idUsuario);

    if (!reservas.length) {
      container.innerHTML = `<div style="color:var(--text-muted);text-align:center;padding:1.5rem;font-size:13px;">No tenés reservas registradas todavía.</div>`;
      return;
    }

    // Mostrar las últimas 5
    const ultimas = reservas.slice(0, 5);
    container.innerHTML = '';

    ultimas.forEach(r => {
      const fecha = new Date(r.fecha_hora_inicio).toLocaleDateString('es-AR', {
        day: '2-digit', month: '2-digit', year: 'numeric'
      });
      const horaI = new Date(r.fecha_hora_inicio).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
      const horaF = new Date(r.fecha_hora_fin).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

      // Badge por estado
      const badgeClass = {
        'pendiente': 'badge-busy',
        'en curso':  'badge-celeste',
        'finalizada':'badge-ok',
        'cancelada': 'badge-maint',
      }[r.estado] || 'badge-ok';

      const div = document.createElement('div');
      div.className = 'reserva-item';
      div.innerHTML = `
        <div>
          <div class="reserva-sala">${r.salon_nombre || 'Sala #' + r.id_salon}</div>
          <div class="reserva-fecha">${fecha} · ${horaI}–${horaF}</div>
        </div>
        <span class="badge ${badgeClass}">${r.estado}</span>
      `;
      container.appendChild(div);
    });

    if (reservas.length > 5) {
      const link = document.createElement('a');
      link.href = 'confirmacion.html';
      link.style.cssText = 'display:block;text-align:center;padding:0.75rem;font-size:12px;color:var(--azul);text-decoration:none;border-top:1px solid var(--border);margin-top:4px;';
      link.textContent = `Ver todas (${reservas.length}) →`;
      container.appendChild(link);
    }

  } catch (err) {
    container.innerHTML = `<div style="color:var(--text-muted);text-align:center;padding:1.5rem;font-size:13px;">No se pudieron cargar las reservas.</div>`;
  }
}

// ── TOAST ─────────────────────────────────────────────────────
function mostrarToast(mensaje, tipo = 'ok') {
  const toast = document.getElementById('toast');
  toast.className = 'toast toast-' + tipo;
  toast.textContent = mensaje;
  void toast.offsetWidth;
  toast.classList.add('toast-show');
  setTimeout(() => toast.classList.remove('toast-show'), 2500);
}
