document.addEventListener('DOMContentLoaded', () => {
  // Datos por defecto (fallback)
  const datosEjemploVenta = [
    { code: 'USD', name: 'Dólar estadounidense', sell: 610.00 },
    { code: 'EUR', name: 'Euro', sell: 660.10 },
    { code: 'GBP', name: 'Libra esterlina', sell: 765.00 },
    { code: 'JPY', name: 'Yen japonés', sell: 4.45 }
  ];

  const lista = document.getElementById('lista-venta');
  const search = document.getElementById('search');

  if (!lista) {
    console.warn('venta.js: elemento #lista-venta no encontrado. Abortando script.');
    return;
  }

  // Monedas que queremos mostrar (misma lista que en compra)
  const monedas = [
    { code: 'USD', name: 'Dólar estadounidense' },
    { code: 'EUR', name: 'Euro' },
    { code: 'GBP', name: 'Libra esterlina' },
    { code: 'JPY', name: 'Yen japonés' }
  ];

  let currentItems = []; // items mostrados (para filtrar)

  function renderVenta(items) {
    currentItems = items;
    lista.innerHTML = items.map(it => {
      const sell = Number.isFinite(it.sell) && it.sell > 0
        ? `${it.sell.toLocaleString('es-CR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} CRC`
        : 'N/D';
      return `
        <li class="item">
          <div class="item-left">
            <strong>${it.code}</strong>
            <small class="muted">${it.name}</small>
          </div>
          <div class="item-right">
            <span class="price">1 ${it.code} = ${sell}</span>
            <button class="action" data-currency="${it.code}" data-rate="${it.sell}">Vender</button>
          </div>
        </li>
      `;
    }).join('');

    document.querySelectorAll('button.action').forEach(btn => {
      btn.addEventListener('click', handleVenta);
    });
  }

  function filtrar(query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return renderVenta(currentItems);
    renderVenta(currentItems.filter(d =>
      d.code.toLowerCase().includes(q) || d.name.toLowerCase().includes(q)
    ));
  }

  if (search) {
    search.addEventListener('input', (e) => filtrar(e.target.value));
  } else {
    console.info('venta.js: input #search no encontrado — filtro deshabilitado.');
  }

  // Fetch desde frankfurter.dev (misma lógica que en compra)
  async function fetchFromFrankfurterVenta() {
    const symbols = [...new Set(monedas.map(m => m.code).concat(['CRC']))].join(',');
    const url = `https://api.frankfurter.app/latest?symbols=${symbols}`;

    lista.innerHTML = `<li class="item">Cargando tasas...</li>`;

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rates = data.rates || {};

      if (!rates['CRC']) throw new Error('CRC no disponible en API');

      // Igual que en compra: CRC_per_cur = rates.CRC / rates[cur]
      const items = monedas.map(m => {
        if (m.code === 'CRC') return { ...m, sell: 1 };
        const rateForCode = rates[m.code];
        if (!rateForCode) return { ...m, sell: NaN };
        const sell = rates['CRC'] / rateForCode;
        return { ...m, sell };
      });

      renderVenta(items);
    } catch (err) {
      console.error('Error obteniendo tasas frankfurter (venta):', err);
      renderVenta(datosEjemploVenta);
    }
  }

  function handleVenta(e) {
    const button = e.target;
    const currency = button.dataset.currency;
    const rate = parseFloat(button.dataset.rate);

    // Solicitar cantidad al usuario
    const amount = prompt(`¿Cuánto ${currency} deseas vender?`);

    if (amount && !isNaN(amount) && parseFloat(amount) > 0) {
      const quantity = parseFloat(amount);
      const total = quantity * rate;
      const user = JSON.parse(localStorage.getItem('user') || '{}');

      // Guardar datos en localStorage
      const sellData = {
        currency: currency,
        currencyName: currentItems.find(item => item.code === currency)?.name || '',
        amount: quantity,
        total: total,
        rate: rate,
        timestamp: new Date().toISOString()
      };

      localStorage.setItem('sellData', JSON.stringify(sellData));

      // Redirigir a ventaexitosa.html
      window.location.href = 'ventaexitosa.html';
    }
  }

  // Inicial
  fetchFromFrankfurterVenta();
});