(function () {
  const products = window.PRODUCTS || [];
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const grid = $("#product-grid");
  const searchInput = $("#header-search");
  const cartBtn = $("#cart-btn");
  const cartDrawer = $("#cart-drawer");
  const cartBackdrop = $("#cart-backdrop");
  const closeCartBtn = $("#close-cart");
  const cartItemsEl = $("#cart-items");
  const cartBadge = $("#cart-badge");
  const checkoutNavBtn = $("#checkout-nav-btn");
  const scrollTopBtn = $("#scroll-top");

  const productModal = $("#product-modal");
  const productModalTitle = $("#product-modal-title");
  const productModalBody = $("#product-modal-body");
  const closeProductModal = $("#close-product-modal");

  let currentModalProductId = null;

  function formatMoney(n) {
    return typeof window.formatINR === "function"
      ? window.formatINR(n)
      : "₹" + n;
  }

  function updateBadge() {
    const n = window.CartStore.getCartCount(window.CartStore.readCart());
    if (cartBadge) {
      cartBadge.textContent = String(n);
      cartBadge.style.display = n > 0 ? "block" : "none";
    }
  }

  function renderProducts(list) {
    if (!grid) return;
    const CS = window.CartStore;
    grid.innerHTML = list
      .map((p) => {
        const imgSrc = p.image ? escapeAttr(p.image) : "";
        const imgBlock = imgSrc
          ? `<img class="product-card-img" src="${imgSrc}" alt="" loading="lazy" width="400" height="300" />`
          : `<span class="product-card-fallback" aria-hidden="true">${p.emoji}</span>`;
        const qty = CS.getQty(p.id);
        const cartControls =
          qty > 0
            ? CS.qtyRowHTML(p.id, qty, "qty-row--card")
            : `<button type="button" class="product-card-add-btn" data-add="${escapeAttr(p.id)}">Add to cart</button>`;
        return `
      <article class="product-card" data-id="${p.id}" role="button" tabindex="0">
        <div class="product-card-image">${imgBlock}</div>
        <div class="product-card-body">
          <span class="product-category">${escapeHtml(p.category)}</span>
          <h3>${escapeHtml(p.name)}</h3>
          <p class="product-price">${formatMoney(p.price)}</p>
          ${cartControls}
        </div>
      </article>`;
      })
      .join("");
  }

  function escapeHtml(s) {
    const div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }

  function escapeAttr(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;");
  }

  function syncModalQtyRow(productId) {
    if (!productModal?.classList.contains("open")) return;
    if (currentModalProductId !== productId) return;
    const row = productModal.querySelector(".qty-row--modal");
    if (!row) return;
    const q = window.CartStore.getQty(productId);
    const val = row.querySelector(".qty-value");
    const minus = row.querySelector(".qty-minus");
    if (val) val.textContent = String(q);
    if (minus) minus.disabled = q <= 0;
  }

  function refreshQtyUI(productId) {
    updateBadge();
    renderProducts(filterProducts(searchInput?.value || ""));
    renderCart();
    syncModalQtyRow(productId);
  }

  function applyQtyDelta(productId, delta) {
    const CS = window.CartStore;
    if (delta > 0) {
      CS.incrementQty(productId, products);
    } else {
      CS.decrementQty(productId);
    }
    refreshQtyUI(productId);
  }

  function openProductModal(product) {
    if (!productModal || !productModalBody) return;
    currentModalProductId = product.id;
    productModalTitle.textContent = product.name;
    const imgSrc = product.image ? escapeAttr(product.image) : "";
    const imgSection = imgSrc
      ? `<div class="product-detail-image-wrap"><img class="product-detail-img" src="${imgSrc}" alt="${escapeAttr(product.name)}" width="480" height="360" /></div>`
      : `<div class="product-detail-image-wrap product-detail-image-wrap--fallback"><span aria-hidden="true">${product.emoji}</span></div>`;
    const qty = window.CartStore.getQty(product.id);
    const qtyRow = window.CartStore.qtyRowHTML(
      product.id,
      qty,
      "qty-row--modal"
    );
    productModalBody.innerHTML = `
      <div class="product-detail-layout">
        ${imgSection}
        <div class="product-detail-info">
          <p class="product-category">${escapeHtml(product.category)}</p>
          <p class="product-detail-price">${formatMoney(product.price)}</p>
          <p class="product-detail-desc">${escapeHtml(product.description)}</p>
          <div class="product-detail-qty-wrap">
            <span class="product-detail-qty-label">Quantity</span>
            ${qtyRow}
          </div>
        </div>
      </div>
    `;
    productModal.classList.add("open");
  }

  function closeModals() {
    productModal?.classList.remove("open");
    currentModalProductId = null;
  }

  function openCart() {
    cartDrawer?.classList.add("open");
    cartBackdrop?.classList.add("open");
    renderCart();
  }

  function closeCart() {
    cartDrawer?.classList.remove("open");
    cartBackdrop?.classList.remove("open");
  }

  function renderCart() {
    if (!cartItemsEl) return;
    const items = window.CartStore.readCart();
    if (items.length === 0) {
      cartItemsEl.innerHTML = '<p class="cart-empty">Your cart is empty.</p>';
      if (checkoutNavBtn) checkoutNavBtn.disabled = true;
      return;
    }
    if (checkoutNavBtn) checkoutNavBtn.disabled = false;
    cartItemsEl.innerHTML = items
      .map((line) => {
        const imgPath =
          line.image ||
          products.find((p) => p.id === line.id)?.image ||
          "";
        const qtyRow = window.CartStore.qtyRowHTML(
          line.id,
          line.qty,
          "qty-row--cart"
        );
        return `
      <div class="cart-line" data-line-id="${line.id}">
        ${
          imgPath
            ? `<span class="cart-line-thumb-wrap"><img class="cart-line-thumb" src="${escapeAttr(imgPath)}" alt="" width="56" height="56" /></span>`
            : `<span class="cart-line-emoji" aria-hidden="true">${line.emoji}</span>`
        }
        <div class="cart-line-main">
          <div class="cart-line-info">
            <strong>${escapeHtml(line.name)}</strong>
            <span class="cart-line-unit">${formatMoney(line.price)} each</span>
          </div>
        </div>
        <div class="cart-line-side">
          ${qtyRow}
          <span class="cart-line-price">${formatMoney(line.price * line.qty)}</span>
        </div>
      </div>
    `;
      })
      .join("");
  }

  function filterProducts(q) {
    const term = q.trim().toLowerCase();
    if (!term) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term)
    );
  }

  function onScroll() {
    const doc = document.documentElement;
    const scrollTop = window.scrollY || doc.scrollTop;
    const scrollHeight = doc.scrollHeight - window.innerHeight;
    const nearBottom = scrollHeight > 200 && scrollTop > scrollHeight - 120;
    if (scrollTopBtn) {
      scrollTopBtn.classList.toggle("visible", nearBottom);
    }
  }

  function handleQtyClick(e) {
    const btn = e.target.closest(".qty-btn[data-product-id]");
    if (!btn) return false;
    const id = btn.getAttribute("data-product-id");
    const delta = parseInt(btn.getAttribute("data-qty-delta"), 10);
    if (!id || Number.isNaN(delta)) return false;
    e.stopPropagation();
    e.preventDefault();
    applyQtyDelta(id, delta);
    return true;
  }

  // Init
  renderProducts(products);
  updateBadge();

  searchInput?.addEventListener("input", () => {
    renderProducts(filterProducts(searchInput.value));
  });

  grid?.addEventListener("click", (e) => {
    if (handleQtyClick(e)) return;
    const addBtn = e.target.closest(".product-card-add-btn[data-add]");
    if (addBtn) {
      e.stopPropagation();
      const id = addBtn.getAttribute("data-add");
      if (id) {
        window.CartStore.incrementQty(id, products);
        refreshQtyUI(id);
      }
      return;
    }
    const card = e.target.closest(".product-card");
    if (!card) return;
    const id = card.getAttribute("data-id");
    const p = products.find((x) => x.id === id);
    if (p) openProductModal(p);
  });

  grid?.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest(".qty-row")) return;
    if (e.target.closest(".product-card-add-btn")) return;
    const card = e.target.closest(".product-card");
    if (!card) return;
    e.preventDefault();
    const id = card.getAttribute("data-id");
    const p = products.find((x) => x.id === id);
    if (p) openProductModal(p);
  });

  productModal?.addEventListener("click", (e) => {
    if (e.target === productModal) closeModals();
    else handleQtyClick(e);
  });

  closeProductModal?.addEventListener("click", closeModals);

  cartBtn?.addEventListener("click", openCart);
  closeCartBtn?.addEventListener("click", closeCart);
  cartBackdrop?.addEventListener("click", closeCart);

  cartItemsEl?.addEventListener("click", (e) => {
    handleQtyClick(e);
  });

  checkoutNavBtn?.addEventListener("click", () => {
    window.location.href = "checkout.html";
  });

  $("#home-btn")?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    closeCart();
  });

  $("#profile-btn")?.addEventListener("click", () => {
    alert("Profile: demo only — no account system in this prototype.");
  });

  scrollTopBtn?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
