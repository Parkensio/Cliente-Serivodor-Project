document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('login-form');
  const email = document.getElementById('email');
  const password = document.getElementById('password');
  const err = document.getElementById('login-error');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.style.display = 'none';
    
    const mailVal = (email.value || '').trim();
    const passVal = (password.value || '').trim();

    if (!mailVal || !passVal) {
      err.style.display = 'block';
      return;
    }

    try {
      const response = await fetch('api/auth.php?action=login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: mailVal,
          password: passVal
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // Guardar sesión en localStorage
        localStorage.setItem('auth', 'true');
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('userEmail', data.user.email);
        localStorage.setItem('userId', data.user.id);

        // Redirigir al main
        location.href = 'main.html';
      } else {
        err.style.display = 'block';
        err.textContent = data.error || 'Ingrese email y contraseña válidos.';
      }
    } catch (error) {
      console.error('Error:', error);
      err.style.display = 'block';
    }
  });
});