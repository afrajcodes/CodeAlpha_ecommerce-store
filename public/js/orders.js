// Checkout Flow, Order Receipt & My Orders History
(function () {
  function openCheckout() {
    const items = window.AuraCart.getItems();
    if (items.length === 0) {
      window.AuraUtils.showToast('Your shopping bag is empty.', true);
      return;
    }
    const user = window.AuraAuth.getUser();
    if (user) {
      document.getElementById('chkName').value = user.name || '';
      document.getElementById('chkEmail').value = user.email || '';
      document.getElementById('chkPhone').value = user.phone || '';
      document.getElementById('chkAddress').value = user.address || '';
    }
    const totals = window.AuraCart.getTotals();
    document.getElementById('checkoutTotalDisplay').textContent = window.AuraUtils.formatLKR(totals.grandTotal);
    window.AuraCart.toggleDrawer(false);
    window.AuraUtils.openModal('checkoutModal');
  }

  function renderReceipt(order) {
    const { formatLKR, escapeHtml } = window.AuraUtils;
    const estDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toLocaleDateString('en-LK', {
      weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
    });
    const itemsHtml = order.items.map((item) => `
      <div class="summary-line">
        <span>${escapeHtml(item.name)} &times; ${item.quantity}</span>
        <span>${formatLKR(item.itemTotal)}</span>
      </div>
    `).join('');

    document.getElementById('receiptContent').innerHTML = `
      <div class="receipt-box">
        <span class="receipt-badge">${escapeHtml(order.orderStatus)}</span>
        <h2 class="modal-title" style="margin-bottom:4px;">Order Confirmed!</h2>
        <div style="color:var(--text-muted); font-size:0.9rem;">
          Order ID: <strong style="color:var(--gold-light)">${escapeHtml(order.orderId)}</strong><br/>
          Estimated Delivery: <strong>${escapeHtml(estDate)}</strong><br/>
          Payment: <strong>${escapeHtml(order.paymentMethod)}</strong> (${escapeHtml(order.paymentStatus)})
        </div>
        <div style="border-top:1px solid var(--border); padding-top:12px;">
          ${itemsHtml}
        </div>
        <div class="summary-lines" style="border-top:1px solid var(--border); padding-top:10px; margin-bottom:0;">
          <div class="summary-line"><span>Subtotal</span><span>${formatLKR(order.subtotal)}</span></div>
          ${order.discount > 0 ? `<div class="summary-line discount-line"><span>Discount</span><span>-${formatLKR(order.discount)}</span></div>` : ''}
          <div class="summary-line"><span>Tax (5%)</span><span>${formatLKR(order.tax)}</span></div>
          <div class="summary-line"><span>Shipping</span><span>${order.shippingFee === 0 ? 'FREE' : formatLKR(order.shippingFee)}</span></div>
          <div class="summary-line total"><span>Grand Total</span><span>${formatLKR(order.grandTotal)}</span></div>
        </div>
      </div>
    `;
    window.AuraUtils.openModal('receiptModal');
  }

  async function openMyOrders() {
    const token = window.AuraAuth.getToken();
    if (!token) {
      window.AuraUtils.showToast('Please sign in to view your order history.', true);
      window.AuraAuth.openAuthModal();
      return;
    }

    const container = document.getElementById('ordersListContainer');
    container.innerHTML = '<div class="empty-state">Loading your orders...</div>';
    window.AuraUtils.openModal('ordersModal');

    try {
      const res = await fetch('/api/orders/my-orders', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Unable to load orders.');
      }
      if (!data.orders || data.orders.length === 0) {
        container.innerHTML = '<div class="empty-state">You have not placed any orders yet.</div>';
        return;
      }

      const { formatLKR, escapeHtml } = window.AuraUtils;
      container.innerHTML = data.orders.map((order) => `
        <div class="order-card">
          <div class="order-card-head">
            <strong>${escapeHtml(order.orderId)}</strong>
            <span class="receipt-badge">${escapeHtml(order.orderStatus)}</span>
          </div>
          <div style="font-size:0.86rem; color:var(--text-muted); margin-bottom:8px;">
            ${new Date(order.createdAt).toLocaleString('en-LK')} &bull; ${escapeHtml(order.paymentMethod)} &bull; ${escapeHtml(order.shippingAddress)}
          </div>
          <div style="display:flex; justify-content:space-between; font-weight:700; color:var(--gold-light);">
            <span>${order.items.length} item(s)</span>
            <span>${formatLKR(order.grandTotal)}</span>
          </div>
        </div>
      `).join('');
    } catch (err) {
      container.innerHTML = `<div class="empty-state">${window.AuraUtils.escapeHtml(err.message)}</div>`;
    }
  }

  function init() {
    document.getElementById('proceedCheckoutBtn')?.addEventListener('click', openCheckout);
    document.getElementById('ordersBtn')?.addEventListener('click', openMyOrders);

    document.getElementById('checkoutForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const items = window.AuraCart.getItems().map((i) => ({ id: i.id, quantity: i.quantity }));
      const totals = window.AuraCart.getTotals();
      const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'COD';
      const headers = { 'Content-Type': 'application/json' };
      const token = window.AuraAuth.getToken();
      if (token) headers.Authorization = `Bearer ${token}`;

      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            items,
            customerName: document.getElementById('chkName').value,
            customerEmail: document.getElementById('chkEmail').value,
            phone: document.getElementById('chkPhone').value,
            shippingAddress: document.getElementById('chkAddress').value,
            paymentMethod,
            couponCode: totals.couponCode
          })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'Failed to place order.');
        }
        window.AuraUtils.closeModal('checkoutModal');
        window.AuraCart.clear();
        renderReceipt(data.order);
        if (typeof window.refreshCatalog === 'function') {
          window.refreshCatalog();
        }
      } catch (err) {
        window.AuraUtils.showToast(err.message, true);
      }
    });
  }

  window.AuraOrders = { init };
})();

