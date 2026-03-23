(function () {
  const $ = (sel, root = document) => root.querySelector(sel);

  const products = window.PRODUCTS || [];

  function formatMoney(n) {
    return typeof window.formatINR === "function"
      ? window.formatINR(n)
      : "₹" + n;
  }

  function escapeAttr(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;");
  }

  function escapeHtml(s) {
    const div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }

  const summaryEl = $("#order-summary");
  const emptyEl = $("#checkout-empty");
  const mainEl = $("#checkout-main-content");
  const totalEl = $("#order-total-amount");

  function renderSummary() {
    const items = window.CartStore.readCart();
    const subtotal = window.CartStore.cartSubtotal(items);

    if (items.length === 0) {
      if (emptyEl) emptyEl.hidden = false;
      if (mainEl) mainEl.hidden = true;
      return;
    }

    if (emptyEl) emptyEl.hidden = true;
    if (mainEl) mainEl.hidden = false;

    const catalog = window.PRODUCTS || [];

    if (summaryEl) {
      summaryEl.innerHTML = items
        .map((line) => {
          const imgPath =
            line.image || catalog.find((p) => p.id === line.id)?.image || "";
          const qtyRow = window.CartStore.qtyRowHTML(
            line.id,
            line.qty,
            "qty-row--checkout"
          );
          return `
      <div class="order-line order-line--with-qty">
        <span class="order-line-label">
          ${
            imgPath
              ? `<img class="order-line-thumb" src="${escapeAttr(imgPath)}" alt="" width="40" height="40" />`
              : `<span class="order-line-emoji" aria-hidden="true">${line.emoji}</span>`
          }
          <span class="order-line-text">${escapeHtml(line.name)}</span>
        </span>
        <span class="order-line-actions">
          ${qtyRow}
          <span class="order-line-amount">${formatMoney(line.price * line.qty)}</span>
        </span>
      </div>
    `;
        })
        .join("");
    }
    if (totalEl) totalEl.textContent = formatMoney(subtotal);
  }

  renderSummary();

  summaryEl?.addEventListener("click", (e) => {
    const btn = e.target.closest(".qty-btn[data-product-id]");
    if (!btn) return;
    e.preventDefault();
    const id = btn.getAttribute("data-product-id");
    const delta = parseInt(btn.getAttribute("data-qty-delta"), 10);
    if (!id || Number.isNaN(delta)) return;
    if (delta > 0) {
      window.CartStore.incrementQty(id, products);
    } else {
      window.CartStore.decrementQty(id);
    }
    renderSummary();
  });

  const form = $("#checkout-form");
  form?.addEventListener("submit", async (e) => {
    debugger;
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const items = window.CartStore.readCart();
    const subtotal = window.CartStore.cartSubtotal(items);

    const fullName = $("#full-name")?.value?.trim() || "";
    const email = $("#email")?.value?.trim() || "";
    const phone = $("#phone")?.value?.trim() || "";
    const address = $("#address")?.value?.trim() || "";
    const city = $("#city")?.value?.trim() || "";
    const zip = $("#zip")?.value?.trim() || "";
    const country = $("#country")?.value?.trim() || "";
    const notes = $("#notes")?.value?.trim() || "";

    const payment = document.querySelector(
      'input[name="payment"]:checked'
    )?.value;

    const payload = {
      billing: {
        fullName,
        email,
        phone,
        address,
        city,
        zip,
        country,
        notes,
      },
      payment: payment || "",
      products: items.map((line) => ({
        name: line.name,
        qty: line.qty,
        price: line.price,
        lineTotal: line.price * line.qty,
      })),
      total: subtotal,
      currency: "INR",
      createdAt: new Date().toISOString(),
    };

    try {
      const apiUrl =
        window.location.protocol === "file:"
          ? "http://127.0.0.1:8765/api/send-order-email"
          : "/api/send-order-email";

      const resp = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!resp.ok) {
        const errText = await resp.text().catch(() => "");
        throw new Error(`Backend email failed (${resp.status}). ${errText}`);
      }
    } catch (err) {
      // Keep the order flow working even if email fails.
      alert(
        "Order placed (demo), but email could not be sent automatically. Please try again. " +
          (err && err.message ? err.message : "")
      );
      window.CartStore.clearCart();
      window.location.href = "index.html";
      return;
    }

    alert("Thank you! Order placed. Email sent to Pranesh.");
    window.CartStore.clearCart();
    window.location.href = "index.html";
  });
})();
