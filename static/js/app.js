// ===================== Utilities =====================

function showToast(msg, type = "success") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function setLoading(on) {
  document.getElementById("spinner-overlay").classList.toggle("active", on);
}

function showView(id) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

function fmtQty(item) {
  const q = parseFloat(item.quantity);
  const qty = Number.isInteger(q) ? q : q.toFixed(1);
  return `${qty} ${item.unit || ""}`.trim();
}

// ===================== Inventory List View =====================

let _searchTimeout = null;
let _currentSearch = "";
let _currentLocation = "";

async function loadInventory() {
  setLoading(true);
  try {
    const [items, locations] = await Promise.all([
      API.getInventory(_currentSearch, _currentLocation),
      API.getLocations(),
    ]);
    renderInventory(items);
    renderLocationFilter(locations);
  } catch (e) {
    showToast(e.message, "error");
  } finally {
    setLoading(false);
  }
}

function renderLocationFilter(locations) {
  const sel = document.getElementById("location-filter");
  const current = sel.value;
  sel.innerHTML = '<option value="">All Locations</option>';
  locations.forEach((loc) => {
    const opt = document.createElement("option");
    opt.value = loc;
    opt.textContent = loc;
    if (loc === current) opt.selected = true;
    sel.appendChild(opt);
  });
}

function renderInventory(items) {
  const grid = document.getElementById("inventory-grid");
  const countEl = document.getElementById("item-count");
  countEl.textContent = items.length === 0 ? "" : `${items.length} item${items.length !== 1 ? "s" : ""}`;

  if (items.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon">🥦</div>
        <p>${_currentSearch || _currentLocation ? "No items match your filters." : "Your inventory is empty."}</p>
        <button class="btn btn-primary" onclick="openAddForm()">+ Add First Item</button>
      </div>`;
    return;
  }

  grid.innerHTML = items.map((item) => {
    const img = item.image_data
      ? `<img src="data:image/jpeg;base64,${item.image_data}" alt="${esc(item.name)}">`
      : `<span>🛒</span>`;
    const loc = item.location ? `<div class="location-badge">📍 ${esc(item.location)}</div>` : "";
    return `
      <div class="item-card" data-id="${item.id}" onclick="openDetail(${item.id})">
        <div class="card-img">${img}</div>
        <div class="card-body">
          <div class="card-name" title="${esc(item.name)}">${esc(item.name)}</div>
          <div class="card-meta">${esc(fmtQty(item))}</div>
          ${loc}
          <div class="card-actions" onclick="event.stopPropagation()">
            <div class="qty-controls">
              <button class="qty-btn" onclick="adjustQty(${item.id}, -1)" title="Decrease">−</button>
              <span class="qty-value" id="qty-${item.id}">${parseFloat(item.quantity) % 1 === 0 ? parseInt(item.quantity) : parseFloat(item.quantity).toFixed(1)}</span>
              <button class="qty-btn" onclick="adjustQty(${item.id}, 1)" title="Increase">+</button>
            </div>
            <button class="edit-btn" onclick="openEditForm(${item.id})" title="Edit">✏️</button>
            <button class="del-btn" onclick="confirmDelete(${item.id}, '${esc(item.name)}')" title="Delete">🗑</button>
          </div>
        </div>
      </div>`;
  }).join("");
}

async function adjustQty(id, delta) {
  try {
    const item = await API.adjustQuantity(id, delta);
    const el = document.getElementById(`qty-${id}`);
    if (el) {
      const q = parseFloat(item.quantity);
      el.textContent = Number.isInteger(q) ? q : q.toFixed(1);
    }
  } catch (e) {
    showToast(e.message, "error");
  }
}

async function confirmDelete(id, name) {
  if (!confirm(`Delete "${name}"?`)) return;
  try {
    await API.deleteItem(id);
    showToast("Item deleted");
    loadInventory();
  } catch (e) {
    showToast(e.message, "error");
  }
}

// ===================== Add / Edit Form =====================

let _editingId = null;

function openAddForm() {
  _editingId = null;
  document.getElementById("form-title").textContent = "Add Item";
  resetForm();
  Camera.reset();
  showView("view-form");
}

async function openEditForm(id) {
  _editingId = id;
  document.getElementById("form-title").textContent = "Edit Item";
  setLoading(true);
  try {
    const item = await API.getItem(id);
    populateForm(item);
    showView("view-form");
  } catch (e) {
    showToast(e.message, "error");
  } finally {
    setLoading(false);
  }
}

function populateForm(item) {
  resetForm();
  document.getElementById("f-name").value = item.name || "";
  document.getElementById("f-quantity").value = item.quantity ?? 1;
  document.getElementById("f-unit").value = item.unit || "count";
  document.getElementById("f-location").value = item.location || "";
  document.getElementById("f-calories").value = item.calories ?? "";
  document.getElementById("f-serving-size").value = item.serving_size || "";
  document.getElementById("f-protein").value = item.protein_g ?? "";
  document.getElementById("f-carbs").value = item.carbs_g ?? "";
  document.getElementById("f-fat").value = item.fat_g ?? "";
  document.getElementById("f-sodium").value = item.sodium_mg ?? "";
  document.getElementById("f-fiber").value = item.fiber_g ?? "";
  document.getElementById("f-sugar").value = item.sugar_g ?? "";
  document.getElementById("f-notes").value = item.notes || "";

  if (item.image_data) {
    Camera.setCapturedImage("data:image/jpeg;base64," + item.image_data);
  } else {
    Camera.reset();
  }
}

function resetForm() {
  document.getElementById("item-form").reset();
  Camera.reset();
}

function collectFormData() {
  return {
    name: document.getElementById("f-name").value.trim(),
    quantity: parseFloat(document.getElementById("f-quantity").value) || 1,
    unit: document.getElementById("f-unit").value.trim() || "count",
    location: document.getElementById("f-location").value.trim(),
    calories: document.getElementById("f-calories").value,
    serving_size: document.getElementById("f-serving-size").value.trim(),
    protein_g: document.getElementById("f-protein").value,
    carbs_g: document.getElementById("f-carbs").value,
    fat_g: document.getElementById("f-fat").value,
    sodium_mg: document.getElementById("f-sodium").value,
    fiber_g: document.getElementById("f-fiber").value,
    sugar_g: document.getElementById("f-sugar").value,
    notes: document.getElementById("f-notes").value.trim(),
    image_data: Camera.getCapturedImage() || "",
  };
}

async function saveItem(e) {
  e.preventDefault();
  const data = collectFormData();
  if (!data.name) { showToast("Item name is required", "error"); return; }

  setLoading(true);
  try {
    if (_editingId) {
      await API.updateItem(_editingId, data);
      showToast("Item updated!");
    } else {
      await API.createItem(data);
      showToast("Item added!");
    }
    Camera.stopCamera();
    showView("view-list");
    loadInventory();
  } catch (e) {
    showToast(e.message, "error");
  } finally {
    setLoading(false);
  }
}

function cancelForm() {
  Camera.stopCamera();
  showView("view-list");
}

// ===================== Detail View =====================

async function openDetail(id) {
  setLoading(true);
  try {
    const item = await API.getItem(id);
    renderDetail(item);
    showView("view-detail");
  } catch (e) {
    showToast(e.message, "error");
  } finally {
    setLoading(false);
  }
}

function renderDetail(item) {
  document.getElementById("detail-title").textContent = item.name;

  // Photo
  const imgWrap = document.getElementById("detail-img-wrap");
  if (item.image_data) {
    imgWrap.innerHTML = `<img src="data:image/jpeg;base64,${item.image_data}" alt="${esc(item.name)}">`;
  } else {
    imgWrap.innerHTML = `<div class="detail-img" style="display:flex;align-items:center;justify-content:center;min-height:200px;font-size:5rem;color:var(--text-muted);background:#e9ecef;border-radius:var(--radius)">🛒</div>`;
  }

  // Basic info
  const basicHtml = `
    <div class="detail-field">
      <div class="field-label">Quantity</div>
      <div class="field-value">${esc(fmtQty(item))}</div>
    </div>
    ${item.location ? `<div class="detail-field"><div class="field-label">Location</div><div class="field-value">📍 ${esc(item.location)}</div></div>` : ""}
    ${item.notes ? `<div class="detail-field"><div class="field-label">Notes</div><div class="field-value">${esc(item.notes)}</div></div>` : ""}
  `;
  document.getElementById("detail-basic").innerHTML = basicHtml;

  // Nutrition
  const hasNutrition = [
    item.calories, item.protein_g, item.carbs_g, item.fat_g,
    item.sodium_mg, item.fiber_g, item.sugar_g,
  ].some((v) => v !== null && v !== undefined && v !== "");

  const nutEl = document.getElementById("detail-nutrition");
  if (hasNutrition) {
    nutEl.style.display = "block";
    nutEl.innerHTML = renderNutritionLabel(item);
  } else {
    nutEl.style.display = "none";
  }

  // Wire detail action buttons
  document.getElementById("detail-edit-btn").onclick = () => openEditForm(item.id);
  document.getElementById("detail-delete-btn").onclick = () => {
    confirmDelete(item.id, item.name);
    showView("view-list");
  };
}

function renderNutritionLabel(item) {
  const rows = [
    ["Protein", item.protein_g, "g"],
    ["Total Carbohydrate", item.carbs_g, "g"],
    ["Total Fat", item.fat_g, "g"],
    ["Sodium", item.sodium_mg, "mg"],
    ["Dietary Fiber", item.fiber_g, "g"],
    ["Total Sugars", item.sugar_g, "g"],
  ].filter(([, v]) => v !== null && v !== undefined && v !== "");

  const rowsHtml = rows.map(([label, val, unit]) =>
    `<div class="nutrition-row"><span class="nr-name">${label}</span><span class="nr-amount">${val}${unit}</span></div>`
  ).join("");

  const calRow = (item.calories !== null && item.calories !== undefined && item.calories !== "")
    ? `<div class="cal-row"><span class="cal-label">Calories</span><span class="cal-value">${item.calories}</span></div>`
    : "";

  return `
    <div class="nutrition-label">
      <h3>Nutrition Facts</h3>
      ${item.serving_size ? `<div class="serving-info">Serving size ${esc(item.serving_size)}</div>` : ""}
      ${calRow}
      ${rowsHtml}
    </div>`;
}

// ===================== Collapsible =====================

function initCollapsibles() {
  document.querySelectorAll(".collapsible-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const bodyId = btn.getAttribute("data-target");
      const body = document.getElementById(bodyId);
      body.classList.toggle("open");
      btn.classList.toggle("open");
    });
  });
}

// ===================== HTML Escape =====================
function esc(str) {
  if (!str && str !== 0) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ===================== Init =====================

document.addEventListener("DOMContentLoaded", () => {
  // View navigation
  document.getElementById("btn-add-item").addEventListener("click", openAddForm);
  document.getElementById("btn-cancel-form").addEventListener("click", cancelForm);
  document.getElementById("btn-back-detail").addEventListener("click", () => showView("view-list"));

  // Search & filter
  document.getElementById("search-input").addEventListener("input", (e) => {
    clearTimeout(_searchTimeout);
    _searchTimeout = setTimeout(() => {
      _currentSearch = e.target.value.trim();
      loadInventory();
    }, 300);
  });

  document.getElementById("location-filter").addEventListener("change", (e) => {
    _currentLocation = e.target.value;
    loadInventory();
  });

  // Form submit
  document.getElementById("item-form").addEventListener("submit", saveItem);

  // Camera buttons
  document.getElementById("btn-open-camera").addEventListener("click", () => Camera.startCamera());
  document.getElementById("btn-capture").addEventListener("click", () => Camera.capturePhoto());
  document.getElementById("btn-retake").addEventListener("click", () => {
    Camera.reset();
  });
  document.getElementById("btn-file-upload").addEventListener("change", (e) => {
    Camera.handleFileUpload(e.target.files[0]);
    e.target.value = ""; // reset so same file can be re-selected
  });

  initCollapsibles();
  showView("view-list");
  loadInventory();
});
