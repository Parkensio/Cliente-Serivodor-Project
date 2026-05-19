
document.addEventListener('DOMContentLoaded', () => {
  const requestBlock = document.getElementById('request-block');
  const resetBlock = document.getElementById('reset-block');
  const requestForm = document.getElementById('request-form');
  const resetForm = document.getElementById('reset-form');
  const requestMsg = document.getElementById('request-msg');
  const resetMsg = document.getElementById('reset-msg');

  // Helper parse query
  function getQuery() {
    const q = {};
    location.search.slice(1).split('&').forEach(pair => {
      if (!pair) return;
      const [k,v] = pair.split('=').map(decodeURIComponent);
      q[k] = v;
    });
    return q;
  }

  const q = getQuery();
  if (q.token && q.email) {
    // show reset form
    requestBlock.style.display = 'none';
    resetBlock.style.display = 'block';
    document.getElementById('reset-email').value = q.email;
    document.getElementById('reset-token').value = q.token;
  }

  requestForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    requestMsg.style.display = 'none';
    const email = document.getElementById('email').value.trim();
    try {
      const res = await fetch('./api/auth.php?action=request_reset', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({email})
      });
      const data = await res.json();
      if (res.ok) {
        // For demo server returns token; in real app you'd email it.
        requestMsg.className = 'msg success';
        requestMsg.style.display = 'block';
        requestMsg.textContent = data.message || ('Token: ' + (data.token || ''));
        if (data.token) {
          requestMsg.textContent += ' — (demo) Puedes usar el enlace: ?email=' + encodeURIComponent(email) + '&token=' + encodeURIComponent(data.token);
        }
      } else {
        requestMsg.className = 'msg error';
        requestMsg.style.display = 'block';
        requestMsg.textContent = data.error || 'Error';
      }
    } catch (err) {
      requestMsg.className = 'msg error';
      requestMsg.style.display = 'block';
      requestMsg.textContent = 'Error de conexión';
    }
  });

  resetForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    resetMsg.style.display = 'none';
    const email = document.getElementById('reset-email').value;
    const token = document.getElementById('reset-token').value;
    const newpass = document.getElementById('newpass').value;
    const newconfirm = document.getElementById('newconfirm').value;
    if (newpass !== newconfirm) {
      resetMsg.className = 'msg error';
      resetMsg.style.display = 'block';
      resetMsg.textContent = 'Las contraseñas no coinciden';
      return;
    }
    try {
      const res = await fetch('./api/auth.php?action=reset_password', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({email, token, password: newpass})
      });
      const data = await res.json();
      if (res.ok) {
        resetMsg.className = 'msg success';
        resetMsg.style.display = 'block';
        resetMsg.textContent = data.message || 'Contraseña restablecida';
        setTimeout(() => location.href = 'login.html', 1500);
      } else {
        resetMsg.className = 'msg error';
        resetMsg.style.display = 'block';
        resetMsg.textContent = data.error || 'Error restableciendo contraseña';
      }
    } catch (err) {
      resetMsg.className = 'msg error';
      resetMsg.style.display = 'block';
      resetMsg.textContent = 'Error de conexión';
    }
  });
});