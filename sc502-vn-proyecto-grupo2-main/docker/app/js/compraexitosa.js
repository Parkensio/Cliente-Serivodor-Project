document.addEventListener('DOMContentLoaded', async () => {
  // Recuperar datos de la compra desde localStorage
  const purchaseData = JSON.parse(localStorage.getItem('purchaseData') || '{}');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // Elementos del DOM
  const currencyBought = document.getElementById('currency-bought');
  const amountBought = document.getElementById('amount-bought');
  const totalPaid = document.getElementById('total-paid');
  const transactionDate = document.getElementById('transaction-date');
  const newPurchaseBtn = document.getElementById('new-purchase-btn');
  const logoutBtn = document.getElementById('logout-btn');

  // Llenar los datos de la transacción
  if (purchaseData && purchaseData.currency) {
    currencyBought.textContent = purchaseData.currency;
    amountBought.textContent = purchaseData.amount 
      ? parseFloat(purchaseData.amount).toLocaleString('es-CR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : '0.00';
    totalPaid.textContent = purchaseData.total 
      ? parseFloat(purchaseData.total).toLocaleString('es-CR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' CRC'
      : '0.00 CRC';

    // Guardar en la base de datos
    if (user.id) {
      try {
        const response = await fetch('api/transactions.php?action=buy', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            user_id: user.id,
            currency_code: purchaseData.currency,
            currency_name: purchaseData.currencyName || '',
            amount: purchaseData.amount,
            rate: purchaseData.rate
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

  // Botón: Realizar otra compra
  newPurchaseBtn.addEventListener('click', () => {
    localStorage.removeItem('purchaseData');
    window.location.href = 'compra.html';
  });

  // Botón: Cerrar sesión
  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('purchaseData');
    localStorage.removeItem('user');
    localStorage.removeItem('auth');
    localStorage.removeItem('userId');
    localStorage.removeItem('userEmail');
    window.location.href = 'login.html';
  });
});