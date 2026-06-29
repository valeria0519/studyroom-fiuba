// ============================================================
// api.js — StudyRoom FIUBA
// Módulo centralizado de llamadas fetch al backend.
// Todos los demás JS lo usan: const API = window.StudyRoomAPI
// ============================================================

const API_URL = 'http://localhost:3000/api';

const StudyRoomAPI = {

  // ── SALONES ────────────────────────────────────────────────

  async getSalones() {
    const res = await fetch(`${API_URL}/salones`);
    if (!res.ok) throw new Error('Error al obtener salones');
    return res.json();
  },

  async getSalon(id) {
    const res = await fetch(`${API_URL}/salones/${id}`);
    if (!res.ok) throw new Error('Salón no encontrado');
    return res.json();
  },

  async cambiarEstadoSalon(id, estado) {
    const res = await fetch(`${API_URL}/salones/${id}/estado`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado })
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Error al cambiar estado');
    return json;
  },

  async crearSalon(data) {
    const res = await fetch(`${API_URL}/salones`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async editarSalon(id, data) {
    const res = await fetch(`${API_URL}/salones/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async eliminarSalon(id) {
    const res = await fetch(`${API_URL}/salones/${id}`, { method: 'DELETE' });
    return res.json();
  },

  // ── RESERVAS ───────────────────────────────────────────────

  async getReservas() {
    const res = await fetch(`${API_URL}/reservas`);
    if (!res.ok) throw new Error('Error al obtener reservas');
    return res.json();
  },

  async getReservasUsuario(idUsuario) {
    const res = await fetch(`${API_URL}/reservas/usuario/${idUsuario}`);
    if (!res.ok) throw new Error('Error al obtener reservas del usuario');
    return res.json();
  },

  async crearReserva(data) {
    const res = await fetch(`${API_URL}/reservas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Error al crear reserva');
    return json;
  },

  async cambiarEstadoReserva(id, estado) {
    const res = await fetch(`${API_URL}/reservas/${id}/estado`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado })
    });
    return res.json();
  },

  // ── USUARIOS ───────────────────────────────────────────────

  async getUsuarios() {
    const res = await fetch(`${API_URL}/usuarios`);
    if (!res.ok) throw new Error('Error al obtener usuarios');
    return res.json();
  },

  async ajustarPuntaje(idUsuario, delta) {
    const res = await fetch(`${API_URL}/usuarios/${idUsuario}/puntaje`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delta })
    });
    return res.json();
  },

  // ── EQUIPAMIENTO ───────────────────────────────────────────

  async reportarRoto(idEquipo) {
    const res = await fetch(`${API_URL}/equipamiento/${idEquipo}/roto`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' }
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Error al reportar');
    return json;
  },

  // ── RANKING ────────────────────────────────────────────────

  async getRankingSalones() {
    const res = await fetch(`${API_URL}/ranking/salones`);
    if (!res.ok) throw new Error('Error al obtener ranking de salones');
    return res.json();
  },

  async getRankingUsuarios() {
    const res = await fetch(`${API_URL}/ranking/usuarios`);
    if (!res.ok) throw new Error('Error al obtener ranking de usuarios');
    return res.json();
  },

  async calificarSalon(data) {
    const res = await fetch(`${API_URL}/ranking/calificar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Error al calificar');
    return json;
  },

  // ── HELPERS ────────────────────────────────────────────────

  // Devuelve el nivel de acceso según puntaje
  nivelAcceso(puntaje) {
    if (puntaje >= 150) return { label: 'PREMIUM', color: 'var(--celeste-l)' };
    if (puntaje >= 80)  return { label: 'NORMAL',  color: 'var(--naranja-l)' };
    return                     { label: 'RESTRINGIDO', color: 'var(--error-l)' };
  },

  // Obtiene usuario logueado del sessionStorage
  usuarioActual() {
    const raw = sessionStorage.getItem('usuario');
    return raw ? JSON.parse(raw) : null;
  }
};

window.StudyRoomAPI = StudyRoomAPI;

// Métodos adicionales para perfil
StudyRoomAPI.getUsuario = async function(id) {
  const res = await fetch(`${API_URL}/usuarios/${id}`);
  if (!res.ok) throw new Error('Error al obtener usuario');
  return res.json();
};

StudyRoomAPI.actualizarUsuario = async function(id, data) {
  const res = await fetch(`${API_URL}/usuarios/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Error al actualizar');
  return json;
};
