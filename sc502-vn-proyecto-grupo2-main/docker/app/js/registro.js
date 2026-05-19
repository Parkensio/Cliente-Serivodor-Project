document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('register-form');
  const msg = document.getElementById('register-msg');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.style.display = 'none';

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirm = document.getElementById('confirm').value;

    if (password !== confirm) {
      showMsg('Las contraseñas no coinciden', true);
      return;
    }

    try {
      console.log('Enviando registro:', {name, email, password});
      const res = await fetch('./api/auth.php?action=register', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({name, email, password})
      });
      
      console.log('Respuesta status:', res.status);
      const data = await res.json();
      console.log('Respuesta data:', data);
      
      if (res.ok && data.success) {
        showMsg('Cuenta creada. Redirigiendo al login...', false);
        setTimeout(() => location.href = 'login.html', 1400);
      } else {
        showMsg(data.error || data.message || 'Error registrando', true);
      }
    } catch (err) {
      console.error('Error completo:', err);
      showMsg('Error de conexión: ' + err.message, true);
    }
  });

  function showMsg(text, isError) {
    msg.textContent = text;
    msg.className = 'msg ' + (isError ? 'error' : 'success');
    msg.style.display = 'block';
  }
});