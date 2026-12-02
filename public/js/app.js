// Storefront Catalog, Live Debounced Search, Category Filters & Quick View
(function () {
  let activeCategory = 'All';
  let searchQuery = '';
  let sortBy = '';
  let productsCache = [];

  async function loadCategories() {
    const container = document.getElementById('categoryPills');
    if (!container) return;
    try {
      const res = await fetch('/api/categories');
      const data = await res.json();
      if (!data.success) return;
      container.innerHTML = data.categories.map((cat) => `
        <button class="pill ${cat === activeCategory ? 'active' : ''}" data-category="${window.AuraUtils.escapeHtml(cat)}" type="button">
          ${window.AuraUtils.escapeHtml(cat)}
        </button>
      `).join('');
    } catch {
      // Keep default All button
    }
  }

  async function loadProducts() {
    const grid = document.getElementById('productGrid');
    const countEl = document.getElementById('resultCount');
    if (!grid) return;

    const params = new URLSearchParams();
    if (activeCategory && activeCategory !== 'All') params.set('category', activeCategory);
    if (searchQuery) params.set('search', searchQuery);
    if (sortBy) params.set('sortBy', sortBy);

    try {
      const res = await fetch('/api/products?' + params.toString());
      const data = await res.json();
      if (!data.success) throw new Error('Failed to load catalog.');
      productsCache = data.products || [];
      if (countEl) {
        countEl.textContent = `${productsCache.length} item${productsCache.length === 1 ? '' : 's'}`;
      }
      renderProducts(productsCache);
    } catch (err) {
      grid.innerHTML = `<div class="empty-state">${window.AuraUtils.escapeHtml(err.message)}</div>`;
    }
  }

  function renderProducts(products) {
    const grid = document.getElementById('productGrid');
    const { formatLKR, escapeHtml } = window.AuraUtils;
    if (!products.length) {
      grid.innerHTML = '<div class="empty-state">No products matched your search or filter.</div>';
      return;
    }

    grid.innerHTML = products.map((p) => `
      <article class="product-card" data-id="${p.id}">
        <div class="product-thumb" data-quick-view="${p.id}">
          <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy" />
          <span class="category-tag">${escapeHtml(p.category)}</span>
        </div>
        <div class="product-body">
          <h3 class="product-title" data-quick-view="${p.id}">${escapeHtml(p.name)}</h3>
          <p class="product-desc">${escapeHtml(p.description)}</p>
          <div class="product-meta">
            <span class="rating">&#9733; ${Number(p.rating).toFixed(1)}</span>
            <span>${p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}</span>
          </div>
          <div class="product-footer">
            <span class="price">${formatLKR(p.price)}</span>
            <div class="card-actions">
              <button class="btn-outline-sm btn-sm" type="button" data-quick-view="${p.id}">View</button>
              <button class="btn-primary btn-sm" type="button" data-add-cart="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>Add</button>
            </div>
          </div>
        </div>
      </article>
    `).join('');
  }

  function openQuickView(productId) {
    const product = productsCache.find((p) => p.id === productId);
    if (!product) return;
    const { formatLKR, escapeHtml } = window.AuraUtils;
    document.getElementById('quickViewBody').innerHTML = `
      <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" />
      <div>
        <span class="hero-eyebrow">${escapeHtml(product.category)}</span>
        <h2 style="margin:6px 0 10px;">${escapeHtml(product.name)}</h2>
        <div class="product-meta" style="margin-bottom:14px;">
          <span class="rating">&#9733; ${Number(product.rating).toFixed(1)} Customer Rating</span>
          <span>${product.stock > 0 ? `${product.stock} units available` : 'Out of stock'}</span>
        </div>
        <p style="color:var(--text-muted); margin-bottom:18px;">${escapeHtml(product.description)}</p>
        <div style="font-size:1.5rem; font-weight:700; color:var(--gold-light); margin-bottom:18px;">
          ${formatLKR(product.price)}
        </div>
        <button class="btn-primary full-width" type="button" id="qvAddBtn" ${product.stock <= 0 ? 'disabled' : ''}>
          ${product.stock > 0 ? 'Add to Shopping Bag' : 'Out of Stock'}
        </button>
      </div>
    `;
    document.getElementById('qvAddBtn')?.addEventListener('click', () => {
      window.AuraCart.addItem(product, 1);
      window.AuraUtils.closeModal('quickViewModal');
    });
    window.AuraUtils.openModal('quickViewModal');
  }

  function bindGlobalModals() {
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => window.AuraUtils.closeModal(btn.dataset.close));
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.hidden = true;
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.AuraCart.init();
    window.AuraAuth.init();
    window.AuraOrders.init();
    bindGlobalModals();

    loadCategories();
    loadProducts();
    window.refreshCatalog = loadProducts;

    // Debounced live search
    let debounceTimer;
    document.getElementById('searchInput')?.addEventListener('input', (e) => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        searchQuery = e.target.value.trim();
        loadProducts();
      }, 220);
    });

    document.getElementById('sortSelect')?.addEventListener('change', (e) => {
      sortBy = e.target.value;
      loadProducts();
    });

    document.getElementById('categoryPills')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.pill');
      if (!btn) return;
      activeCategory = btn.dataset.category || 'All';
      document.querySelectorAll('#categoryPills .pill').forEach((el) => {
        el.classList.toggle('active', el === btn);
      });
      loadProducts();
    });

    document.getElementById('productGrid')?.addEventListener('click', (e) => {
      const addBtn = e.target.closest('[data-add-cart]');
      if (addBtn) {
        const product = productsCache.find((p) => p.id === Number(addBtn.dataset.addCart));
        window.AuraCart.addItem(product, 1);
        return;
      }
      const qvTrigger = e.target.closest('[data-quick-view]');
      if (qvTrigger) {
        openQuickView(Number(qvTrigger.dataset.quickView));
      }
    });
  });
})();

