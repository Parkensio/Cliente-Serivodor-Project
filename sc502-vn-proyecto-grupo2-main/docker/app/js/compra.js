document.addEventListener('DOMContentLoaded', () => {
  // Datos por defecto (fallback)
  const datosEjemploCompra = [
    { code: 'USD', name: 'Dólar estadounidense', buy: 615.00 },
    { code: 'EUR', name: 'Euro', buy: 665.10 },
    { code: 'GBP', name: 'Libra esterlina', buy: 770.00 },
    { code: 'JPY', name: 'Yen japonés', buy: 4.50 }
  ];

  const lista = document.getElementById('lista-compra');
  const search = document.getElementById('search-compra');

  if (!lista) {
    console.warn('compra.js: elemento #lista-compra no encontrado. Abortando script.');
    return;
  }

  // Monedas que queremos mostrar (misma lista que en venta)
  const monedas = [
    { code: 'USD', name: 'Dólar estadounidense' },
    { code: 'EUR', name: 'Euro' },
    { code: 'GBP', name: 'Libra esterlina' },
    { code: 'JPY', name: 'Yen japonés' }
  ];

  let currentItems = []; // items mostrados (para filtrar)

  function renderCompra(items) {
    currentItems = items;
    lista.innerHTML = items.map(it => {
      const buy = Number.isFinite(it.buy) && it.buy > 0
        ? `${it.buy.toLocaleString('es-CR', {minimumFractionDigits:2, maximumFractionDigits:2})} CRC`
        : 'N/D';
      return `
        <li class="item">
          <div class="item-left">
            <strong>${it.code}</strong>
            <small class="muted">${it.name}</small>
          </div>
          <div class="item-right">
            <span class="price">1 ${it.code} = ${buy}</span>
            <button class="action" data-currency="${it.code}" data-rate="${it.buy}">Comprar</button>
          </div>
        </li>
      `;
    }).join('');

    // Agregar event listeners a los botones de compra
    document.querySelectorAll('button.action').forEach(btn => {
      btn.addEventListener('click', handleCompra);
    });
  }

  function filtrar(query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return renderCompra(currentItems);
    renderCompra(currentItems.filter(d =>
      d.code.toLowerCase().includes(q) || d.name.toLowerCase().includes(q)
    ));
  }

  if (search) {
    search.addEventListener('input', (e) => filtrar(e.target.value));
  } else {
    console.info('compra.js: input #search-compra no encontrado — filtro deshabilitado.');
  }

  // Fetch desde frankfurter.dev (misma lógica que en venta)
  async function fetchFromFrankfurterCompra() {
    const symbols = [...new Set(monedas.map(m => m.code).concat(['CRC']))].join(',');
    const url = `https://api.frankfurter.app/latest?symbols=${symbols}`;

    lista.innerHTML = `<li class="item">Cargando tasas...</li>`;

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rates = data.rates || {};

      if (!rates['CRC']) throw new Error('CRC no disponible en API');

      // Igual que en venta: CRC_per_cur = rates.CRC / rates[cur]
      const items = monedas.map(m => {
        if (m.code === 'CRC') return { ...m, buy: 1 };
        const rateForCode = rates[m.code];
        if (!rateForCode) return { ...m, buy: NaN };
        const buy = rates['CRC'] / rateForCode;
        return { ...m, buy };
      });

      renderCompra(items);
    } catch (err) {
      console.error('Error obteniendo tasas frankfurter (compra):', err);
      renderCompra(datosEjemploCompra);
    }
  }

  function handleCompra(e) {
    const button = e.target;
    const currency = button.dataset.currency;
    const rate = parseFloat(button.dataset.rate);

    // Solicitar cantidad al usuario
    const amount = prompt(`¿Cuántos ${currency} deseas comprar?`);
    
    if (amount && !isNaN(amount) && parseFloat(amount) > 0) {
      const quantity = parseFloat(amount);
      const total = quantity * rate;
      const user = JSON.parse(localStorage.getItem('user') || '{}');

      // Guardar datos en localStorage
      const purchaseData = {
        currency: currency,
        currencyName: currentItems.find(item => item.code === currency)?.name || '',
        amount: quantity,
        total: total,
        rate: rate,
        timestamp: new Date().toISOString()
      };
      
      localStorage.setItem('purchaseData', JSON.stringify(purchaseData));
      
      // Redirigir a compraexitosa.html
      window.location.href = 'compraexitosa.html';
    }
  }

  // Inicial
  fetchFromFrankfurterCompra();
});