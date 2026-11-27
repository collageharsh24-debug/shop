(() => {
  const {
    MEGA_MENUS,
    HERO_SLIDES,
    BANK_OFFERS,
    MEDAL_BRANDS,
    SHOP_CATEGORIES,
    COUPONS,
    SAMPLE_PINCODES,
    PRODUCTS
  } = window.VELORA_DATA;

  const STORAGE_KEY = 'velora_marketplace_v2';
  const NAV_TABS = ['Men', 'Women', 'Kids', 'Home & Living', 'Beauty', 'Studio'];

  const saved = (() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
      return {};
    }
  })();

  const state = {
    gender: 'All',
    department: 'All',
    categories: new Set(),
    brands: new Set(),
    maxPrice: 5000,
    color: '',
    minDiscount: 0,
    search: '',
    sortBy: 'recommended',
    heroIndex: 0,
    bag: Array.isArray(saved.bag) ? saved.bag : [],
    wishlist: Array.isArray(saved.wishlist) ? saved.wishlist : [],
    couponCode: typeof saved.couponCode === 'string' ? saved.couponCode : '',
    orders: Array.isArray(saved.orders) ? saved.orders : [],
    bagStep: 'bag',
    placedOrderId: '',
    modal: { productId: null, imgIdx: 0, size: '', showChart: false, pincode: '380015', pinMsg: 'Get it by Tomorrow, 9 PM (Ahmedabad - 380015) • Cash on Delivery available', pinErr: '' }
  };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const formatINR = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
  const discountPct = (p) => (p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0);
  const formatReviews = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));
  const getProduct = (id) => PRODUCTS.find((p) => p.id === id);

  function fallbackImg(brand, hex = '#FF3F6C') {
    const safe = String(brand || 'VELORA').replace(/[<>&"']/g, '');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800"><rect width="600" height="800" fill="#F5F5F6"/><circle cx="300" cy="340" r="140" fill="${hex}" fill-opacity="0.15"/><path d="M210 250 L265 225 Q300 245 335 225 L390 250 L440 310 L400 355 L375 335 L375 510 L225 510 L225 335 L200 355 L160 310 Z" fill="${hex}" fill-opacity="0.88"/><text x="300" y="615" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="700" fill="#282C3F">${safe}</text><text x="300" y="652" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#535766">VELORA STUDIO</text></svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  window.__veloraImgErr = (imgEl, brand, hex) => {
    if (imgEl.dataset.fallbackApplied) return;
    imgEl.dataset.fallbackApplied = '1';
    imgEl.src = fallbackImg(brand, hex);
  };

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      bag: state.bag,
      wishlist: state.wishlist,
      couponCode: state.couponCode,
      orders: state.orders
    }));
  }

  function showToast(msg) {
    const wrap = $('toastWrap');
    const div = document.createElement('div');
    div.className = 'toast';
    div.textContent = msg;
    wrap.appendChild(div);
    setTimeout(() => div.remove(), 2500);
  }

  // Navigation & Mega Menus
  function renderNavbar() {
    $('navTabs').innerHTML = NAV_TABS.map((tab) => {
      const cols = MEGA_MENUS[tab] || [];
      const active = state.gender === tab || state.department === tab;
      return `
        <div class="nav-tab-wrap">
          <button class="nav-tab-btn ${active ? 'active' : ''}" data-nav-tab="${esc(tab)}">
            ${esc(tab)}
            ${tab === 'Studio' ? '<span class="studio-new">NEW</span>' : ''}
          </button>
          <div class="mega-menu">
            ${cols.map((col) => `
              <div class="mega-col">
                <h4>${esc(col.heading)}</h4>
                <ul>
                  ${col.items.map((item) => `
                    <li>
                      <button class="mega-link"
                        data-mega-gender="${esc(item.gender || '')}"
                        data-mega-cat="${esc(item.category || '')}"
                        data-mega-dept="${esc(item.department || '')}">
                        ${esc(item.label)}
                      </button>
                    </li>
                  `).join('')}
                </ul>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }).join('');

    $('mobileNav').innerHTML = NAV_TABS.map((tab) =>
      `<button class="mobile-nav-btn" data-nav-tab="${esc(tab)}">${esc(tab)}</button>`
    ).join('');
  }

  // Hero Carousel + Bank Strip + Brands + Categories
  function renderMerchandising() {
    $('heroCarousel').innerHTML = `
      ${HERO_SLIDES.map((s, idx) => `
        <div class="hero-slide ${idx === state.heroIndex ? 'active' : ''}" style="background:${s.bg}">
          <div>
            <span class="hero-eyebrow" style="color:${s.accentHex}">${esc(s.eyebrow)}</span>
            <h1>${esc(s.title)}</h1>
            <p>${esc(s.subtitle)}</p>
            <div class="hero-cta-row">
              <button class="btn-primary" data-quick-cat="${esc(s.targetCategory)}">${esc(s.ctaText)}</button>
              <div class="hero-offer-pill">
                <strong>${esc(s.badgeTitle)}</strong>
                <span>${esc(s.badgeSub)}</span>
              </div>
            </div>
          </div>
          <div class="hero-img-box">
            <img src="${s.image}" alt="${esc(s.title)}" onerror="window.__veloraImgErr(this, 'VELORA', '${s.accentHex}')" />
          </div>
        </div>
      `).join('')}
      <button class="hero-arrow prev" id="heroPrevBtn" aria-label="Previous slide">&#10094;</button>
      <button class="hero-arrow next" id="heroNextBtn" aria-label="Next slide">&#10095;</button>
      <div class="hero-dots">
        ${HERO_SLIDES.map((_, i) => `<button class="hero-dot ${i === state.heroIndex ? 'active' : ''}" data-hero-dot="${i}" aria-label="Slide ${i + 1}"></button>`).join('')}
      </div>
    `;

    $('bankStrip').innerHTML = BANK_OFFERS.map((b) => `
      <div class="bank-card">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#03A685" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
        <div><strong>${esc(b.bank)}: </strong><span>${esc(b.offer)}</span></div>
      </div>
    `).join('');

    $('medalBrandsGrid').innerHTML = MEDAL_BRANDS.map((m) => `
      <button class="brand-card" data-quick-brand="${esc(m.brand)}">
        <div class="brand-card-media">
          <img src="${m.image}" alt="${esc(m.brand)}" loading="lazy" onerror="window.__veloraImgErr(this, '${esc(m.brand)}', '#FF3F6C')" />
        </div>
        <div class="brand-card-body">
          <strong>${esc(m.brand)}</strong>
          <span>${esc(m.tagline)}</span>
          <div class="discount-pill">${esc(m.discount)}</div>
        </div>
      </button>
    `).join('');

    $('shopCategoryGrid').innerHTML = SHOP_CATEGORIES.map((c) => `
      <button class="cat-card" data-quick-cat="${esc(c.title)}">
        <div class="cat-card-media">
          <img src="${c.image}" alt="${esc(c.title)}" loading="lazy" onerror="window.__veloraImgErr(this, '${esc(c.title)}', '#FF3F6C')" />
        </div>
        <div class="cat-card-foot">
          <p>${esc(c.title)}</p>
          <span>${esc(c.discount)}</span>
        </div>
      </button>
    `).join('');
  }

  function setHeroSlide(idx) {
    state.heroIndex = (idx + HERO_SLIDES.length) % HERO_SLIDES.length;
    document.querySelectorAll('.hero-slide').forEach((el, i) => el.classList.toggle('active', i === state.heroIndex));
    document.querySelectorAll('.hero-dot').forEach((el, i) => el.classList.toggle('active', i === state.heroIndex));
  }

  // Filters & PLP
  function renderFilters() {
    const genders = ['All', 'Men', 'Women', 'Kids', 'Unisex'];
    $('genderFilterList').innerHTML = genders.map((g) => `
      <label class="filter-row">
        <input type="radio" name="genderFilter" value="${g}" ${state.gender === g ? 'checked' : ''} />
        <span>${g}</span>
      </label>
    `).join('');

    const categories = Array.from(new Set(PRODUCTS.map((p) => p.category))).sort();
    $('categoryFilterList').innerHTML = categories.map((cat) => {
      const cnt = PRODUCTS.filter((p) => p.category === cat).length;
      return `
        <label class="filter-row">
          <input type="checkbox" data-filter-cat="${esc(cat)}" ${state.categories.has(cat) ? 'checked' : ''} />
          <span>${esc(cat)}</span>
          <span class="cnt">(${cnt})</span>
        </label>
      `;
    }).join('');

    const brands = Array.from(new Set(PRODUCTS.map((p) => p.brand))).sort();
    $('brandFilterList').innerHTML = brands.map((b) => {
      const cnt = PRODUCTS.filter((p) => p.brand === b).length;
      return `
        <label class="filter-row">
          <input type="checkbox" data-filter-brand="${esc(b)}" ${state.brands.has(b) ? 'checked' : ''} />
          <span>${esc(b)}</span>
          <span class="cnt">(${cnt})</span>
        </label>
      `;
    }).join('');

    const colorMap = new Map();
    PRODUCTS.forEach((p) => colorMap.set(p.color.name, p.color.hex));
    $('colorFilterList').innerHTML = Array.from(colorMap.entries()).map(([name, hex]) => `
      <button class="color-chip ${state.color === name ? 'active' : ''}" data-filter-color="${esc(name)}">
        <span class="color-dot" style="background:${hex}"></span>
        ${esc(name)}
      </button>
    `).join('');

    const discounts = [0, 10, 30, 40, 50];
    $('discountFilterList').innerHTML = discounts.map((d) => `
      <label class="filter-row">
        <input type="radio" name="discountFilter" value="${d}" ${state.minDiscount === d ? 'checked' : ''} />
        <span>${d === 0 ? 'All Discounts' : `${d}% and above`}</span>
      </label>
    `).join('');

    $('priceRangeInput').value = state.maxPrice;
    $('priceRangeValue').textContent = `Up to ${formatINR(state.maxPrice)}`;
  }

  function getFilteredProducts() {
    const q = state.search.trim().toLowerCase();
    const list = PRODUCTS.filter((p) => {
      if (state.gender !== 'All' && p.gender !== state.gender) return false;
      if (state.department !== 'All' && p.department !== state.department) return false;
      if (state.categories.size > 0 && !state.categories.has(p.category)) return false;
      if (state.brands.size > 0 && !state.brands.has(p.brand)) return false;
      if (p.price > state.maxPrice) return false;
      if (state.color && p.color.name !== state.color) return false;
      if (discountPct(p) < state.minDiscount) return false;
      if (q && !`${p.brand} ${p.title} ${p.category} ${p.department} ${p.color.name}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const sorted = [...list];
    if (state.sortBy === 'popularity') sorted.sort((a, b) => b.popularity - a.popularity);
    if (state.sortBy === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    if (state.sortBy === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    if (state.sortBy === 'discount') sorted.sort((a, b) => discountPct(b) - discountPct(a));
    return sorted;
  }

  function renderActiveChips() {
    const chips = [];
    if (state.gender !== 'All') chips.push({ k: 'gender', l: `Gender: ${state.gender}` });
    if (state.department !== 'All') chips.push({ k: 'dept', l: state.department });
    state.categories.forEach((c) => chips.push({ k: 'cat', v: c, l: c }));
    state.brands.forEach((b) => chips.push({ k: 'brand', v: b, l: b }));
    if (state.maxPrice < 5000) chips.push({ k: 'price', l: `Under ${formatINR(state.maxPrice)}` });
    if (state.color) chips.push({ k: 'color', l: `Color: ${state.color}` });
    if (state.minDiscount > 0) chips.push({ k: 'discount', l: `${state.minDiscount}%+ Off` });
    if (state.search.trim()) chips.push({ k: 'search', l: `"${state.search.trim()}"` });

    $('activeChips').innerHTML = chips.map((c) => `
      <button class="filter-chip" data-rm-chip="${c.k}" data-rm-val="${esc(c.v || '')}">
        ${esc(c.l)} <span>&times;</span>
      </button>
    `).join('');
  }

  function renderProducts() {
    const items = getFilteredProducts();
    $('itemsCountLabel').textContent = `Showing ${items.length} ${items.length === 1 ? 'item' : 'items'}`;
    renderActiveChips();

    const grid = $('productsGrid');
    const empty = $('emptyCatalogBox');
    if (items.length === 0) {
      grid.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }

    empty.classList.add('hidden');
    grid.innerHTML = items.map((p) => {
      const off = discountPct(p);
      const wished = state.wishlist.includes(p.id);
      return `
        <article class="product-card">
          <div class="card-media" data-open-product="${p.id}">
            <img src="${p.images[0]}" alt="${esc(p.title)}" loading="lazy" onerror="window.__veloraImgErr(this, '${esc(p.brand)}', '${p.color.hex}')" />
            ${p.badge ? `<span class="card-badge">${esc(p.badge)}</span>` : ''}
            <div class="card-hover-icons">
              <button class="circle-icon-btn ${wished ? 'wished' : ''}" data-toggle-wish="${p.id}" aria-label="Wishlist">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="${wished ? '#FF3F6C' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
              </button>
              <button class="circle-icon-btn quick-view-btn" data-open-product="${p.id}" aria-label="Quick view">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
            </div>
            <div class="rating-pill">
              <span>${p.rating.toFixed(1)}</span>
              <span class="star">&#9733;</span>
              <span class="rev">| ${formatReviews(p.reviews)}</span>
            </div>
            <div class="card-quick-size">
              <span class="quick-size-title">QUICK ADD SIZE</span>
              <div class="quick-size-pills">
                ${p.sizes.map((sz) => `<button class="quick-size-pill" data-quick-add="${p.id}" data-size="${esc(sz)}">${esc(sz)}</button>`).join('')}
              </div>
            </div>
          </div>
          <div class="card-body" data-open-product="${p.id}">
            <div class="card-brand">${esc(p.brand)}</div>
            <div class="card-title" title="${esc(p.title)}">${esc(p.title)}</div>
            <div class="card-price-row">
              <span class="price-now">${formatINR(p.price)}</span>
              <span class="price-mrp">${formatINR(p.mrp)}</span>
              ${off > 0 ? `<span class="price-off">(${off}% OFF)</span>` : ''}
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function applyQuickFilter({ gender, category, brand, department }) {
    state.gender = gender || 'All';
    state.department = department || 'All';
    state.categories = new Set(category && category !== 'All' ? [category] : []);
    state.brands = new Set(brand ? [brand] : []);
    state.maxPrice = 5000;
    state.color = '';
    state.minDiscount = 0;
    state.search = '';
    $('searchInput').value = '';
    $('searchClearBtn').classList.add('hidden');
    renderNavbar();
    renderFilters();
    renderProducts();
    $('plpSection').scrollIntoView({ behavior: 'smooth' });
  }

  function resetAllFilters() {
    applyQuickFilter({});
  }

  // Badges & Totals
  function updateBadges() {
    const bagCnt = state.bag.reduce((s, i) => s + i.qty, 0);
    const setBadge = (id, count) => {
      const el = $(id);
      el.textContent = count;
      el.classList.toggle('hidden', count === 0);
    };
    setBadge('bagBadge', bagCnt);
    setBadge('wishlistBadge', state.wishlist.length);
    setBadge('ordersBadge', state.orders.length);
  }

  function computeTotals() {
    let totalMrp = 0;
    let subtotal = 0;
    state.bag.forEach((item) => {
      const p = getProduct(item.productId);
      if (!p) return;
      totalMrp += p.mrp * item.qty;
      subtotal += p.price * item.qty;
    });
    const mrpDiscount = totalMrp - subtotal;
    let couponDiscount = 0;
    let freeShip = false;

    const rule = COUPONS.find((c) => c.code === state.couponCode);
    if (rule && subtotal >= rule.minCartValue) {
      if (rule.type === 'flat') couponDiscount = rule.value;
      if (rule.type === 'percent') couponDiscount = Math.round((subtotal * rule.value) / 100);
      if (rule.type === 'freeship') freeShip = true;
    }

    const FREE_LIMIT = 999;
    const convenienceFee = subtotal === 0 || subtotal >= FREE_LIMIT || freeShip ? 0 : 79;
    const grandTotal = Math.max(0, subtotal - couponDiscount + convenienceFee);
    const remaining = Math.max(0, FREE_LIMIT - subtotal);
    const progress = Math.min(100, Math.round((subtotal / FREE_LIMIT) * 100));

    return { totalMrp, subtotal, mrpDiscount, couponDiscount, convenienceFee, grandTotal, remaining, progress };
  }

  function addToBag(productId, size) {
    const p = getProduct(productId);
    if (!p) return;
    const chosen = size || p.sizes[0];
    const existing = state.bag.find((i) => i.productId === productId && i.size === chosen);
    if (existing) existing.qty += 1;
    else state.bag.push({ productId, size: chosen, qty: 1 });
    persist();
    updateBadges();
    renderBagDrawer();
    showToast(`Added ${p.brand} (${chosen}) to Bag`);
  }

  function toggleWishlist(productId) {
    const idx = state.wishlist.indexOf(productId);
    if (idx > -1) {
      state.wishlist.splice(idx, 1);
      showToast('Removed from Wishlist');
    } else {
      state.wishlist.push(productId);
      showToast('Saved to Wishlist');
    }
    persist();
    updateBadges();
    renderProducts();
    renderWishlistDrawer();
    if (state.modal.productId === productId) renderProductModal();
  }

  // Overlays & Modals
  function closeOverlays() {
    $('backdrop').classList.add('hidden');
    $('productModal').classList.add('hidden');
    $('bagDrawer').classList.add('hidden');
    $('wishlistDrawer').classList.add('hidden');
    $('profileDrawer').classList.add('hidden');
    $('filterSidebar').classList.remove('open');
    document.body.style.overflow = '';
  }

  function openPanel(el) {
    closeOverlays();
    $('backdrop').classList.remove('hidden');
    el.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function openProductModal(productId) {
    const p = getProduct(productId);
    if (!p) return;
    state.modal.productId = productId;
    state.modal.imgIdx = 0;
    state.modal.size = p.sizes[0];
    state.modal.showChart = false;
    renderProductModal();
    openPanel($('productModal'));
  }

  function renderProductModal() {
    const p = getProduct(state.modal.productId);
    if (!p) return;
    const off = discountPct(p);
    const wished = state.wishlist.includes(p.id);
    const imgUrl = p.images[state.modal.imgIdx] || p.images[0];
    const bagCount = state.bag.reduce((s, i) => s + i.qty, 0);

    $('productModalContent').innerHTML = `
      <div class="modal-mobile-bar">
        <div class="modal-mobile-left">
          <button class="modal-back-btn" id="modalBackBtn" aria-label="Back to catalog">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m15 18-6-6 6-6"/></svg>
          </button>
          <div class="modal-mobile-title">
            <strong>${esc(p.brand)}</strong>
            <span>${esc(p.title)}</span>
          </div>
        </div>
        <div class="modal-mobile-actions">
          <button class="circle-icon-btn ${wished ? 'wished' : ''}" data-modal-wish-top="${p.id}" aria-label="Wishlist">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="${wished ? '#FF3F6C' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
          </button>
          <button class="circle-icon-btn" id="modalOpenBagBtn" aria-label="Open Bag" style="position:relative">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
            ${bagCount > 0 ? `<span class="badge">${bagCount}</span>` : ''}
          </button>
        </div>
      </div>

      <div class="modal-grid">
        <div>
          <div class="modal-main-img">
            <img src="${imgUrl}" alt="${esc(p.title)}" onerror="window.__veloraImgErr(this, '${esc(p.brand)}', '${p.color.hex}')" />
          </div>
          ${p.images.length > 1 ? `
            <div class="modal-thumbs">
              ${p.images.map((src, idx) => `
                <button class="modal-thumb-btn ${idx === state.modal.imgIdx ? 'active' : ''}" data-modal-img="${idx}">
                  <img src="${src}" alt="View ${idx + 1}" onerror="window.__veloraImgErr(this, '${esc(p.brand)}', '${p.color.hex}')" />
                </button>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <div>
          <div class="modal-brand">${esc(p.brand)}</div>
          <div class="modal-title">${esc(p.title)}</div>
          <div class="modal-rating-badge">
            <span>${p.rating.toFixed(1)}</span>
            <span style="color:#03A685">&#9733;</span>
            <span style="color:#535766;font-weight:500">| ${formatReviews(p.reviews)} Verified Ratings</span>
          </div>

          <div class="modal-price-wrap">
            <div class="card-price-row">
              <span class="price-now">${formatINR(p.price)}</span>
              <span class="price-mrp">MRP ${formatINR(p.mrp)}</span>
              ${off > 0 ? `<span style="color:#FF905A;font-weight:800">(${off}% OFF)</span>` : ''}
            </div>
            <span class="tax-label">inclusive of all taxes</span>
          </div>

          <div class="size-header">
            <span>SELECT SIZE</span>
            <button class="clear-link" id="toggleSizeChartBtn">${state.modal.showChart ? 'HIDE SIZE CHART' : 'SIZE CHART &rsaquo;'}</button>
          </div>
          <div class="size-pills">
            ${p.sizes.map((sz) => `
              <button class="size-pill ${sz === state.modal.size ? 'active' : ''}" data-modal-size="${esc(sz)}">${esc(sz)}</button>
            `).join('')}
          </div>

          ${state.modal.showChart ? `
            <div class="size-chart-box">
              <strong>Indian Standard Size Guide (inches)</strong>
              <table>
                <thead><tr><th>Size</th><th>Chest/Bust</th><th>Waist</th><th>Length</th></tr></thead>
                <tbody>
                  <tr><td>S</td><td>38"</td><td>30"</td><td>27.5"</td></tr>
                  <tr><td>M</td><td>40"</td><td>32"</td><td>28.5"</td></tr>
                  <tr><td>L</td><td>42"</td><td>34"</td><td>29.5"</td></tr>
                  <tr><td>XL</td><td>44"</td><td>36"</td><td>30.5"</td></tr>
                  <tr><td>XXL</td><td>46"</td><td>38"</td><td>31.5"</td></tr>
                </tbody>
              </table>
            </div>
          ` : ''}

          <div class="modal-cta-grid">
            <button class="btn-primary" id="modalAddBagBtn">ADD TO BAG</button>
            <button class="btn-outline" id="modalWishBtn">${wished ? 'WISHLISTED &#9829;' : 'WISHLIST &#9825;'}</button>
          </div>

          <div class="pincode-section">
            <strong style="font-size:0.76rem;letter-spacing:0.04em">DELIVERY OPTIONS</strong>
            <div class="pincode-form">
              <input type="text" id="pincodeInput" maxlength="6" value="${esc(state.modal.pincode)}" placeholder="Enter 6-digit pincode" />
              <button class="btn-outline" id="checkPinBtn" style="color:#FF3F6C;border-color:#FF3F6C">Check</button>
            </div>
            <div class="sample-pins">
              <span>Try:</span>
              ${SAMPLE_PINCODES.map((sp) => `<button class="sample-pin-btn" data-sample-pin="${sp.code}">${sp.code} (${sp.city})</button>`).join('')}
            </div>
            ${state.modal.pinErr ? `<p class="pincode-msg err">${esc(state.modal.pinErr)}</p>` : ''}
            ${state.modal.pinMsg ? `<p class="pincode-msg">&#10003; ${esc(state.modal.pinMsg)}</p>` : ''}
          </div>

          <div class="specs-grid">
            <div><strong>Material / Specs</strong>${esc(p.specs.fabric)}</div>
            <div><strong>Fit &amp; Silhouette</strong>${esc(p.specs.fit)}</div>
            <div><strong>Wash &amp; Care</strong>${esc(p.specs.care)}</div>
            <div><strong>Origin</strong>${esc(p.specs.origin)}</div>
          </div>
        </div>
      </div>

      <div class="modal-sticky-footer">
        <button class="btn-outline" id="modalStickyWishBtn">${wished ? 'WISHLISTED &#9829;' : 'WISHLIST &#9825;'}</button>
        <button class="btn-primary" id="modalStickyBagBtn">ADD TO BAG</button>
      </div>
    `;
  }

  // Bag, Wishlist & Profile Drawers
  function renderBagDrawer() {
    const count = state.bag.reduce((s, i) => s + i.qty, 0);
    $('bagHeaderCount').textContent = `(${count})`;
    const shipBar = $('freeShippingBar');
    const body = $('bagDrawerBody');
    const foot = $('bagDrawerFoot');

    if (state.bagStep === 'done') {
      shipBar.classList.add('hidden');
      foot.classList.add('hidden');
      body.innerHTML = `
        <div class="empty-box" style="background:#fff;border:none">
          <div style="font-size:2.5rem;color:#03A685">&#10003;</div>
          <h3>Order Placed Successfully!</h3>
          <p>Order <strong>#${esc(state.placedOrderId)}</strong> is confirmed and arriving in 2 days.</p>
          <button class="btn-primary" id="continueShopBtn">Continue Shopping</button>
        </div>
      `;
      return;
    }

    if (state.bag.length === 0) {
      shipBar.classList.add('hidden');
      foot.classList.add('hidden');
      body.innerHTML = `
        <div class="empty-box">
          <h3>Hey, it feels so light!</h3>
          <p>There is nothing in your bag. Let's add some items.</p>
        </div>
      `;
      return;
    }

    const t = computeTotals();
    if (state.bagStep === 'address') {
      shipBar.classList.add('hidden');
      foot.classList.add('hidden');
      body.innerHTML = `
        <form id="checkoutForm" style="display:flex;flex-direction:column;gap:0.9rem">
          <button type="button" class="clear-link" id="backToBagBtn" style="text-align:left">&larr; Back to Bag</button>
          <div>
            <label style="display:block;font-size:0.75rem;font-weight:800;margin-bottom:0.35rem">DELIVERY ADDRESS</label>
            <textarea required id="addrInput" rows="3" style="width:100%;border:1px solid #D4D5D9;border-radius:5px;padding:0.6rem;font-size:0.84rem">402, Riverfront Residency, Satellite, Ahmedabad - 380015</textarea>
          </div>
          <div>
            <label style="display:block;font-size:0.75rem;font-weight:800;margin-bottom:0.35rem">PAYMENT MODE</label>
            <div style="display:flex;flex-direction:column;gap:0.45rem;font-size:0.84rem;font-weight:600">
              <label style="border:1px solid #EAEAEC;padding:0.55rem;border-radius:5px"><input type="radio" name="payMode" value="UPI (GPay / PhonePe)" checked /> UPI (GPay / PhonePe)</label>
              <label style="border:1px solid #EAEAEC;padding:0.55rem;border-radius:5px"><input type="radio" name="payMode" value="HDFC / ICICI Card" /> HDFC / ICICI Card (10% Offer)</label>
              <label style="border:1px solid #EAEAEC;padding:0.55rem;border-radius:5px"><input type="radio" name="payMode" value="Cash on Delivery" /> Cash on Delivery (COD)</label>
            </div>
          </div>
          <button type="submit" class="btn-primary" style="width:100%">Confirm Order &bull; ${formatINR(t.grandTotal)}</button>
        </form>
      `;
      return;
    }

    shipBar.classList.remove('hidden');
    shipBar.innerHTML = `
      <div>${t.remaining === 0 ? '<span style="color:#03A685">&#10003; Yay! Free Express Delivery unlocked!</span>' : `Add <span style="color:#FF3F6C">${formatINR(t.remaining)}</span> more for FREE delivery`}</div>
      <div class="shipping-track"><div class="shipping-fill" style="width:${t.progress}%"></div></div>
    `;

    body.innerHTML = state.bag.map((item, idx) => {
      const p = getProduct(item.productId);
      if (!p) return '';
      return `
        <div class="drawer-item">
          <img src="${p.images[0]}" alt="${esc(p.title)}" onerror="window.__veloraImgErr(this, '${esc(p.brand)}', '${p.color.hex}')" />
          <div class="drawer-item-info">
            <div class="drawer-item-top">
              <strong>${esc(p.brand)}</strong>
              <button class="clear-link" data-bag-rm="${idx}">Remove</button>
            </div>
            <p>${esc(p.title)}</p>
            <div class="drawer-controls">
              <select class="drawer-select" data-bag-sz="${idx}">
                ${p.sizes.map((s) => `<option value="${esc(s)}" ${s === item.size ? 'selected' : ''}>Size: ${esc(s)}</option>`).join('')}
              </select>
              <div class="qty-box">
                <button data-bag-qty="${idx}" data-delta="-1">-</button>
                <span>${item.qty}</span>
                <button data-bag-qty="${idx}" data-delta="1">+</button>
              </div>
            </div>
            <div class="card-price-row">
              <span class="price-now">${formatINR(p.price * item.qty)}</span>
              <span class="price-mrp">${formatINR(p.mrp * item.qty)}</span>
            </div>
          </div>
        </div>
      `;
    }).join('');

    foot.classList.remove('hidden');
    foot.innerHTML = `
      <div class="coupon-row">
        <input type="text" id="couponInput" placeholder="Coupon (MYNTRA200)" value="${esc(state.couponCode)}" ${state.couponCode ? 'disabled' : ''} />
        ${state.couponCode
          ? '<button class="btn-outline" id="removeCouponBtn" style="color:#FF3F6C;border-color:#FF3F6C">Remove</button>'
          : '<button class="btn-outline" id="applyCouponBtn" style="color:#FF3F6C;border-color:#FF3F6C">Apply</button>'}
      </div>
      ${!state.couponCode ? `
        <div class="coupon-pills">
          ${COUPONS.map((c) => `<button class="coupon-pill" data-apply-coupon="${c.code}" title="${esc(c.description)}">${c.code}</button>`).join('')}
        </div>
      ` : ''}
      <div class="price-breakdown">
        <div class="price-line"><span>Total MRP</span><span>${formatINR(t.totalMrp)}</span></div>
        <div class="price-line"><span>Discount on MRP</span><span class="green-val">-${formatINR(t.mrpDiscount)}</span></div>
        ${t.couponDiscount > 0 ? `<div class="price-line"><span>Coupon (${esc(state.couponCode)})</span><span class="green-val">-${formatINR(t.couponDiscount)}</span></div>` : ''}
        <div class="price-line"><span>Convenience Fee</span><span class="${t.convenienceFee === 0 ? 'green-val' : ''}">${t.convenienceFee === 0 ? 'FREE' : formatINR(t.convenienceFee)}</span></div>
        <div class="price-line total"><span>Total Amount</span><span>${formatINR(t.grandTotal)}</span></div>
      </div>
      <button class="btn-primary" id="placeOrderBtn" style="width:100%;margin-top:0.85rem">Place Order</button>
    `;
  }

  function renderWishlistDrawer() {
    $('wishlistHeaderCount').textContent = `(${state.wishlist.length})`;
    const body = $('wishlistDrawerBody');
    if (state.wishlist.length === 0) {
      body.innerHTML = `<div class="empty-box"><h3>Your wishlist is empty</h3><p>Tap the heart icon on any product to save it here.</p></div>`;
      return;
    }
    body.innerHTML = state.wishlist.map((id) => {
      const p = getProduct(id);
      if (!p) return '';
      return `
        <div class="drawer-item">
          <img src="${p.images[0]}" alt="${esc(p.title)}" onerror="window.__veloraImgErr(this, '${esc(p.brand)}', '${p.color.hex}')" />
          <div class="drawer-item-info">
            <div class="drawer-item-top">
              <strong>${esc(p.brand)}</strong>
              <button class="clear-link" data-toggle-wish="${p.id}">Remove</button>
            </div>
            <p>${esc(p.title)}</p>
            <div class="card-price-row">
              <span class="price-now">${formatINR(p.price)}</span>
              <span class="price-mrp">${formatINR(p.mrp)}</span>
            </div>
            <button class="btn-primary" data-move-bag="${p.id}" style="margin-top:0.55rem;padding:0.4rem 0.75rem;font-size:0.7rem">Move to Bag</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderProfileDrawer() {
    $('profileDrawerBody').innerHTML = `
      <div style="background:#F5F5F6;border:1px solid #EAEAEC;border-radius:8px;padding:1rem">
        <strong style="font-size:0.92rem">Hello, Velora Insider</strong>
        <p style="font-size:0.78rem;color:#535766;margin-top:0.2rem">+91 98765 43210 &bull; Ahmedabad, 380015</p>
        <span class="discount-pill" style="margin-top:0.5rem">INSIDER TIER &bull; FREE EXPRESS SHIPPING</span>
      </div>
      <h4 style="font-size:0.76rem;letter-spacing:0.05em;margin-top:0.5rem">RECENT ORDERS (${state.orders.length})</h4>
      ${state.orders.length === 0
        ? `<div class="empty-box"><h3>No orders yet</h3><p>Orders you place from your bag will appear here.</p></div>`
        : state.orders.map((o) => `
          <div style="border:1px solid #EAEAEC;border-radius:8px;padding:0.85rem;font-size:0.8rem">
            <div style="display:flex;justify-content:space-between;font-weight:800">
              <span>Order #${esc(o.id)}</span>
              <span style="color:#03A685">${esc(o.status)}</span>
            </div>
            <p style="color:#535766;margin-top:0.25rem">${esc(o.date)} &bull; ${esc(o.paymentMethod)}</p>
            <p style="font-weight:700;margin-top:0.25rem">${o.itemsCount} item(s) &bull; ${formatINR(o.totalAmount)}</p>
            <p style="color:#535766;font-size:0.74rem;margin-top:0.2rem">Deliver to: ${esc(o.address)}</p>
          </div>
        `).join('')}
    `;
  }

  // Live Search Suggestions
  function initSearch() {
    const input = $('searchInput');
    const clearBtn = $('searchClearBtn');
    const dd = $('searchDropdown');

    const updateDD = () => {
      const q = input.value.trim().toLowerCase();
      clearBtn.classList.toggle('hidden', q.length === 0);
      if (!q) {
        dd.classList.add('hidden');
        return;
      }
      const matches = PRODUCTS.filter((p) =>
        `${p.brand} ${p.title} ${p.category} ${p.department}`.toLowerCase().includes(q)
      ).slice(0, 6);

      dd.innerHTML = matches.length === 0
        ? `<div style="padding:0.75rem 1rem;font-size:0.82rem;color:#535766">No styles found for "${esc(q)}"</div>`
        : matches.map((p) => `
          <button class="search-suggestion" data-open-product="${p.id}">
            <img src="${p.images[0]}" alt="${esc(p.title)}" onerror="window.__veloraImgErr(this, '${esc(p.brand)}', '${p.color.hex}')" />
            <div class="search-sug-text">
              <strong>${esc(p.brand)}</strong>
              <span>${esc(p.title)}</span>
            </div>
            <span class="search-sug-price">${formatINR(p.price)}</span>
          </button>
        `).join('');
      dd.classList.remove('hidden');
    };

    input.addEventListener('input', () => {
      state.search = input.value;
      renderProducts();
      updateDD();
    });

    clearBtn.addEventListener('click', () => {
      input.value = '';
      state.search = '';
      clearBtn.classList.add('hidden');
      dd.classList.add('hidden');
      renderProducts();
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-box')) dd.classList.add('hidden');
    });
  }

  function applyCouponCode(raw) {
    const code = String(raw || '').trim().toUpperCase();
    const rule = COUPONS.find((c) => c.code === code);
    const t = computeTotals();
    if (!rule) {
      showToast('Invalid coupon. Try MYNTRA200 or VELORA20');
      return;
    }
    if (t.subtotal < rule.minCartValue) {
      showToast(`Add ${formatINR(rule.minCartValue - t.subtotal)} more for ${code}`);
      return;
    }
    state.couponCode = code;
    persist();
    renderBagDrawer();
    showToast(`Coupon ${code} applied!`);
  }

  // Event Delegation
  function bindEvents() {
    document.addEventListener('click', (e) => {
      const navTab = e.target.closest('[data-nav-tab]');
      if (navTab) {
        const tab = navTab.dataset.navTab;
        $('mobileNav').classList.add('hidden');
        if (tab === 'Men' || tab === 'Women' || tab === 'Kids') applyQuickFilter({ gender: tab });
        else if (tab === 'Home & Living' || tab === 'Beauty') applyQuickFilter({ department: tab });
        else applyQuickFilter({});
        return;
      }

      const mega = e.target.closest('.mega-link');
      if (mega) {
        applyQuickFilter({
          gender: mega.dataset.megaGender || undefined,
          category: mega.dataset.megaCat || undefined,
          department: mega.dataset.megaDept || undefined
        });
        return;
      }

      const qBrand = e.target.closest('[data-quick-brand]');
      if (qBrand) {
        applyQuickFilter({ brand: qBrand.dataset.quickBrand });
        return;
      }

      const qCat = e.target.closest('[data-quick-cat]');
      if (qCat) {
        applyQuickFilter({ category: qCat.dataset.quickCat });
        return;
      }

      const qGender = e.target.closest('[data-quick-gender]');
      if (qGender) {
        applyQuickFilter({ gender: qGender.dataset.quickGender });
        return;
      }

      const qDept = e.target.closest('[data-quick-dept]');
      if (qDept) {
        applyQuickFilter({ department: qDept.dataset.quickDept });
        return;
      }

      if (e.target.id === 'heroPrevBtn') { setHeroSlide(state.heroIndex - 1); return; }
      if (e.target.id === 'heroNextBtn') { setHeroSlide(state.heroIndex + 1); return; }
      const dot = e.target.closest('[data-hero-dot]');
      if (dot) { setHeroSlide(Number(dot.dataset.heroDot)); return; }

      const wishBtn = e.target.closest('[data-toggle-wish]');
      if (wishBtn) {
        e.stopPropagation();
        toggleWishlist(wishBtn.dataset.toggleWish);
        return;
      }

      const quickAdd = e.target.closest('[data-quick-add]');
      if (quickAdd) {
        e.stopPropagation();
        addToBag(quickAdd.dataset.quickAdd, quickAdd.dataset.size);
        return;
      }

      const openProd = e.target.closest('[data-open-product]');
      if (openProd) {
        $('searchDropdown').classList.add('hidden');
        openProductModal(openProd.dataset.openProduct);
        return;
      }

      const colorBtn = e.target.closest('[data-filter-color]');
      if (colorBtn) {
        const col = colorBtn.dataset.filterColor;
        state.color = state.color === col ? '' : col;
        renderFilters();
        renderProducts();
        return;
      }

      const rmChip = e.target.closest('[data-rm-chip]');
      if (rmChip) {
        const { rmChip: k, rmVal: v } = rmChip.dataset;
        if (k === 'gender') state.gender = 'All';
        if (k === 'dept') state.department = 'All';
        if (k === 'cat') state.categories.delete(v);
        if (k === 'brand') state.brands.delete(v);
        if (k === 'price') state.maxPrice = 5000;
        if (k === 'color') state.color = '';
        if (k === 'discount') state.minDiscount = 0;
        if (k === 'search') { state.search = ''; $('searchInput').value = ''; $('searchClearBtn').classList.add('hidden'); }
        renderNavbar();
        renderFilters();
        renderProducts();
        return;
      }

      // Modal controls
      if (e.target.closest('#modalBackBtn')) { closeOverlays(); return; }
      if (e.target.closest('#modalOpenBagBtn')) { state.bagStep = 'bag'; renderBagDrawer(); openPanel($('bagDrawer')); return; }
      const topWish = e.target.closest('[data-modal-wish-top]');
      if (topWish) { toggleWishlist(topWish.dataset.modalWishTop); return; }

      const mImg = e.target.closest('[data-modal-img]');
      if (mImg) { state.modal.imgIdx = Number(mImg.dataset.modalImg); renderProductModal(); return; }
      const mSize = e.target.closest('[data-modal-size]');
      if (mSize) { state.modal.size = mSize.dataset.modalSize; renderProductModal(); return; }
      if (e.target.id === 'toggleSizeChartBtn') { state.modal.showChart = !state.modal.showChart; renderProductModal(); return; }
      if (e.target.id === 'modalAddBagBtn' || e.target.id === 'modalStickyBagBtn') {
        addToBag(state.modal.productId, state.modal.size);
        state.bagStep = 'bag';
        renderBagDrawer();
        openPanel($('bagDrawer'));
        return;
      }
      if (e.target.id === 'modalWishBtn' || e.target.id === 'modalStickyWishBtn') { toggleWishlist(state.modal.productId); return; }

      const sPin = e.target.closest('[data-sample-pin]');
      if (sPin) {
        const code = sPin.dataset.samplePin;
        const found = SAMPLE_PINCODES.find((sp) => sp.code === code);
        state.modal.pincode = code;
        state.modal.pinErr = '';
        state.modal.pinMsg = found ? `${found.eta} (${found.city} - ${found.code}) • Cash on Delivery available` : '';
        renderProductModal();
        return;
      }

      if (e.target.id === 'checkPinBtn') {
        const pin = ($('pincodeInput').value || '').trim();
        state.modal.pincode = pin;
        if (!/^\d{6}$/.test(pin)) {
          state.modal.pinErr = 'Please enter a valid 6-digit Indian pincode.';
          state.modal.pinMsg = '';
        } else {
          const found = SAMPLE_PINCODES.find((sp) => sp.code === pin);
          state.modal.pinErr = '';
          state.modal.pinMsg = found
            ? `${found.eta} (${found.city} - ${found.code}) • Cash on Delivery available`
            : `Estimated delivery in 2–4 business days to ${pin} • Pay on Delivery available`;
        }
        renderProductModal();
        return;
      }

      // Bag & Wishlist controls
      const moveBag = e.target.closest('[data-move-bag]');
      if (moveBag) {
        const pid = moveBag.dataset.moveBag;
        addToBag(pid);
        state.wishlist = state.wishlist.filter((id) => id !== pid);
        persist();
        updateBadges();
        renderProducts();
        openPanel($('bagDrawer'));
        return;
      }

      const bagQty = e.target.closest('[data-bag-qty]');
      if (bagQty) {
        const idx = Number(bagQty.dataset.bagQty);
        const delta = Number(bagQty.dataset.delta);
        if (state.bag[idx]) {
          state.bag[idx].qty += delta;
          if (state.bag[idx].qty <= 0) state.bag.splice(idx, 1);
          persist();
          updateBadges();
          renderBagDrawer();
        }
        return;
      }

      const bagRm = e.target.closest('[data-bag-rm]');
      if (bagRm) {
        state.bag.splice(Number(bagRm.dataset.bagRm), 1);
        persist();
        updateBadges();
        renderBagDrawer();
        showToast('Item removed from Bag');
        return;
      }

      const applyCpnBtn = e.target.closest('[data-apply-coupon]');
      if (applyCpnBtn) { applyCouponCode(applyCpnBtn.dataset.applyCoupon); return; }
      if (e.target.id === 'applyCouponBtn') { applyCouponCode($('couponInput').value); return; }
      if (e.target.id === 'removeCouponBtn') { state.couponCode = ''; persist(); renderBagDrawer(); return; }
      if (e.target.id === 'placeOrderBtn') { state.bagStep = 'address'; renderBagDrawer(); return; }
      if (e.target.id === 'backToBagBtn') { state.bagStep = 'bag'; renderBagDrawer(); return; }
      if (e.target.id === 'continueShopBtn') { state.bagStep = 'bag'; closeOverlays(); return; }
    });

    document.addEventListener('change', (e) => {
      if (e.target.name === 'genderFilter') { state.gender = e.target.value; renderNavbar(); renderProducts(); }
      if (e.target.name === 'discountFilter') { state.minDiscount = Number(e.target.value); renderProducts(); }
      if (e.target.matches('[data-filter-cat]')) {
        const c = e.target.dataset.filterCat;
        if (e.target.checked) state.categories.add(c); else state.categories.delete(c);
        renderProducts();
      }
      if (e.target.matches('[data-filter-brand]')) {
        const b = e.target.dataset.filterBrand;
        if (e.target.checked) state.brands.add(b); else state.brands.delete(b);
        renderProducts();
      }
      if (e.target.matches('[data-bag-sz]')) {
        const idx = Number(e.target.dataset.bagSz);
        if (state.bag[idx]) { state.bag[idx].size = e.target.value; persist(); }
      }
    });

    document.addEventListener('submit', (e) => {
      if (e.target.id === 'checkoutForm') {
        e.preventDefault();
        const t = computeTotals();
        const addr = $('addrInput').value.trim();
        const pay = (document.querySelector('input[name="payMode"]:checked') || {}).value || 'UPI';
        const ordId = `VL${Math.floor(100000 + Math.random() * 900000)}`;
        state.orders.unshift({
          id: ordId,
          date: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
          status: 'Confirmed • Arriving in 2 Days',
          paymentMethod: pay,
          itemsCount: state.bag.reduce((s, i) => s + i.qty, 0),
          totalAmount: t.grandTotal,
          address: addr
        });
        state.bag = [];
        state.couponCode = '';
        state.placedOrderId = ordId;
        state.bagStep = 'done';
        persist();
        updateBadges();
        renderBagDrawer();
      }
    });

    $('priceRangeInput').addEventListener('input', (e) => {
      state.maxPrice = Number(e.target.value);
      $('priceRangeValue').textContent = `Up to ${formatINR(state.maxPrice)}`;
      renderProducts();
    });

    $('sortSelect').addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderProducts();
    });

    $('clearAllBtn').addEventListener('click', resetAllFilters);
    $('emptyResetBtn').addEventListener('click', resetAllFilters);
    $('mobileMenuBtn').addEventListener('click', () => $('mobileNav').classList.toggle('hidden'));
    $('mobileFilterBtn').addEventListener('click', () => {
      $('backdrop').classList.remove('hidden');
      $('filterSidebar').classList.add('open');
    });
    $('closeFilterMobile').addEventListener('click', closeOverlays);

    $('bagBtn').addEventListener('click', () => { state.bagStep = 'bag'; renderBagDrawer(); openPanel($('bagDrawer')); });
    $('wishlistBtn').addEventListener('click', () => { renderWishlistDrawer(); openPanel($('wishlistDrawer')); });
    $('profileBtn').addEventListener('click', () => { renderProfileDrawer(); openPanel($('profileDrawer')); });

    $('backdrop').addEventListener('click', closeOverlays);
    $('closeProductModal').addEventListener('click', closeOverlays);
    $('closeBagBtn').addEventListener('click', closeOverlays);
    $('closeWishlistBtn').addEventListener('click', closeOverlays);
    $('closeProfileBtn').addEventListener('click', closeOverlays);
    $('brandLogoLink').addEventListener('click', (e) => { e.preventDefault(); resetAllFilters(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeOverlays(); });
  }

  // Boot
  renderNavbar();
  renderMerchandising();
  renderFilters();
  renderProducts();
  initSearch();
  bindEvents();
  updateBadges();
  setInterval(() => setHeroSlide(state.heroIndex + 1), 5500);
})();
