// middleware/asyncHandler.js
// ─────────────────────────────────────────────────────────────────────────
// Wraps async route handlers so rejected promises are automatically
// forwarded to Express's error-handling middleware via next(err).
// This avoids repetitive try/catch blocks in every controller function.
// ─────────────────────────────────────────────────────────────────────────
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
