document.addEventListener('DOMContentLoaded', async () => {
  // Recuperar datos de la venta desde localStorage
  const sellData = JSON.parse(localStorage.getItem('sellData') || '{}');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // Elementos del DOM
  const currencySold = document.getElementById('currency-sold');
  const amountSold = document.getElementById('amount-sold');
  const totalReceived = document.getElementById('total-received');
  const transactionDate = document.getElementById('transaction-date');
  const newSaleBtn = document.getElementById('new-sale-btn');
  const logoutBtn = document.getElementById('logout-btn');

  // Llenar los datos de la transacción
  if (sellData && sellData.currency) {
    currencySold.textContent = sellData.currency;
    amountSold.textContent = sellData.amount 
      ? parseFloat(sellData.amount).toLocaleString('es-CR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : '0.00';
    totalReceived.textContent = sellData.total 
      ? parseFloat(sellData.total).toLocaleString('es-CR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' CRC'
      : '0.00 CRC';

    // Guardar en la base de datos
    if (user.id) {
      try {
        const response = await fetch('api/transactions.php?action=sell', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            user_id: user.id,
            currency_code: sellData.currency,
            currency_name: sellData.currencyName || '',
            amount: sellData.amount,
            rate: sellData.rate
          })
        });

        const result = await response.json();
        console.log('Transaction saved:', result);
      } catch (error) {
        console.error('Error saving transaction:', error);
      }
    }
  }

  // Mostrar la fecha actual
  const today = new Date();
  const formattedDate = today.toLocaleDateString('es-CR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  transactionDate.textContent = formattedDate;

  // Botón: Realizar otra venta
  newSaleBtn.addEventListener('click', () => {
    localStorage.removeItem('sellData');
    window.location.href = 'venta.html';
  });

  // Botón: Cerrar sesión
  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('sellData');
    localStorage.removeItem('user');
    localStorage.removeItem('auth');
    localStorage.removeItem('userId');
    localStorage.removeItem('userEmail');
    window.location.href = 'login.html';
  });
});