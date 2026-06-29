// ============================================================
// confirmacion.js — StudyRoom FIUBA
// Muestra confirmación de la última reserva + historial real
// via GET /api/reservas/usuario/:id
// ============================================================

document.addEventListener("DOMContentLoaded", async function () {
  cargarTopbar();
  cargarDetalles();
  await cargarHistorial();
});

function cargarTopbar() {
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
}

function cargarDetalles() {
  const raw = sessionStorage.getItem("reserva");
  const confirmCard = document.getElementById("confirm-card");

  if (!raw) {
    confirmCard.classList.add("hidden");
    return;
  }

  const reserva = JSON.parse(raw);
  confirmCard.classList.remove("hidden");

  const container = document.getElementById("confirm-details");

  let fechaFormateada = reserva.fecha;

  if (reserva.fecha?.includes("-")) {
    const [y, m, d] = reserva.fecha.split("-");
    fechaFormateada = `${d}/${m}/${y}`;
  }

  const filas = [
    { key: "N° de reserva", val: reserva.id || "—", hl: false },
    { key: "Sala", val: reserva.sala || "—", hl: true },
    { key: "Ubicación", val: reserva.loc || "—", hl: false },
    { key: "Fecha", val: fechaFormateada || "—", hl: false },
    { key: "Horario", val: reserva.hora || "—", hl: true },
    { key: "Personas", val: reserva.personas || "—", hl: false },
    { key: "Motivo", val: reserva.motivo || "—", hl: false },
  ];

  container.innerHTML = filas
    .map(
      (f) => `
        <div class="detail-row">
          <span class="detail-key">${f.key}</span>
          <span class="detail-val ${f.hl ? "hl" : ""}">${f.val}</span>
        </div>
      `
    )
    .join("");

  sessionStorage.removeItem("reserva");
}

async function cargarHistorial() {
  const lista = document.getElementById("historial-list");
  const raw = sessionStorage.getItem("usuario");
  const idUsuario = raw ? JSON.parse(raw).id : 1;

  try {
    const reservas = await StudyRoomAPI.getReservasUsuario(idUsuario);

    const activas = reservas.filter(
      (r) => r.estado !== "finalizada" && r.estado !== "cancelada"
    );

    if (!activas.length) {
      lista.innerHTML = `
        <div class="empty-reservas">
          No tenés reservas activas.
        </div>
      `;
      return;
    }

    lista.innerHTML = "";

    activas.forEach((res) => {
      const fecha = new Date(res.fecha_hora_inicio).toLocaleDateString(
        "es-AR",
        {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }
      );

      const horaI = new Date(res.fecha_hora_inicio).toLocaleTimeString(
        "es-AR",
        {
          hour: "2-digit",
          minute: "2-digit",
        }
      );

      const horaF = new Date(res.fecha_hora_fin).toLocaleTimeString("es-AR", {
        hour: "2-digit",
        minute: "2-digit",
      });

      const badgeClass =
        {
          pendiente: "badge-busy",
          "en curso": "badge-celeste",
        }[res.estado] || "badge-ok";

      const item = document.createElement("div");
      item.className = "historial-item";

      item.innerHTML = `
        <div class="hist-info">
          <span class="hist-sala">${res.salon_nombre || "Sala #" + res.id_salon}</span>
          <span class="hist-fecha">${fecha} · ${horaI}–${horaF} · ID #${res.id}</span>
        </div>

        <div class="hist-actions">
          <span class="badge ${badgeClass}">${res.estado}</span>
          <button class="btn-cancel-res" onclick="cancelarReserva(${res.id}, this)">
            Cancelar
          </button>
        </div>
      `;

      lista.appendChild(item);
    });
  } catch (err) {
    lista.innerHTML = `
      <div class="empty-reservas">
        No se pudieron cargar las reservas.
      </div>
    `;
  }
}

async function cancelarReserva(id, btn) {
  if (!confirm(`¿Cancelar la reserva #${id}?`)) return;

  try {
    await StudyRoomAPI.cambiarEstadoReserva(id, "cancelada");

    const item = btn.closest(".historial-item");

    if (item) {
      item.classList.add("fade-out");

      setTimeout(() => {
        item.remove();
      }, 300);
    }
  } catch (err) {
    alert("Error al cancelar la reserva");
  }
}