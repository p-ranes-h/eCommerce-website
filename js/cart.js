/**
 * Cart persistence via localStorage (shared across index and checkout).
 */
const CART_KEY = "utm_ecommerce_cart";

function readCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
}

function getCartCount(items) {
  return items.reduce((sum, line) => sum + line.qty, 0);
}

function getQty(productId) {
  const line = readCart().find((l) => l.id === productId);
  return line ? line.qty : 0;
}

/**
 * Shared markup for − / count / + controls. Minus disabled at qty 0.
 */
function qtyRowHTML(productId, qty, extraClass = "") {
  const minusDisabled = qty <= 0 ? " disabled" : "";
  return (
    `<div class="qty-row ${extraClass}" data-qty-row="${escapeAttrId(productId)}" data-stop-modal="true">` +
    `<button type="button" class="qty-btn qty-minus" data-product-id="${escapeAttrId(productId)}" data-qty-delta="-1"${minusDisabled} aria-label="Decrease quantity">−</button>` +
    `<span class="qty-value" aria-live="polite">${qty}</span>` +
    `<button type="button" class="qty-btn qty-plus" data-product-id="${escapeAttrId(productId)}" data-qty-delta="1" aria-label="Increase quantity">+</button>` +
    `</div>`
  );
}

function escapeAttrId(s) {
  return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

function addToCart(productId, products) {
  const product = products.find((p) => p.id === productId);
  if (!product) return readCart();
  const items = readCart();
  const existing = items.find((l) => l.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    items.push({
      id: product.id,
      name: product.name,
      price: product.price,
      emoji: product.emoji,
      image: product.image || "",
      qty: 1,
    });
  }
  writeCart(items);
  return items;
}

function removeLine(productId) {
  const items = readCart().filter((l) => l.id !== productId);
  writeCart(items);
  return items;
}

/** Add one unit (same as addToCart). */
function incrementQty(productId, products) {
  return addToCart(productId, products);
}

/**
 * Remove one unit. Quantity never goes below 0; at 0 the line is removed from cart.
 */
function decrementQty(productId) {
  const items = readCart();
  const idx = items.findIndex((l) => l.id === productId);
  if (idx === -1) return items;
  const line = items[idx];
  if (line.qty <= 0) return items;
  line.qty -= 1;
  if (line.qty === 0) {
    items.splice(idx, 1);
  }
  writeCart(items);
  return items;
}

function clearCart() {
  writeCart([]);
}

function cartSubtotal(items) {
  return items.reduce((sum, l) => sum + l.price * l.qty, 0);
}

window.CartStore = {
  CART_KEY,
  readCart,
  writeCart,
  getCartCount,
  getQty,
  qtyRowHTML,
  addToCart,
  incrementQty,
  decrementQty,
  removeLine,
  clearCart,
  cartSubtotal,
};
