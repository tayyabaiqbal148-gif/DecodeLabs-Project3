// server.js
// ─────────────────────────────────────────────────────────────────────────
// StudyHub API — Project 3: Database Integration
// Entry point: wires up middleware, MongoDB Atlas connection, and routes.
// Business logic lives in controllers; schema lives in models; this file
// stays a thin composition root (MVC architecture).
// ─────────────────────────────────────────────────────────────────────────
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

const connectDB = require("./config/db");
const contactRoutes = require("./routes/contactRoutes");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Connect to MongoDB Atlas ───────────────────────────────────────────────
connectDB();

// ─── Middleware ──────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(",") : "*",
  })
);
app.use(express.json());
app.use(express.static(path.join(__dirname, "public"))); // serve frontend files

// ═══════════════════════════════════════════════════════════════════════════════
//  LEGACY IN-MEMORY DATA (Project 2 — untouched, unrelated to DB integration)
//  Courses & enrollments are kept exactly as before so nothing breaks.
// ═══════════════════════════════════════════════════════════════════════════════
const enrollments = [];
const courses = [
  { id: 1, title: "Web Development",       description: "Learn HTML, CSS and JavaScript.",      enrolled: 0 },
  { id: 2, title: "Python Programming",    description: "Master Python from beginner to advanced.", enrolled: 0 },
  { id: 3, title: "Artificial Intelligence", description: "Explore AI and Machine Learning.",    enrolled: 0 },
  { id: 4, title: "Data Science",          description: "Analyze data and gain insights.",       enrolled: 0 },
];

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ═══════════════════════════════════════════════════════════════════════════════
//  GET  /api/status   — health check
// ═══════════════════════════════════════════════════════════════════════════════
app.get("/api/status", (req, res) => {
  res.status(200).json({
    success: true,
    message: "StudyHub API is running ✅",
    version: "2.0.0",
    timestamp: new Date().toISOString(),
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
//  GET  /api/courses  — return all courses
// ═══════════════════════════════════════════════════════════════════════════════
app.get("/api/courses", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Courses fetched successfully",
    data: courses,
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
//  POST /api/enroll   — enroll a student in a course
// ═══════════════════════════════════════════════════════════════════════════════
app.post("/api/enroll", (req, res) => {
  const { name, email, courseId } = req.body;

  if (!name || !email || !courseId) {
    return res.status(400).json({
      success: false,
      message: "All fields are required: name, email, courseId",
    });
  }

  if (typeof name !== "string" || name.trim().length < 2) {
    return res.status(400).json({
      success: false,
      message: "Name must be at least 2 characters long",
    });
  }

  if (!isValidEmail(email.trim())) {
    return res.status(400).json({
      success: false,
      message: "Please provide a valid email address",
    });
  }

  const course = courses.find((c) => c.id === Number(courseId));
  if (!course) {
    return res.status(404).json({
      success: false,
      message: "Course not found",
    });
  }

  const alreadyEnrolled = enrollments.find(
    (e) => e.email.toLowerCase() === email.toLowerCase() && e.courseId === Number(courseId)
  );
  if (alreadyEnrolled) {
    return res.status(409).json({
      success: false,
      message: "You are already enrolled in this course",
    });
  }

  const enrollment = {
    id: enrollments.length + 1,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    courseId: Number(courseId),
    courseName: course.title,
    enrolledAt: new Date().toISOString(),
  };

  enrollments.push(enrollment);
  course.enrolled += 1;

  return res.status(201).json({
    success: true,
    message: `Successfully enrolled in "${course.title}"! 🎉`,
    data: enrollment,
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
//  GET  /api/enrollments — list all enrollments (admin view)
// ═══════════════════════════════════════════════════════════════════════════════
app.get("/api/enrollments", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Enrollments fetched successfully",
    total: enrollments.length,
    data: enrollments,
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
//  CONTACT — Project 3 Database Integration (MongoDB Atlas + Mongoose)
//  Full REST/CRUD resource, delegated to routes/contactRoutes.js (MVC)
// ═══════════════════════════════════════════════════════════════════════════════
app.use("/api/contact", contactRoutes);

// ─── 404 handler (must come after all valid routes) ────────────────────────
app.use(notFound);

// ─── Centralized error handler (must be registered last) ───────────────────
app.use(errorHandler);

// ─── Start server ────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 StudyHub API running at http://localhost:${PORT}`);
  console.log(`\nEndpoints:`);
  console.log(`  GET    /api/status`);
  console.log(`  GET    /api/courses`);
  console.log(`  POST   /api/enroll`);
  console.log(`  GET    /api/enrollments`);
  console.log(`  POST   /api/contact`);
  console.log(`  GET    /api/contact`);
  console.log(`  GET    /api/contact/:id`);
  console.log(`  PUT    /api/contact/:id`);
  console.log(`  DELETE /api/contact/:id\n`);
});
