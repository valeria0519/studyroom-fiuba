// ============================================================
// admin.js — StudyRoom FIUBA
// Panel de admin con fetch() real al backend.
// Incluye tabs de Reservas, Salas, Rankings y Usuarios.
// ============================================================

let tabActual = 'reservas';

// ── INICIALIZACIÓN ───────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async function () {
  await Promise.all([
    cargarReservas(),
    cargarSalas(),
    cargarRankingSalones(),
    cargarRankingUsuarios(),
    cargarUsuarios(),
  ]);
});

// ── TABS ─────────────────────────────────────────────────────
function showTab(tab) {
  tabActual = tab;
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active-tab-content'));
  document.querySelectorAll('.sidebar-item').forEach(el => el.classList.remove('si-active'));

  const tabEl = document.getElementById('tab-' + tab);
  const sbEl  = document.getElementById('sb-' + tab);
  if (tabEl) tabEl.classList.add('active-tab-content');
  if (sbEl)  sbEl.classList.add('si-active');

  const titulos = {
    reservas:       { title: 'Reservas',          sub: 'Gestión de reservas activas'    },
    salas:          { title: 'Salas',              sub: 'Estado y configuración'         },
    ranking_salas:  { title: 'Ranking de Aulas',   sub: 'Ordenadas por calificación'     },
    ranking_users:  { title: 'Ranking de Usuarios',sub: 'Ordenados por puntaje'          },
    usuarios:       { title: 'Usuarios',           sub: 'Gestión de cuentas'             },
  };  const info = titulos[tab] || { title: tab, sub: '' };
  document.getElementById('admin-page-title').textContent = info.title;
  document.getElementById('admin-page-sub').textContent   = info.sub;

  const btn = document.getElementById('btn-accion-principal');
  const acciones = {
    reservas:  { texto: '+ Nueva reserva', accion: "abrirModal('reserva')" },
    salas:     { texto: '+ Nueva sala',    accion: "abrirModal('sala')"    },
  };
  const acc = acciones[tab] || { texto: '', accion: '' };
  btn.textContent = acc.texto;
  btn.setAttribute('onclick', acc.accion || '');
  btn.style.display = acc.texto ? 'inline-flex' : 'none';
}

// ── CARGAR RESERVAS ───────────────────────────────────────────
async function cargarReservas() {
  try {
    const reservas = await StudyRoomAPI.getReservas();
    renderReservas(reservas);
    document.getElementById('as-reservas').textContent  =
      reservas.filter(r => r.estado !== 'cancelada' && r.estado !== 'finalizada').length;
    document.getElementById('as-pendientes').textContent =
      reservas.filter(r => r.estado === 'pendiente').length;
  } catch (err) {
    console.error('Error cargando reservas:', err);
  }
}

function renderReservas(reservas) {
  const tbody = document.getElementById('tbody-reservas');
  tbody.innerHTML = '';
  if (!reservas.length) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:var(--gris-d);padding:2rem;">Sin reservas</td></tr>`;
    return;
  }
  reservas.forEach(function (res) {
    const badgeClass = { pendiente:'badge-busy', 'en curso':'badge-ok', finalizada:'badge-maint', cancelada:'badge-maint' }[res.estado] || 'badge-ok';
    const fecha = new Date(res.fecha_hora_inicio).toLocaleDateString('es-AR');
    const horaI = new Date(res.fecha_hora_inicio).toLocaleTimeString('es-AR', { hour:'2-digit', minute:'2-digit' });
    const horaF = new Date(res.fecha_hora_fin).toLocaleTimeString('es-AR', { hour:'2-digit', minute:'2-digit' });
    let acciones = '';
    if (res.estado === 'pendiente') {
      acciones = `
        <div class="action-group">
          <button class="action-btn approve" onclick="cambiarEstado(${res.id},'en curso')">Confirmar</button>
          <button class="action-btn danger"  onclick="cambiarEstado(${res.id},'cancelada')">Cancelar</button>
        </div>`;
    } else if (res.estado === 'en curso') {
      acciones = `<button class="action-btn" onclick="cambiarEstado(${res.id},'finalizada')">Finalizar</button>`;
    } else {
      acciones = `<span style="color:var(--gris-d);font-size:11px;">—</span>`;
    }
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="mono">#${res.id}</td>
      <td class="bold">${res.usuario_nombre}</td>
      <td class="mono">${res.salon_nombre}</td>
      <td class="mono">${fecha}</td>
      <td class="mono">${horaI}–${horaF}</td>
      <td>${res.usuario_puntaje ?? '—'} pts</td>
      <td><span class="badge ${badgeClass}">${res.estado}</span></td>
      <td>${acciones}</td>
    `;
    tbody.appendChild(tr);
  });
}

async function cambiarEstado(id, estado) {
  try {
    await StudyRoomAPI.cambiarEstadoReserva(id, estado);
    mostrarToast(`Reserva #${id} → ${estado}`, 'ok');
    await cargarReservas();
  } catch (err) {
    mostrarToast('Error: ' + err.message, 'err');
  }
}

// ── CARGAR SALAS ──────────────────────────────────────────────
async function cargarSalas() {
  try {
    const salas = await StudyRoomAPI.getSalones();
    renderSalas(salas);
    document.getElementById('as-salas').textContent = salas.length;
    document.getElementById('as-mant').textContent  = salas.filter(s => s.estado === 'mantenimiento').length;
  } catch (err) {
    console.error('Error cargando salas:', err);
  }
}

function renderSalas(salas) {
  const tbody = document.getElementById('tbody-salas');
  tbody.innerHTML = '';
  salas.forEach(function (sala) {
    const badgeClass = { disponible:'badge-ok', ocupado:'badge-busy', mantenimiento:'badge-maint' }[sala.estado] || 'badge-ok';
    const equips = Array.isArray(sala.equipamiento)
      ? sala.equipamiento.map(e => `<span class="chip${e.funciona ? '' : ' chip-roto'}">${e.objeto}</span>`).join('')
      : '—';

    // Botones para cambiar el estado del aula (los 3 estados posibles del schema)
    const otrosEstados = ['disponible', 'ocupado', 'mantenimiento'].filter(e => e !== sala.estado);
    const btnEstados = otrosEstados.map(e => {
      const cls = e === 'mantenimiento' ? 'danger' : e === 'disponible' ? 'approve' : '';
      const label = { disponible: '✓ Disponible', ocupado: '⏳ Ocupado', mantenimiento: '🔧 Mantenimiento' }[e];
      return `<button class="action-btn ${cls}" onclick="cambiarEstadoSala(${sala.id},'${e}')">${label}</button>`;
    }).join('');

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="bold">${sala.salon_nombre}</td>
      <td>${sala.tipo}</td>
      <td>Piso ${sala.piso}</td>
      <td>${sala.capacidad}</td>
      <td style="font-size:11px;">${equips || '—'}</td>
      <td><span class="badge ${badgeClass}">${sala.estado}</span></td>
      <td>
        <div class="action-group">
          ${btnEstados}
          <button class="action-btn danger" onclick="eliminarSalaAPI(${sala.id})" style="margin-left:4px;">🗑</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

async function eliminarSalaAPI(id) {
  if (!confirm('¿Eliminar esta sala? Esta acción no se puede deshacer.')) return;
  try {
    await StudyRoomAPI.eliminarSalon(id);
    mostrarToast('Sala eliminada', 'warn');
    await cargarSalas();
  } catch (err) {
    mostrarToast('Error al eliminar', 'err');
  }
}

// Cambia el estado de un salón directamente (disponible / ocupado / mantenimiento)
async function cambiarEstadoSala(id, nuevoEstado) {
  try {
    await StudyRoomAPI.cambiarEstadoSalon(id, nuevoEstado);
    const labels = { disponible: 'disponible ✓', ocupado: 'ocupado ⏳', mantenimiento: 'en mantenimiento 🔧' };
    mostrarToast(`Sala marcada como ${labels[nuevoEstado]}`, 'ok');
    await cargarSalas();
  } catch (err) {
    mostrarToast('Error al cambiar estado', 'err');
  }
}

// ── RANKING DE SALONES ────────────────────────────────────────
async function cargarRankingSalones() {
  try {
    const ranking = await StudyRoomAPI.getRankingSalones();
    const tbody   = document.getElementById('tbody-ranking-salas');
    if (!tbody) return;
    tbody.innerHTML = '';
    ranking.forEach(function (s, i) {
      const media     = parseFloat(s.media_puntuacion) || 0;
      const estrellas = '★'.repeat(Math.round(media)) + '☆'.repeat(5 - Math.round(media));
      const badgeEstado = { disponible:'badge-ok', ocupado:'badge-busy', mantenimiento:'badge-maint' }[s.estado] || 'badge-ok';
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="bold">${i + 1}°</td>
        <td class="bold">${s.salon_nombre}</td>
        <td style="color:var(--naranja);letter-spacing:2px;">${estrellas}</td>
        <td>${media > 0 ? media.toFixed(1) : '—'}</td>
        <td>${s.total_calificaciones}</td>
        <td>${s.total_reservas}</td>
        <td><span class="badge ${badgeEstado}">${s.estado}</span></td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error('Error cargando ranking de salones:', err);
  }
}

// ── RANKING DE USUARIOS ───────────────────────────────────────
async function cargarRankingUsuarios() {
  try {
    const ranking = await StudyRoomAPI.getRankingUsuarios();
    const tbody   = document.getElementById('tbody-ranking-users');
    if (!tbody) return;
    tbody.innerHTML = '';
    ranking.forEach(function (u, i) {
      const nivelInfo = StudyRoomAPI.nivelAcceso(u.puntaje);
      const medalColors = ['#FFD700', '#C0C0C0', '#CD7F32'];
      const medal = i < 3 ? `<span style="color:${medalColors[i]};">●</span> ` : '';
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="bold">${medal}${i + 1}°</td>
        <td class="bold">${u.nombre}</td>
        <td class="mono">${u.usuario}</td>
        <td style="color:var(--celeste-l);font-weight:700;">${u.puntaje}</td>
        <td><span class="badge" style="background:color-mix(in srgb, ${nivelInfo.color} 20%, transparent);color:${nivelInfo.color};">${nivelInfo.label}</span></td>
        <td>${u.total_reservas}</td>
        <td>
          <div class="action-group">
            <button class="action-btn approve" onclick="ajustarPuntaje(${u.id}, 20)">+20</button>
            <button class="action-btn danger"  onclick="ajustarPuntaje(${u.id}, -20)">-20</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error('Error cargando ranking de usuarios:', err);
  }
}

async function ajustarPuntaje(idUsuario, delta) {
  const accion = delta > 0 ? `sumar ${delta}` : `restar ${Math.abs(delta)}`;
  if (!confirm(`¿${accion} puntos a este usuario?`)) return;
  try {
    const res = await StudyRoomAPI.ajustarPuntaje(idUsuario, delta);
    mostrarToast(`Nuevo puntaje: ${res.puntaje_nuevo}`, 'ok');
    await cargarRankingUsuarios();
  } catch (err) {
    mostrarToast('Error al ajustar puntaje', 'err');
  }
}

// ── CARGAR USUARIOS ───────────────────────────────────────────
async function cargarUsuarios() {
  try {
    const usuarios = await StudyRoomAPI.getUsuarios();
    renderUsuarios(usuarios);
  } catch (err) {
    console.error('Error cargando usuarios:', err);
  }
}

function renderUsuarios(usuarios) {
  const tbody = document.getElementById('tbody-usuarios');
  if (!tbody) return;
  tbody.innerHTML = '';
  usuarios.forEach(function (u) {
    const rolBadge = u.rol === 'administrador'
      ? `<span class="badge badge-busy">admin</span>`
      : `<span class="badge badge-ok">usuario</span>`;
    const nivel = StudyRoomAPI.nivelAcceso(u.puntaje);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="bold">${u.nombre}</td>
      <td class="mono">${u.email}</td>
      <td>${rolBadge}</td>
      <td style="color:${nivel.color};font-weight:700;">${u.puntaje} pts</td>
      <td><span style="color:${nivel.color};font-size:11px;">${nivel.label}</span></td>
    `;
    tbody.appendChild(tr);
  });
}

// ── FILTRAR RESERVAS ──────────────────────────────────────────
function filtrarReservas() {
  const estado = document.getElementById('filtro-estado-res').value;
  StudyRoomAPI.getReservas().then(reservas => {
    const filtradas = estado === 'todos' ? reservas : reservas.filter(r => r.estado === estado);
    renderReservas(filtradas);
  });
}

// ── MODAL ─────────────────────────────────────────────────────
function abrirModal(tipo, data = null) {
  const overlay = document.getElementById('modal-overlay');
  const title   = document.getElementById('modal-title');
  const body    = document.getElementById('modal-body');

  if (tipo === 'sala') {
    title.textContent = data ? 'Editar sala' : 'Nueva sala';
    body.innerHTML = `
      <div class="modal-form-group">
        <label class="modal-label">Nombre de la sala</label>
        <input class="modal-input" id="m-nombre" type="text" placeholder="Ej: Sala G-301" value="${data?.salon_nombre || ''}">
      </div>
      <div class="modal-form-group">
        <label class="modal-label">Tipo</label>
        <select class="modal-input" id="m-tipo">
          <option value="sala grupal">Sala grupal</option>
          <option value="laboratorio">Laboratorio</option>
          <option value="silenciosa">Silenciosa</option>
          <option value="reuniones">Reuniones</option>
        </select>
      </div>
      <div class="modal-form-group">
        <label class="modal-label">Piso</label>
        <input class="modal-input" id="m-piso" type="number" min="0" max="20" value="${data?.piso ?? ''}">
      </div>
      <div class="modal-form-group">
        <label class="modal-label">Capacidad</label>
        <input class="modal-input" id="m-cap" type="number" min="1" max="100" value="${data?.capacidad || ''}">
      </div>
      <div class="modal-form-group">
        <label class="modal-label">Estado inicial</label>
        <select class="modal-input" id="m-estado">
          <option value="disponible">Disponible</option>
          <option value="ocupado">Ocupado</option>
          <option value="mantenimiento">En mantenimiento</option>
        </select>
      </div>
      <div class="modal-form-group">
        <label class="modal-label">Equipamiento (separado por comas)</label>
        <input class="modal-input" id="m-equip" type="text" placeholder="Proyector, WiFi, Pizarrón">
      </div>
      <div class="modal-footer">
        <button class="btn-outline" onclick="cerrarModal()">Cancelar</button>
        <button class="btn-primary" onclick="guardarSalaAPI()">Crear sala</button>
      </div>
    `;
  }

  overlay.classList.add('modal-open');
}

function cerrarModal() {
  document.getElementById('modal-overlay').classList.remove('modal-open');
}

async function guardarSalaAPI() {
  const nombre       = document.getElementById('m-nombre').value.trim();
  const tipo         = document.getElementById('m-tipo').value;
  const piso         = parseInt(document.getElementById('m-piso').value);
  const capacidad    = parseInt(document.getElementById('m-cap').value);
  const estado       = document.getElementById('m-estado').value;
  const equipStr     = document.getElementById('m-equip').value;
  const equipamiento = equipStr ? equipStr.split(',').map(e => e.trim()).filter(Boolean) : [];

  if (!nombre || !tipo || isNaN(piso) || !capacidad) {
    mostrarToast('Completá todos los campos', 'err');
    return;
  }

  try {
    await StudyRoomAPI.crearSalon({ salon_nombre: nombre, tipo, piso, capacidad, estado, equipamiento });
    mostrarToast('Sala creada correctamente', 'ok');
    cerrarModal();
    await cargarSalas();
  } catch (err) {
    mostrarToast('Error al crear sala', 'err');
  }
}

// ── TOAST ─────────────────────────────────────────────────────
function mostrarToast(mensaje, tipo = 'ok') {
  const toast = document.getElementById('toast');
  toast.className = 'toast toast-' + tipo;
  toast.textContent = mensaje;
  void toast.offsetWidth;
  toast.classList.add('toast-show');
  setTimeout(function () { toast.classList.remove('toast-show'); }, 2500);
}

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') cerrarModal();
});
