// ============================================================
// reserva.js — StudyRoom FIUBA
// Carga sala desde /api/salones/:id, valida puntaje del usuario,
// y envía la reserva a POST /api/reservas.
// ============================================================

let slotSeleccionado = null;
let salaActual = null;

const SLOTS = [
  { hora: "08:00", label: "08:00–10:00" },
  { hora: "10:00", label: "10:00–12:00" },
  { hora: "12:00", label: "12:00–14:00" },
  { hora: "14:00", label: "14:00–16:00" },
  { hora: "16:00", label: "16:00–18:00" },
  { hora: "18:00", label: "18:00–20:00" },
];

// ── INICIALIZACIÓN ───────────────────────────────────────────
document.addEventListener("DOMContentLoaded", async function () {
  setFechaHoy();
  renderSlots();
  await cargarSalas();

  const params = new URLSearchParams(window.location.search);
  const salaId = params.get("sala");

  if (salaId) {
    const sel = document.getElementById("sel-sala");

    if (sel) {
      sel.value = salaId;
      await onSalaChange();
    }
  }
});

// ── CARGAR SALAS EN EL SELECT ────────────────────────────────
async function cargarSalas() {
  try {
    const salas = await StudyRoomAPI.getSalones();
    const sel = document.getElementById("sel-sala");

    sel.innerHTML = '<option value="">Seleccioná una sala...</option>';

    salas
      .filter((s) => s.estado === "disponible")
      .forEach((s) => {
        const opt = document.createElement("option");
        opt.value = s.id;

        const reqStr =
          s.puntaje_minimo > 0 ? ` [min. ${s.puntaje_minimo} pts]` : "";

        opt.textContent = `${s.salon_nombre} — Piso ${s.piso} · Cap. ${s.capacidad}${reqStr}`;

        sel.appendChild(opt);
      });
  } catch (err) {
    console.error("Error cargando salas:", err);
  }
}

// ── CAMBIO DE SALA ───────────────────────────────────────────
async function onSalaChange() {
  const id = document.getElementById("sel-sala").value;

  if (!id) {
    salaActual = null;
    limpiarResumen();
    ocultarMensajesValidacion();
    return;
  }

  try {
    salaActual = await StudyRoomAPI.getSalon(id);

    actualizarResumen();
    validarPersonas();

    const usuario = StudyRoomAPI.usuarioActual();

    if (usuario && salaActual.puntaje_minimo > usuario.puntaje) {
      mostrarError(
        `⚠ Tu puntaje (${usuario.puntaje}) es insuficiente para esta sala (mínimo ${salaActual.puntaje_minimo})`
      );
    } else {
      ocultarError();
    }
  } catch (err) {
    console.error(err);
  }
}

// ── RENDERIZAR SLOTS ─────────────────────────────────────────
function renderSlots() {
  const container = document.getElementById("time-slots");
  container.innerHTML = "";

  SLOTS.forEach(function (slot) {
    const btn = document.createElement("button");

    btn.className = "time-slot";
    btn.textContent = slot.label;
    btn.dataset.hora = slot.label;

    btn.addEventListener("click", function () {
      seleccionarSlot(slot.label);
    });

    container.appendChild(btn);
  });
}

function seleccionarSlot(hora) {
  slotSeleccionado = hora;

  document.querySelectorAll(".time-slot").forEach((btn) => {
    btn.classList.remove("selected");
  });

  document.querySelectorAll(".time-slot").forEach((btn) => {
    if (btn.dataset.hora === hora) {
      btn.classList.add("selected");
    }
  });

  mostrarValHora(true);
  actualizarResumen();
}

// ── FECHA ────────────────────────────────────────────────────
function setFechaHoy() {
  const hoy = new Date();
  const yyyy = hoy.getFullYear();
  const mm = String(hoy.getMonth() + 1).padStart(2, "0");
  const dd = String(hoy.getDate()).padStart(2, "0");

  const input = document.getElementById("inp-fecha");

  if (input) {
    input.value = `${yyyy}-${mm}-${dd}`;
  }
}

function onFechaChange() {
  actualizarResumen();
}

// ── VALIDAR PERSONAS ─────────────────────────────────────────
function validarPersonas() {
  const personas =
    parseInt(document.getElementById("inp-personas").value) || 0;

  const valOk = document.getElementById("val-cap");
  const valErr = document.getElementById("val-cap-error");

  if (!salaActual) {
    ocultarMensajesValidacion();
    actualizarResumen();
    return;
  }

  if (personas > 0 && personas <= salaActual.capacidad) {
    valOk.classList.remove("hidden");
    valErr.classList.add("hidden");

    valOk.textContent =
      `✓ Capacidad válida · ${personas} de ${salaActual.capacidad}`;
  } else if (personas > salaActual.capacidad) {
    valOk.classList.add("hidden");
    valErr.classList.remove("hidden");

    valErr.textContent =
      `✗ Capacidad máxima: ${salaActual.capacidad} personas`;
  } else {
    valOk.classList.add("hidden");
    valErr.classList.add("hidden");
  }

  actualizarResumen();
}

function mostrarValHora(mostrar) {
  const el = document.getElementById("val-hora");

  if (!el) return;

  if (mostrar) {
    el.classList.remove("hidden");
  } else {
    el.classList.add("hidden");
  }
}

function ocultarMensajesValidacion() {
  document.getElementById("val-cap")?.classList.add("hidden");
  document.getElementById("val-cap-error")?.classList.add("hidden");
  document.getElementById("val-hora")?.classList.add("hidden");
}

// ── ACTUALIZAR RESUMEN ───────────────────────────────────────
function actualizarResumen() {
  const fechaVal = document.getElementById("inp-fecha")?.value;
  const personas = document.getElementById("inp-personas")?.value;

  if (salaActual) {
    document.getElementById("res-sala").textContent =
      salaActual.salon_nombre;

    document.getElementById("res-loc").textContent =
      `Piso ${salaActual.piso} · ${salaActual.tipo}`;
  }

  if (fechaVal) {
    const [yyyy, mm, dd] = fechaVal.split("-");
    document.getElementById("res-fecha").textContent =
      `${dd}/${mm}/${yyyy}`;
  }

  document.getElementById("res-hora").textContent =
    slotSeleccionado || "—";

  document.getElementById("res-per").textContent =
    personas || "—";
}

function limpiarResumen() {
  document.getElementById("res-sala").textContent = "—";
  document.getElementById("res-loc").textContent = "—";
  document.getElementById("res-hora").textContent = "—";
  document.getElementById("res-per").textContent = "—";
}

// ── CONFIRMAR RESERVA ────────────────────────────────────────
async function confirmarReserva() {
  const salaId = document.getElementById("sel-sala").value;
  const fecha = document.getElementById("inp-fecha").value;
  const personas =
    parseInt(document.getElementById("inp-personas").value) || 0;
  const motivo = document.getElementById("inp-motivo").value.trim();

  if (!salaId || !fecha || !slotSeleccionado || !motivo || personas < 1) {
    mostrarError("⚠ Completá todos los campos obligatorios.");
    return;
  }

  if (salaActual && personas > salaActual.capacidad) {
    mostrarError("⚠ La cantidad de personas supera la capacidad.");
    return;
  }

  const [horaInicio] = slotSeleccionado.split("–");
  const [horaFin] = slotSeleccionado.split("–").slice(-1);

  const inicio = `${fecha}T${horaInicio}:00`;
  const fin = `${fecha}T${horaFin}:00`;

  const usuario = StudyRoomAPI.usuarioActual();
  const idUsuario = usuario?.id || 1;

  try {
    const resultado = await StudyRoomAPI.crearReserva({
      id_usuario: idUsuario,
      id_salon: parseInt(salaId),
      fecha_hora_inicio: inicio,
      fecha_hora_fin: fin,
    });

    sessionStorage.setItem(
      "reserva",
      JSON.stringify({
        id: resultado.id,
        sala: salaActual?.salon_nombre || salaId,
        loc: `Piso ${salaActual?.piso}`,
        fecha,
        hora: slotSeleccionado,
        personas,
        motivo,
      })
    );

    window.location.href = "confirmacion.html";
  } catch (err) {
    mostrarError(`⚠ ${err.message}`);
  }
}

// ── ERROR DEL FORMULARIO ─────────────────────────────────────
function mostrarError(msg) {
  const el = document.getElementById("form-error");

  if (el) {
    el.classList.remove("hidden");
    el.textContent = msg;
  }
}

function ocultarError() {
  const el = document.getElementById("form-error");

  if (el) {
    el.classList.add("hidden");
  }
}

// ── TOPBAR/SIDEBAR ───────────────────────────────────────────
(function initTopbar() {
  const raw = sessionStorage.getItem("usuario");
  const u = raw ? JSON.parse(raw) : { nombre: "Usuario", puntaje: 100 };

  const iniciales =
    u.nombre
      ?.split(" ")
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  const av = document.getElementById("topbar-avatar");
  const nm = document.getElementById("topbar-nombre");
  const sp = document.getElementById("sidebar-puntaje");

  if (av) av.textContent = iniciales;
  if (nm) nm.textContent = u.nombre?.split(" ")[0] || "Usuario";
  if (sp) sp.textContent = (u.puntaje ?? "—") + " pts";
})();
