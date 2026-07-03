// ============================================================
// login.js — StudyRoom FIUBA (tema claro)
// ============================================================

let currentRole = 'student';

function selectRole(role) {
  currentRole = role;
  const tabStudent = document.getElementById('tab-student');
  const tabAdmin   = document.getElementById('tab-admin');
  const btn        = document.getElementById('btn-login');

  if (role === 'student') {
    tabStudent.className = 'role-tab active-student';
    tabAdmin.className   = 'role-tab';
    btn.className        = 'btn-login btn-student';
    btn.textContent      = 'Ingresar al sistema →';
  } else {
    tabAdmin.className   = 'role-tab active-admin';
    tabStudent.className = 'role-tab';
    btn.className        = 'btn-login btn-admin-login';
    btn.textContent      = 'Ingresar como administrador →';
  }

  document.getElementById('error-msg').classList.remove('show');
}

function handleLogin() {
  const email    = document.getElementById('input-email').value.trim();
  const password = document.getElementById('input-password').value.trim();
  const errorMsg = document.getElementById('error-msg');

  if (!email || !password) {
    errorMsg.classList.add('show');
    return;
  }

  errorMsg.classList.remove('show');

  // En producción: POST /api/auth/login
  // Demo: redirigir según rol
  if (currentRole === 'admin') {
    sessionStorage.setItem('usuario', JSON.stringify({
      id: 7, nombre: 'Admin FIUBA', usuario: 'admin',
      email: 'admin@fi.uba.ar', puntaje: 100, rol: 'administrador'
    }));
    window.location.href = 'admin.html';
  } else {
    sessionStorage.setItem('usuario', JSON.stringify({
      id: 1, nombre: 'Valeria Huertas', usuario: 'vhuertas',
      email: 'v.huertas@fi.uba.ar', puntaje: 130, rol: 'usuario'
    }));
    window.location.href = 'usuario.html';
  }
}

document.addEventListener('keydown', function (e) {
  if (e.key === 'Enter') handleLogin();
});
