// Shared UI & Currency Helpers + Shopping Bag State
(function () {
  const CART_KEY = 'auraluxe_cart_v1';
  const COUPON_KEY = 'auraluxe_coupon_v1';

  function formatLKR(amount) {
    return 'Rs. ' + Number(amount || 0).toLocaleString('en-LK');
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, isError = false) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast' + (isError ? ' error' : '');
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.hidden = false;
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
  }

  let items = JSON.parse(localStorage.getItem(CART_KEY) || '[]').map((i) => ({
    ...i,
    image: String(i.image || '').replace(/\.svg$/i, '.jpg')
  }));
  let couponCode = localStorage.getItem(COUPON_KEY) || '';

  function save() {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    localStorage.setItem(COUPON_KEY, couponCode);
  }

  function getTotals() {
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const discount = couponCode === 'SAVE10' ? Math.round(subtotal * 0.10) : 0;
    const taxableAmount = Math.max(0, subtotal - discount);
    const shippingFee = items.length === 0 ? 0 : (taxableAmount >= 5000 ? 0 : 350);
    const tax = Math.round(taxableAmount * 0.05);
    const grandTotal = Math.max(0, taxableAmount + shippingFee + tax);
    return { subtotal, discount, shippingFee, tax, grandTotal, couponCode };
  }

  function addItem(product, qty = 1) {
    if (!product || product.stock <= 0) {
      showToast('This product is currently out of stock.', true);
      return;
    }
    const existing = items.find((i) => i.id === product.id);
    if (existing) {
      if (existing.quantity + qty > product.stock) {
        showToast(`Only ${product.stock} units available in stock.`, true);
        return;
      }
      existing.quantity += qty;
    } else {
      items.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        stock: product.stock,
        quantity: Math.min(qty, product.stock)
      });
    }
    save();
    render();
    showToast(`Added "${product.name}" to your bag.`);
  }

  function updateQuantity(productId, delta) {
    const idx = items.findIndex((i) => i.id === productId);
    if (idx === -1) return;
    const nextQty = items[idx].quantity + delta;
    if (nextQty <= 0) {
      items.splice(idx, 1);
    } else if (nextQty > items[idx].stock) {
      showToast(`Maximum stock (${items[idx].stock}) reached.`, true);
      return;
    } else {
      items[idx].quantity = nextQty;
    }
    save();
    render();
  }

  function removeItem(productId) {
    items = items.filter((i) => i.id !== productId);
    save();
    render();
  }

  function clear() {
    items = [];
    couponCode = '';
    const couponInput = document.getElementById('couponInput');
    if (couponInput) couponInput.value = '';
    save();
    render();
  }

  function applyCoupon(code) {
    const normalized = String(code || '').trim().toUpperCase();
    const statusEl = document.getElementById('couponStatus');
    if (!normalized) {
      couponCode = '';
      if (statusEl) statusEl.textContent = '';
    } else if (normalized === 'SAVE10') {
      couponCode = 'SAVE10';
      if (statusEl) {
        statusEl.style.color = 'var(--success)';
        statusEl.textContent = 'Coupon SAVE10 applied (10% off)!';
      }
      showToast('10% discount applied!');
    } else {
      couponCode = '';
      if (statusEl) {
        statusEl.style.color = 'var(--danger)';
        statusEl.textContent = 'Invalid promo code. Try SAVE10.';
      }
      showToast('Invalid promo code. Try SAVE10.', true);
    }
    save();
    render();
  }

  function toggleDrawer(forceOpen) {
    const drawer = document.getElementById('cartDrawer');
    const backdrop = document.getElementById('cartBackdrop');
    if (!drawer || !backdrop) return;
    const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : !drawer.classList.contains('open');
    drawer.classList.toggle('open', shouldOpen);
    backdrop.classList.toggle('open', shouldOpen);
  }

  function render() {
    const badge = document.getElementById('cartBadge');
    const container = document.getElementById('cartItemsContainer');
    const checkoutBtn = document.getElementById('proceedCheckoutBtn');
    const totalCount = items.reduce((s, i) => s + i.quantity, 0);
    if (badge) badge.textContent = String(totalCount);

    if (container) {
      if (items.length === 0) {
        container.innerHTML = '<div class="empty-state">Your shopping bag is empty.<br>Explore our curated collection!</div>';
      } else {
        container.innerHTML = items.map((item) => `
          <div class="cart-item">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" />
            <div class="cart-item-info">
              <h4>${escapeHtml(item.name)}</h4>
              <div class="cart-item-price">${formatLKR(item.price)}</div>
              <button class="remove-btn" type="button" data-remove="${item.id}">Remove</button>
            </div>
            <div class="qty-controls">
              <button class="qty-btn" type="button" data-qty-delta="-1" data-id="${item.id}">-</button>
              <span>${item.quantity}</span>
              <button class="qty-btn" type="button" data-qty-delta="1" data-id="${item.id}">+</button>
            </div>
          </div>
        `).join('');
      }
    }

    const totals = getTotals();
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    set('summarySubtotal', formatLKR(totals.subtotal));
    set('summaryDiscount', '-' + formatLKR(totals.discount));
    set('summaryTax', formatLKR(totals.tax));
    set('summaryShipping', totals.shippingFee === 0 && items.length > 0 ? 'FREE' : formatLKR(totals.shippingFee));
    set('summaryTotal', formatLKR(totals.grandTotal));

    const discountLine = document.getElementById('discountLine');
    if (discountLine) discountLine.hidden = totals.discount === 0;
    if (checkoutBtn) checkoutBtn.disabled = items.length === 0;
  }

  function init() {
    const couponInput = document.getElementById('couponInput');
    if (couponInput && couponCode) {
      couponInput.value = couponCode;
      const statusEl = document.getElementById('couponStatus');
      if (statusEl) statusEl.textContent = 'Coupon SAVE10 applied (10% off)!';
    }

    document.getElementById('cartToggleBtn')?.addEventListener('click', () => toggleDrawer(true));
    document.getElementById('closeCartBtn')?.addEventListener('click', () => toggleDrawer(false));
    document.getElementById('cartBackdrop')?.addEventListener('click', () => toggleDrawer(false));
    document.getElementById('applyCouponBtn')?.addEventListener('click', () => {
      applyCoupon(document.getElementById('couponInput')?.value);
    });

    document.getElementById('cartItemsContainer')?.addEventListener('click', (e) => {
      const qtyBtn = e.target.closest('[data-qty-delta]');
      if (qtyBtn) {
        updateQuantity(Number(qtyBtn.dataset.id), Number(qtyBtn.dataset.qtyDelta));
        return;
      }
      const remBtn = e.target.closest('[data-remove]');
      if (remBtn) {
        removeItem(Number(remBtn.dataset.remove));
      }
    });

    render();
  }

  window.AuraUtils = { formatLKR, escapeHtml, showToast, openModal, closeModal };
  window.AuraCart = {
    init,
    addItem,
    getItems: () => items.slice(),
    getTotals,
    clear,
    toggleDrawer,
    render
  };
})();

