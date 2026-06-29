// ============================================================
// salas.js — StudyRoom FIUBA
// Carga salones desde GET /api/salones con fetch() real.
// Muestra equipamiento, ranking de estrellas y nivel de acceso.
// ============================================================

// ── ESTADO GLOBAL ────────────────────────────────────────────
let SALAS = [];

// ── INICIALIZACIÓN ───────────────────────────────────────────
document.addEventListener("DOMContentLoaded", async function () {
  setFechaHoy();
  await cargarSalones();
  registrarFiltros();
  mostrarPuntajeUsuario();
});

// ── CARGAR SALONES DESDE EL BACKEND ──────────────────────────
async function cargarSalones() {
  try {
    SALAS = await StudyRoomAPI.getSalones();
    actualizarStats(SALAS);
    renderSalas(SALAS);
  } catch (err) {
    console.error(err);
    document.getElementById("rooms-grid").innerHTML = `
      <div class="server-error">
        ⚠ No se pudo conectar al servidor. ¿Está corriendo el backend?
      </div>
    `;
  }
}

// ── FECHA DE HOY ──────────────────────────────────────────────
function setFechaHoy() {
  const hoy = new Date();

  const fechaTexto = hoy.toLocaleDateString("es-AR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  document.getElementById("fecha-label").textContent =
    "Hoy · " + capitalizar(fechaTexto);

  const yyyy = hoy.getFullYear();
  const mm = String(hoy.getMonth() + 1).padStart(2, "0");
  const dd = String(hoy.getDate()).padStart(2, "0");

  document.getElementById("filtro-fecha").value = `${yyyy}-${mm}-${dd}`;
}

// ── ACTUALIZAR ESTADÍSTICAS ───────────────────────────────────
function actualizarStats(salas) {
  const libres = salas.filter((s) => s.estado === "disponible").length;
  const ocupadas = salas.filter((s) => s.estado === "ocupado").length;
  const mant = salas.filter((s) => s.estado === "mantenimiento").length;

  document.getElementById("stat-libres").textContent = libres;
  document.getElementById("stat-ocupadas").textContent = ocupadas;
  document.getElementById("stat-mant").textContent = mant;
  document.getElementById("stat-total").textContent = salas.length;
}

// ── RENDERIZAR CARDS ──────────────────────────────────────────
function renderSalas(salas) {
  const grid = document.getElementById("rooms-grid");
  const emptyState = document.getElementById("empty-state");
  const count = document.getElementById("resultado-count");

  grid.innerHTML = "";

  if (salas.length === 0) {
    emptyState.classList.remove("hidden");
    grid.classList.add("hidden");
    count.textContent = "0 salas";
    return;
  }

  emptyState.classList.add("hidden");
  grid.classList.remove("hidden");
  count.textContent = `${salas.length} sala${salas.length !== 1 ? "s" : ""}`;

  salas.forEach(function (sala, index) {
    const card = crearCard(sala, index);
    grid.appendChild(card);
  });
}

// ── CREAR UNA CARD ────────────────────────────────────────────
function crearCard(sala, index) {
  const card = document.createElement("div");

  let clases = "room-card";

  if (sala.estado !== "disponible") {
    clases += " unavailable";
  }

  card.className = clases;
  card.style.setProperty("--delay-i", `${index * 0.05}s`);

  let badgeClass = "badge-ok";
  let badgeTexto = "Disponible";

  if (sala.estado === "ocupado") {
    badgeClass = "badge-busy";
    badgeTexto = "Ocupada";
  }

  if (sala.estado === "mantenimiento") {
    badgeClass = "badge-maint";
    badgeTexto = "En mantenimiento";
  }

  const media = parseFloat(sala.media_puntuacion) || 0;
  const estrellas =
    "★".repeat(Math.round(media)) + "☆".repeat(5 - Math.round(media));

  const equipos = Array.isArray(sala.equipamiento) ? sala.equipamiento : [];

  const chipsHTML = equipos
    .map((e) => {
      const roto = e.funciona === false;

      return `
        <span 
          class="chip${roto ? " chip-roto" : ""}" 
          title="${roto ? "⚠ No funciona" : ""}">
          ${roto ? "⚠ " : ""}${e.objeto}
        </span>
      `;
    })
    .join("");

  card.innerHTML = `
    <div class="room-card-top">
      <div>
        <div class="room-card-name">${sala.salon_nombre}</div>
        <div class="room-card-loc">📍 Piso ${sala.piso} · ${sala.tipo}</div>
      </div>

      <span class="badge ${badgeClass}">${badgeTexto}</span>
    </div>

    <div class="room-ranking" title="Puntuación promedio">
      <span class="stars">${estrellas}</span>
      <span class="media-val">
        ${media > 0 ? media.toFixed(1) : "Sin calificaciones"}
      </span>
    </div>

    <div class="room-card-chips">
      ${chipsHTML || '<span class="chip">Sin equipamiento registrado</span>'}
    </div>

    <div class="room-card-footer">
      <span class="room-cap-info">👥 Cap. ${sala.capacidad}</span>

      <a href="reserva.html?sala=${sala.id}" class="btn-reservar">
        ${sala.estado === "disponible" ? "Reservar →" : "No disponible"}
      </a>
    </div>
  `;

  if (sala.estado === "disponible") {
    card.addEventListener("click", function (e) {
      if (e.target.classList.contains("btn-reservar")) return;
      window.location.href = `reserva.html?sala=${sala.id}`;
    });
  }

  return card;
}

// ── FILTROS ───────────────────────────────────────────────────
function registrarFiltros() {
  ["filtro-fecha", "filtro-cap", "filtro-estado"].forEach((id) => {
    const el = document.getElementById(id);

    if (el) {
      el.addEventListener("change", aplicarFiltros);
    }
  });
}

function aplicarFiltros() {
  const capMin = parseInt(document.getElementById("filtro-cap").value) || 0;
  const estado = document.getElementById("filtro-estado").value;

  const resultado = SALAS.filter(function (sala) {
    if (sala.capacidad < capMin) return false;
    if (estado === "disponible" && sala.estado !== "disponible") return false;
    return true;
  });

  actualizarStats(resultado);
  renderSalas(resultado);
}

function resetFiltros() {
  document.getElementById("filtro-cap").value = "0";
  document.getElementById("filtro-estado").value = "todos";

  actualizarStats(SALAS);
  renderSalas(SALAS);
}

function capitalizar(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// ── TOPBAR Y SIDEBAR ──────────────────────────────────────────
function mostrarPuntajeUsuario() {
  const raw = sessionStorage.getItem("usuario");

  const usuario = raw
    ? JSON.parse(raw)
    : { nombre: "Valeria H.", puntaje: 130 };

  const iniciales =
    usuario.nombre
      ?.split(" ")
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  const av = document.getElementById("topbar-avatar");
  const nm = document.getElementById("topbar-nombre");
  const sp = document.getElementById("sidebar-puntaje");

  if (av) av.textContent = iniciales;
  if (nm) nm.textContent = usuario.nombre?.split(" ")[0] || "Usuario";
  if (sp) sp.textContent = (usuario.puntaje ?? "—") + " pts";
}