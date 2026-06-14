// ============================================================
// SA Parties - Admin Frontend Logic
// ============================================================

const toastStack = document.getElementById("toast-stack");

// ----------------------------------------------------------
// Toast notifications (same system as app.js)
// ----------------------------------------------------------
function escapeHtml(str) {
  return String(str ?? "").replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ],
  );
}

function generatePlaceholder(text) {
  return `https://via.placeholder.com/150/fbdcee/2a1b2e?text=${encodeURIComponent(text)}`;
}

function showToast(type, title, message) {
  const toast = document.createElement("div");
  toast.className = `toast-card${type === "error" ? " error" : ""}`;
  const icon =
    type === "error" ? "bi-exclamation-circle-fill" : "bi-check-circle-fill";

  toast.innerHTML = `
    <i class="bi ${icon} toast-icon"></i>
    <div>
      <div class="toast-title">${escapeHtml(title)}</div>
      <div class="toast-msg">${escapeHtml(message)}</div>
    </div>
  `;

  toastStack.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("show"));

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

// ----------------------------------------------------------
// On page load: check status and initialize events
// ----------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("adminToken");
  if (token) {
    showDashboard();
  }

  // File upload area: show selected file name
  const fileInput = document.getElementById("prod-image");
  const fileNameDisplay = document.getElementById("file-name-display");
  const uploadArea = document.getElementById("upload-area");

  if (fileInput) {
    fileInput.addEventListener("change", () => {
      const file = fileInput.files[0];
      if (file) {
        fileNameDisplay.textContent = file.name;
        uploadArea.style.borderColor = "var(--pink-primary)";
        uploadArea.style.background = "#fdeef6";
      } else {
        fileNameDisplay.textContent = "";
        uploadArea.style.borderColor = "";
        uploadArea.style.background = "";
      }
    });

    uploadArea.addEventListener("dragover", () =>
      uploadArea.classList.add("dragover"),
    );
    uploadArea.addEventListener("dragleave", () =>
      uploadArea.classList.remove("dragover"),
    );
    uploadArea.addEventListener("drop", () =>
      uploadArea.classList.remove("dragover"),
    );
  }
});

// ----------------------------------------------------------
// Navigation Control
// ----------------------------------------------------------
function switchPane(paneId, element) {
  document
    .querySelectorAll(".section-pane")
    .forEach((pane) => pane.classList.remove("active"));
  document
    .querySelectorAll(".nav-link-pink")
    .forEach((link) => link.classList.remove("active"));

  document.getElementById(paneId).classList.add("active");
  element.classList.add("active");
}

// ----------------------------------------------------------
// 1. Login Handling
// ----------------------------------------------------------
document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const username = document.getElementById("login-user").value;
  const password = document.getElementById("login-pass").value;
  const btn = e.target.querySelector("button[type=submit]");

  btn.disabled = true;
  btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>Verifying...`;

  try {
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    const data = await response.json();

    if (response.ok) {
      localStorage.setItem("adminToken", data.token);
      showToast(
        "success",
        "Welcome back!",
        "You are now logged in to the admin portal.",
      );
      setTimeout(() => showDashboard(), 600);
    } else {
      showToast(
        "error",
        "Login Failed",
        data.error || "Invalid credentials. Please try again.",
      );
      btn.disabled = false;
      btn.innerHTML = `<i class="bi bi-box-arrow-in-right me-2"></i>Access Admin Portal`;
    }
  } catch (err) {
    showToast(
      "error",
      "Connection Error",
      "Could not reach the server. Please check your network.",
    );
    btn.disabled = false;
    btn.innerHTML = `<i class="bi bi-box-arrow-in-right me-2"></i>Access Admin Portal`;
  }
});

function logoutAdmin() {
  localStorage.removeItem("adminToken");
  location.reload();
}

// ----------------------------------------------------------
// Show Dashboard after login
// ----------------------------------------------------------
function showDashboard() {
  document.getElementById("login-box").style.display = "none";
  document.getElementById("admin-dashboard").style.display = "block";
  fetchAdminProducts();
  fetchAdminOrders();
}

// ----------------------------------------------------------
// 2. Fetch Inventory for Admin View
// ----------------------------------------------------------
async function fetchAdminProducts() {
  const container = document.getElementById("admin-products-preview");

  container.innerHTML = `
    <div class="skeleton-item"><div class="skel-img"></div><div class="skel-grow"><div class="skel-line w-60"></div><div class="skel-line w-40"></div></div></div>
    <div class="skeleton-item"><div class="skel-img"></div><div class="skel-grow"><div class="skel-line w-60"></div><div class="skel-line w-40"></div></div></div>
  `;

  try {
    const response = await fetch("/api/products");
    const products = await response.json();

    if (!Array.isArray(products) || products.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="icon"><i class="bi bi-box-seam"></i></div>
          <h6>There are no products to display.</h6>
          <p>Add your first product using the form on the left.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = "";
    products.forEach((prod, i) => {
      const imgPath = prod.image_url
        ? prod.image_url
        : generatePlaceholder(prod.name);
      const stockQty = Number(prod.stock) || 0;
      const stockLabel =
        stockQty <= 0
          ? "Out of Stock"
          : stockQty <= 5
            ? `Only ${stockQty} left`
            : `Stock: ${stockQty}`;
      const stockColor =
        stockQty <= 0
          ? "#b3261e"
          : stockQty <= 5
            ? "#946d00"
            : "var(--ink-soft)";

      const item = document.createElement("div");
      item.className = "inventory-item fade-in";
      item.style.animationDelay = `${Math.min(i * 0.07, 0.35)}s`;
      item.innerHTML = `
        <img src="${escapeHtml(imgPath)}" class="inventory-img" onerror="this.src='${generatePlaceholder(prod.name)}'" alt="${escapeHtml(prod.name)}" />
        <div style="flex:1; min-width:0;">
          <p class="inventory-name">${escapeHtml(prod.name)}</p>
          <div class="inventory-meta">
            <span class="price">Rs. ${Number(prod.price).toLocaleString("en-PK")}</span>
            &nbsp;&bull;&nbsp;
            <span style="color:${stockColor}">${stockLabel}</span>
          </div>
        </div>
        <div class="d-flex gap-1">
          <button type="button" class="btn btn-sm btn-outline-secondary border-0 text-warning" onclick="triggerEditState(${prod.id}, '${escapeHtml(prod.name)}', '${escapeHtml(prod.description || "")}', ${prod.price}, ${prod.stock})">
            <i class="bi bi-pencil-square"></i>
          </button>
          <button type="button" class="btn btn-sm btn-outline-secondary border-0 text-danger" onclick="deleteProductItem(${prod.id})">
            <i class="bi bi-trash-fill"></i>
          </button>
        </div>
      `;
      container.appendChild(item);
    });
  } catch (err) {
    console.error("Admin inventory load failed:", err);
    container.innerHTML = `<div class="empty-state"><div class="icon"><i class="bi bi-wifi-off"></i></div><h6>Load nahi ho saka</h6></div>`;
  }
}

function triggerEditState(id, name, desc, price, stock) {
  document.getElementById("edit-product-id").value = id;
  document.getElementById("prod-name").value = name;
  document.getElementById("prod-desc").value = desc;
  document.getElementById("prod-price").value = price;
  document.getElementById("prod-stock").value = stock;

  document.getElementById("prod-image").required = false;

  // Visual text swapping to support clean mode
  document.getElementById("form-panel-title").innerText = "Modify Product";
  document.getElementById("form-title-text").innerText = "Edit Current Product";
  document.getElementById("upload-btn").innerHTML =
    `<i class="bi bi-save-fill me-2"></i>Save Modifications`;
  document.getElementById("cancel-edit-btn").style.display = "block";
  document.getElementById("form-header-bg").style.background =
    "linear-gradient(135deg, #ffd93d, #ad0a69)";

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function clearEditState() {
  document.getElementById("admin-product-form").reset();
  document.getElementById("edit-product-id").value = "";
  document.getElementById("file-name-display").textContent = "";
  document.getElementById("upload-area").style.borderColor = "";
  document.getElementById("upload-area").style.background = "";

  document.getElementById("form-panel-title").innerText = "Add Product";
  document.getElementById("form-title-text").innerText = "New Product";
  document.getElementById("upload-btn").innerHTML =
    `<i class="bi bi-rocket-takeoff-fill me-2"></i>Upload & Go Live`;
  document.getElementById("cancel-edit-btn").style.display = "none";
  document.getElementById("form-header-bg").style.background = "";
}

async function deleteProductItem(id) {
  if (!confirm("Are you sure you want to delete this product?")) return;

  try {
    const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("success", "Removed", "Item purged from database catalog.");
      fetchAdminProducts();
    } else {
      showToast("error", "Error", "Could not remove selected item.");
    }
  } catch (err) {
    showToast("error", "Connection failed", "Cannot execute delete target.");
  }
}

// ... (up ka sara code same rahega)

// ----------------------------------------------------------
// 3. Fetch & Update Orders Tracking Flow
// ----------------------------------------------------------
async function fetchAdminOrders() {
  const pendingContainer = document.getElementById("pending-orders-box");
  const shippedContainer = document.getElementById("shipped-orders-box");
  const deliveredContainer = document.getElementById("delivered-orders-box");

  try {
    const res = await fetch("/api/orders");
    const orders = await res.json();

    let pendingHtml = "",
      shippedHtml = "",
      deliveredHtml = "";
    let pendingCount = 0;

    if (Array.isArray(orders) && orders.length > 0) {
      orders.forEach((o) => {
        const orderStatus = o.status ? o.status.toLowerCase() : "pending";

        const markup = `
  <div class="order-box fade-in">
    <div class="d-flex justify-content-between align-items-start border-bottom pb-2 mb-2">
      <div>
        <h6 class="m-0 fw-bold text-dark">${escapeHtml(o.customer_name || o.name)}</h6>
        <small class="text-muted"><i class="bi bi-telephone"></i> ${escapeHtml(o.phone)}</small>
      </div>
      <span class="badge bg-light border text-pink fw-bold">Rs. ${Number(o.total_amount).toLocaleString("en-PK")}</span>
    </div>
    
    <p class="small text-muted mb-2"><strong>Items:</strong> ${escapeHtml(o.items_list || "No items listed")}</p>
    
    <p class="small text-secondary mb-3"><i class="bi bi-geo-alt-fill"></i> ${escapeHtml(o.address)}</p>
    <div class="d-flex justify-content-end align-items-center">
      ${renderWorkflowButton(o.id, orderStatus)}
    </div>
  </div>
`;

        if (orderStatus === "pending") {
          pendingHtml += markup;
          pendingCount++;
        } else if (orderStatus === "shipped") {
          shippedHtml += markup;
        } else if (orderStatus === "delivered") {
          deliveredHtml += markup;
        }
      });
    }

    document.getElementById("badge-pending-count").innerText = pendingCount;

    pendingContainer.innerHTML =
      pendingHtml ||
      `<div class="empty-state"><div class="icon"><i class="bi bi-emoji-smile"></i></div><p class="text-muted">No pending sales requests recorded.</p></div>`;
    shippedContainer.innerHTML =
      shippedHtml ||
      `<div class="empty-state"><div class="icon"><i class="bi bi-box"></i></div><p class="text-muted">No cargo boxes inside dispatch route currently.</p></div>`;
    deliveredContainer.innerHTML =
      deliveredHtml ||
      `<div class="empty-state"><div class="icon"><i class="bi bi-folder-check"></i></div><p class="text-muted">Closed deal logs empty.</p></div>`;
  } catch (err) {
    console.error("Order synchronization module collapsed:", err);
  }
}

function renderWorkflowButton(orderId, status) {
  // Agar status delivered hai, toh Delete button show karein
  if (status === "delivered") {
    return `<button class="btn btn-sm btn-danger rounded-pill px-3 shadow-sm" onclick="deleteOrder(${orderId})">
                <i class="bi bi-trash"></i> Delete Order
              </button>`;
  }

  if (status === "pending") {
    return `<button class="btn btn-sm btn-warning rounded-pill fw-bold px-3 py-1.5 shadow-sm" onclick="setOrderStatus(${orderId}, 'shipped')">
              <i class="bi bi-truck me-1"></i> Ship Order
            </button>`;
  } else if (status === "shipped") {
    return `<button class="btn btn-sm btn-success rounded-pill fw-bold px-3 py-1.5 shadow-sm" onclick="setOrderStatus(${orderId}, 'delivered')">
              <i class="bi bi-check-all me-1"></i> Mark Delivered
            </button>`;
  }
  return `<span class="text-success small fw-bold d-flex align-items-center gap-1"><i class="bi bi-shield-fill-check fs-6"></i> Job Fulfilled</span>`;
}

// Naya deleteOrder function
async function deleteOrder(id) {
  if (
    !confirm(
      "Are you sure? This will permanently delete the order and its items.",
    )
  )
    return;

  try {
    const res = await fetch(`/api/orders/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("success", "Deleted", "Order and items successfully removed.");
      fetchAdminOrders();
    } else {
      showToast("error", "Error", "Failed to delete order.");
    }
  } catch (err) {
    showToast(
      "error",
      "Connection failed",
      "Server refused the deletion request.",
    );
  }
}

async function setOrderStatus(id, nextStatus) {
  try {
    const res = await fetch(`/api/orders/${id}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });

    if (res.ok) {
      showToast(
        "success",
        "Status Tracked",
        `Order has been marked as ${nextStatus}.`,
      );
      fetchAdminOrders();
    } else {
      showToast(
        "error",
        "Error",
        "Failed to update target row data status code.",
      );
    }
  } catch (err) {
    showToast(
      "error",
      "Transmission failure",
      "Server refused mapping transaction updates.",
    );
  }
}
// ----------------------------------------------------------
// 4. Update/Add Product Logic
// ----------------------------------------------------------
document
  .getElementById("admin-product-form")
  .addEventListener("submit", async (e) => {
    e.preventDefault();

    const editId = document.getElementById("edit-product-id").value;
    const btn = document.getElementById("upload-btn");

    const formData = new FormData();
    formData.append("name", document.getElementById("prod-name").value);
    formData.append("description", document.getElementById("prod-desc").value);
    formData.append("price", document.getElementById("prod-price").value);
    formData.append("stock", document.getElementById("prod-stock").value);

    // Image file check
    const imgFile = document.getElementById("prod-image").files[0];
    if (imgFile) {
      formData.append("image", imgFile);
    }

    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>Saving...`;

    const endpoint = editId ? `/api/products/${editId}` : "/api/products";
    const httpMethod = editId ? "PUT" : "POST";

    try {
      const response = await fetch(endpoint, {
        method: httpMethod,
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        showToast("success", "Success!", "Product successfully saved.");
        clearEditState();
        fetchAdminProducts();
      } else {
        showToast("error", "Error", data.error || "Action failed.");
      }
    } catch (err) {
      showToast("error", "Network Error", "Transmission pipeline failed.");
    } finally {
      btn.disabled = false;
      btn.innerHTML = editId
        ? `<i class="bi bi-save-fill me-2"></i>Save Modifications`
        : `<i class="bi bi-rocket-takeoff-fill me-2"></i>Upload & Go Live`;
    }
  });
