// middleware/errorHandler.js
// ─────────────────────────────────────────────────────────────────────────
// Centralized error-handling middleware. Translates Mongoose / generic
// errors into consistent JSON responses with proper HTTP status codes.
// ─────────────────────────────────────────────────────────────────────────

// ── 404 handler — must be registered AFTER all valid routes ────────────────
function notFound(req, res, next) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

// ── Global error handler — must be registered LAST ─────────────────────────
function errorHandler(err, req, res, next) {
  console.error("❌", err.stack || err.message);

  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";

  // Mongoose validation error (e.g. required field missing, minlength, etc.)
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  }

  // Mongoose invalid ObjectId (e.g. malformed :id param)
  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ID format: ${err.value}`;
  }

  // Duplicate key error (unique index violation, e.g. duplicate email)
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0] || "field";
    message = `Duplicate value for '${field}'. This ${field} already exists.`;
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = { notFound, errorHandler };
