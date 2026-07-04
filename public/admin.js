// admin.js — Admin dashboard logic for managing Contact messages
// Talks exclusively to the REST API at /api/contact (CRUD).

const API_BASE = window.location.origin;
const CONTACT_API = `${API_BASE}/api/contact`;

const loadingIndicator = document.getElementById("loadingIndicator");
const tableEl          = document.getElementById("contactsTable");
const tableBody        = document.getElementById("contactsTableBody");
const emptyState       = document.getElementById("emptyState");
const totalCount       = document.getElementById("totalCount");
const notification     = document.getElementById("notification");
const refreshBtn       = document.getElementById("refreshBtn");

const editModal   = document.getElementById("editModal");
const editForm    = document.getElementById("editForm");
const editFormErr = document.getElementById("editFormError");
const editSaveBtn = document.getElementById("editSaveBtn");

// ─── Notifications ───────────────────────────────────────────────────────────
function showNotification(message, type = "success") {
  notification.textContent = message;
  notification.className = `notification ${type}`;
  notification.classList.remove("hidden");
  setTimeout(() => notification.classList.add("hidden"), 3500);
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function escapeHtml(str = "") {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  return d.toLocaleString();
}

// ═══════════════════════════════════════════════════════════════════════════
//  LOAD CONTACTS — GET /api/contact
// ═══════════════════════════════════════════════════════════════════════════
async function loadContacts() {
  loadingIndicator.classList.remove("hidden");
  tableEl.classList.add("hidden");
  emptyState.classList.add("hidden");

  try {
    const res  = await fetch(CONTACT_API);
    const data = await res.json();

    if (!data.success) throw new Error(data.message || "Failed to load contacts");

    renderContacts(data.data);
    totalCount.textContent = `${data.total} message${data.total === 1 ? "" : "s"}`;
  } catch (err) {
    showNotification(err.message || "Could not load contacts.", "error");
  } finally {
    loadingIndicator.classList.add("hidden");
  }
}

function renderContacts(contacts) {
  if (!contacts || contacts.length === 0) {
    tableEl.classList.add("hidden");
    emptyState.classList.remove("hidden");
    return;
  }

  tableBody.innerHTML = contacts
    .map(
      (c) => `
      <tr data-id="${c._id}">
        <td>${escapeHtml(c.name)}</td>
        <td>${escapeHtml(c.email)}</td>
        <td>${escapeHtml(c.subject)}</td>
        <td class="message-cell">${escapeHtml(c.message)}</td>
        <td>${formatDate(c.createdAt)}</td>
        <td class="actions-cell">
          <button class="admin-btn secondary small" onclick="openEditModal('${c._id}')">Edit</button>
          <button class="admin-btn danger small" onclick="deleteContact('${c._id}')">Delete</button>
        </td>
      </tr>`
    )
    .join("");

  tableEl.classList.remove("hidden");
  emptyState.classList.add("hidden");
}

// ═══════════════════════════════════════════════════════════════════════════
//  DELETE — DELETE /api/contact/:id
// ═══════════════════════════════════════════════════════════════════════════
async function deleteContact(id) {
  if (!confirm("Delete this contact message? This cannot be undone.")) return;

  try {
    const res  = await fetch(`${CONTACT_API}/${id}`, { method: "DELETE" });
    const data = await res.json();

    if (!data.success) throw new Error(data.message || "Delete failed");

    showNotification(data.message, "success");
    loadContacts();
  } catch (err) {
    showNotification(err.message || "Could not delete contact.", "error");
  }
}

// ═══════════════════════════════════════════════════════════════════════════
//  EDIT — GET /api/contact/:id  then  PUT /api/contact/:id
// ═══════════════════════════════════════════════════════════════════════════
let currentEditId = null;

async function openEditModal(id) {
  editFormErr.textContent = "";
  try {
    const res  = await fetch(`${CONTACT_API}/${id}`);
    const data = await res.json();

    if (!data.success) throw new Error(data.message || "Could not load contact");

    currentEditId = id;
    document.getElementById("editId").value      = data.data._id;
    document.getElementById("editName").value    = data.data.name;
    document.getElementById("editEmail").value   = data.data.email;
    document.getElementById("editSubject").value = data.data.subject;
    document.getElementById("editMessage").value = data.data.message;

    editModal.classList.add("active");
  } catch (err) {
    showNotification(err.message || "Could not open contact for editing.", "error");
  }
}

function closeEditModal() {
  editModal.classList.remove("active");
  currentEditId = null;
}

document.getElementById("editModalClose").addEventListener("click", closeEditModal);
editModal.addEventListener("click", (e) => {
  if (e.target === editModal) closeEditModal();
});

editForm.addEventListener("submit", async function (e) {
  e.preventDefault();
  if (!currentEditId) return;

  const payload = {
    name:    document.getElementById("editName").value.trim(),
    email:   document.getElementById("editEmail").value.trim(),
    subject: document.getElementById("editSubject").value.trim(),
    message: document.getElementById("editMessage").value.trim(),
  };

  editFormErr.textContent = "";
  const originalText = editSaveBtn.textContent;
  editSaveBtn.textContent = "Saving...";
  editSaveBtn.disabled = true;

  try {
    const res  = await fetch(`${CONTACT_API}/${currentEditId}`, {
      method:  "PUT",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(payload),
    });
    const data = await res.json();

    if (!data.success) throw new Error(data.message || "Update failed");

    showNotification(data.message, "success");
    closeEditModal();
    loadContacts();
  } catch (err) {
    editFormErr.textContent = err.message || "Could not update contact.";
  } finally {
    editSaveBtn.textContent = originalText;
    editSaveBtn.disabled = false;
  }
});

// ═══════════════════════════════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════════════════════════════
refreshBtn.addEventListener("click", loadContacts);
loadContacts();
