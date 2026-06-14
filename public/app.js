// ============================================================
// SA Parties - Shop Frontend Logic
// ============================================================

let cart = [];

function addToCart(id, name, price) {
  cart.push({ product_id: id, name, price, quantity: 1 });
  updateCartUI();
  showToast("success", "Added", `${name} added to cart.`);
}

function updateCartUI() {
  const cartItemList = document.getElementById("cart-item-name");
  const cartItemPrice = document.getElementById("cart-item-price");

  if (cart.length > 0) {
    cartItemList.innerHTML = cart
      .map(
        (item, index) => `
      <div class="d-flex justify-content-between align-items-center mb-2">
        <span>${item.name}</span>
        <button class="btn btn-sm btn-outline-danger" onclick="removeFromCart(${index})">
          <i class="bi bi-trash"></i>
        </button>
      </div>
    `,
      )
      .join("");

    const total = cart.reduce((sum, item) => sum + Number(item.price), 0);
    cartItemPrice.innerText = formatPrice(total);
    if (orderBtn) orderBtn.disabled = false;
  } else {
    cartItemList.innerText = "None selected yet";
    cartItemPrice.innerText = "0";
    if (orderBtn) orderBtn.disabled = true;
  }
}

function removeFromCart(index) {
  cart.splice(index, 1);
  updateCartUI();
}

const productsContainer = document.getElementById("shop-products-container");
const orderBtn = document.getElementById("order-btn");
const checkoutForm = document.getElementById("customer-checkout-form");
const toastStack = document.getElementById("toast-stack");

document.addEventListener("DOMContentLoaded", () => {
  fetchShopProducts();
});

// ----------------------------------------------------------
// Helpers
// ----------------------------------------------------------

function formatPrice(value) {
  const num = Number(value) || 0;
  return num.toLocaleString("en-PK");
}

function escapeHtml(str) {
  return String(str ?? "").replace(
    /[&<>"']/g,
    (ch) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[ch],
  );
}

function placeholderImage(name) {
  const initial =
    String(name || "SA")
      .trim()
      .charAt(0)
      .toUpperCase() || "S";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="100%" height="100%" fill="#E0218A"/><text x="50%" y="52%" font-family="Poppins, Arial, sans-serif" font-size="68" font-weight="800" fill="#FFD93D" text-anchor="middle" dominant-baseline="middle">${initial}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function getStockInfo(stock) {
  const qty = Number(stock) || 0;
  if (qty <= 0)
    return { label: "Out of Stock", className: "out", available: false };
  if (qty <= 5)
    return { label: `Only ${qty} left`, className: "low", available: true };
  return { label: `Stock: ${qty}`, className: "", available: true };
}

function showToast(type, title, message) {
  const toast = document.createElement("div");
  toast.className = `toast-card${type === "error" ? " error" : ""}`;
  const icon =
    type === "error" ? "bi-exclamation-circle-fill" : "bi-check-circle-fill";
  toast.innerHTML = `<i class="bi ${icon} toast-icon"></i><div><div class="toast-title">${escapeHtml(title)}</div><div class="toast-msg">${escapeHtml(message)}</div></div>`;
  toastStack.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("show"));
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

async function fetchShopProducts() {
  try {
    const response = await fetch("/api/products");
    if (!response.ok) throw new Error("Bad response");
    const products = await response.json();
    if (!Array.isArray(products) || products.length === 0) {
      renderEmptyState();
      return;
    }
    renderProducts(products);
  } catch (err) {
    console.error(err);
    renderLoadError();
  }
}

function renderProducts(products) {
  productsContainer.innerHTML = "";
  products.forEach((prod, index) => {
    const imgSrc = prod.image_url
      ? prod.image_url
      : placeholderImage(prod.name);
    const stockInfo = getStockInfo(prod.stock);
    const col = document.createElement("div");
    col.className = "col-md-6";
    col.innerHTML = `
      <div class="product-card h-100">
        <div class="img-wrap"><img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(prod.name)}"></div>
        <div class="card-body p-3">
          <h5 class="card-title fw-bold">${escapeHtml(prod.name)}</h5>
          <div class="d-flex justify-content-between align-items-center mb-3">
            <span class="price-tag">Rs. ${formatPrice(prod.price)}</span>
            <span class="stock-badge ${stockInfo.className}">${stockInfo.label}</span>
          </div>
          <button type="button" class="btn btn-buy w-100" onclick="addToCart('${prod.id}', '${escapeHtml(prod.name)}', ${Number(prod.price) || 0})" ${stockInfo.available ? "" : "disabled"}>
            <i class="bi bi-cart3 me-1"></i> ${stockInfo.available ? "Add to Cart" : "Out of Stock"}
          </button>
        </div>
      </div>
    `;
    productsContainer.appendChild(col);
  });
}

// ----------------------------------------------------------
// Checkout Submission
// ----------------------------------------------------------
checkoutForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (cart.length === 0) {
    showToast("error", "Cart Empty", "Please add items first.");
    return;
  }

  const orderData = {
    name: document.getElementById("cust-name").value,
    phone: document.getElementById("cust-phone").value,
    address: document.getElementById("cust-address").value,
    total_amount: cart.reduce((sum, item) => sum + Number(item.price), 0),
    items: cart,
  };

  try {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderData),
    });

    if (response.ok) {
      showToast("success", "Order placed!", "Your order is confirmed.");
      checkoutForm.reset();
      cart = [];
      updateCartUI();
    } else {
      showToast("error", "Failed", "Could not place order.");
    }
  } catch (err) {
    showToast("error", "Error", "Server connection issue.");
  }
});
