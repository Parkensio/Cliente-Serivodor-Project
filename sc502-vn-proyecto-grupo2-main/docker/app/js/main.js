document.addEventListener('DOMContentLoaded', () => {
  const auth = localStorage.getItem('auth');
  if (!auth || auth !== 'true') {
    location.href = 'login.html';
    return;
  }

  const email = localStorage.getItem('userEmail') || 'Usuario';
  const userElem = document.getElementById('user-name') || document.getElementById('user-welcome');
  if (userElem) userElem.textContent = 'Hola, ' + email;

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('auth');
      localStorage.removeItem('userEmail');
      location.href = 'login.html';
    });
  }

  document.querySelectorAll('.action-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const item = btn.closest('.menu-item');
      const target = item ? item.getAttribute('data-target') : null;
      if (target) {
        location.href = target;
        return;
      }
      const section = item ? (item.querySelector('.item-title')?.textContent || '') : '';
      alert(`Navegando a: ${section}`);
    });
  });

  document.querySelectorAll('.menu-item').forEach(item => {
    item.addEventListener('click', () => {
      const target = item.getAttribute('data-target');
      if (target) location.href = target;
    });
  });
});
