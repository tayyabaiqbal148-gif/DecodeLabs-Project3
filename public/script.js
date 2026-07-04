const API_BASE = "http://localhost:3000";

// ═══════════════════════════════════════════════════════════════════════════════
//  API STATUS CHECK  — GET /api/status
// ═══════════════════════════════════════════════════════════════════════════════
async function checkApiStatus() {
  const dot  = document.getElementById("apiStatusDot");
  const text = document.getElementById("apiStatusText");
  try {
    const res  = await fetch(`${API_BASE}/api/status`);
    const data = await res.json();
    dot.classList.add("online");
    text.textContent = "Server Online — " + data.message;
  } catch {
    dot.classList.add("offline");
    text.textContent = "Server Offline — please run: node server.js";
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  LOAD COURSES  — GET /api/courses
// ═══════════════════════════════════════════════════════════════════════════════
async function loadCourses() {
  const container = document.getElementById("courseContainer");
  try {
    const res  = await fetch(`${API_BASE}/api/courses`);
    const data = await res.json();

    if (!data.success) throw new Error(data.message);

    container.innerHTML = data.data.map(course => `
      <div class="course-card">
        <h3>${course.title}</h3>
        <p>${course.description}</p>
        <span class="enrolled-badge">👥 ${course.enrolled} enrolled</span>
        <button class="enroll-btn" onclick="openEnrollModal(${course.id}, '${course.title}')">
          Enroll Now
        </button>
      </div>
    `).join("");

  } catch {
    container.innerHTML = `<p class="error-msg">Could not load courses. Make sure the server is running.</p>`;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  ENROLL MODAL
// ═══════════════════════════════════════════════════════════════════════════════
function openEnrollModal(courseId, courseName) {
  document.getElementById("enrollCourseId").value   = courseId;
  document.getElementById("modalCourseName").textContent = "📘 " + courseName;
  document.getElementById("enrollMessage").textContent   = "";
  document.getElementById("enrollForm").reset();
  document.getElementById("enrollCourseId").value = courseId; // restore after reset
  document.getElementById("enrollModal").classList.add("active");
}

function closeEnrollModal() {
  document.getElementById("enrollModal").classList.remove("active");
}

document.getElementById("modalClose").addEventListener("click", closeEnrollModal);
document.getElementById("enrollModal").addEventListener("click", function (e) {
  if (e.target === this) closeEnrollModal();
});

// ═══════════════════════════════════════════════════════════════════════════════
//  ENROLL SUBMIT  — POST /api/enroll
// ═══════════════════════════════════════════════════════════════════════════════
document.getElementById("enrollForm").addEventListener("submit", async function (e) {
  e.preventDefault();

  const name     = document.getElementById("enrollName").value.trim();
  const email    = document.getElementById("enrollEmail").value.trim();
  const courseId = document.getElementById("enrollCourseId").value;
  const msgEl    = document.getElementById("enrollMessage");
  const btn      = document.getElementById("enrollBtn");

  // Client-side check
  if (!name || !email) {
    msgEl.style.color   = "red";
    msgEl.textContent   = "Please fill in all fields.";
    return;
  }

  btn.textContent  = "Enrolling...";
  btn.disabled     = true;

  try {
    const res  = await fetch(`${API_BASE}/api/enroll`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ name, email, courseId }),
    });
    const data = await res.json();

    if (data.success) {
      msgEl.style.color  = "green";
      msgEl.textContent  = data.message;
      loadCourses(); // refresh enrolled count
      setTimeout(closeEnrollModal, 2000);
    } else {
      msgEl.style.color  = "red";
      msgEl.textContent  = data.message;
    }
  } catch {
    msgEl.style.color   = "red";
    msgEl.textContent   = "Server connection failed.";
  } finally {
    btn.textContent = "Enroll";
    btn.disabled    = false;
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
//  CONTACT FORM  — POST /api/contact  (MongoDB Atlas via Mongoose)
// ═══════════════════════════════════════════════════════════════════════════════
const form           = document.getElementById("contactForm");
const successMessage = document.getElementById("success-message");
const contactBtn     = document.getElementById("contactSubmitBtn");

form.addEventListener("submit", async function (e) {
  e.preventDefault();

  const name    = document.getElementById("name").value.trim();
  const email   = document.getElementById("email").value.trim();
  const subject = document.getElementById("subject").value.trim();
  const message = document.getElementById("message").value.trim();

  if (!name || !email || !subject || !message) {
    successMessage.style.color = "red";
    successMessage.textContent = "Please fill all fields.";
    return;
  }

  // Loading indicator
  const originalBtnText = contactBtn.textContent;
  contactBtn.textContent = "Sending...";
  contactBtn.disabled    = true;
  successMessage.style.color = "#444";
  successMessage.textContent = "";

  try {
    const res  = await fetch(`${API_BASE}/api/contact`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ name, email, subject, message }),
    });
    const data = await res.json();

    if (data.success) {
      successMessage.style.color = "green";
      successMessage.textContent = data.message;
      form.reset();
    } else {
      successMessage.style.color = "red";
      successMessage.textContent = data.message;
    }
  } catch {
    successMessage.style.color = "red";
    successMessage.textContent = "Server connection failed.";
  } finally {
    contactBtn.textContent = originalBtnText;
    contactBtn.disabled    = false;
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
//  FAQ ACCORDION
// ═══════════════════════════════════════════════════════════════════════════════
document.querySelectorAll(".faq-item").forEach((item) => {
  item.addEventListener("click", () => item.classList.toggle("active"));
});

// ═══════════════════════════════════════════════════════════════════════════════
//  MOBILE MENU TOGGLE
// ═══════════════════════════════════════════════════════════════════════════════
document.querySelector(".menu-toggle").addEventListener("click", () => {
  document.querySelector("nav ul").classList.toggle("active");
});

// ═══════════════════════════════════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════════════════════════════════
checkApiStatus();
loadCourses();
