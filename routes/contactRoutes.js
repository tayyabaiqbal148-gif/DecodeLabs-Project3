// routes/contactRoutes.js
// ─────────────────────────────────────────────────────────────────────────
// REST routes for the Contact resource. Kept intentionally thin — all
// logic lives in the controller layer (MVC separation of concerns).
// ─────────────────────────────────────────────────────────────────────────
const express = require("express");
const router = express.Router();

const {
  createContact,
  getContacts,
  getContactById,
  updateContact,
  deleteContact,
} = require("../controllers/contactController");

router.route("/")
  .post(createContact)   // POST   /api/contact
  .get(getContacts);     // GET    /api/contact

router.route("/:id")
  .get(getContactById)   // GET    /api/contact/:id
  .put(updateContact)    // PUT    /api/contact/:id
  .delete(deleteContact); // DELETE /api/contact/:id

module.exports = router;
