// controllers/contactController.js
// ─────────────────────────────────────────────────────────────────────────
// Business logic for the Contact resource. Each function is a thin,
// focused handler wrapped by asyncHandler so errors flow to the
// centralized error middleware instead of duplicated try/catch blocks.
// ─────────────────────────────────────────────────────────────────────────
const Contact = require("../models/Contact");
const asyncHandler = require("../middleware/asyncHandler");

// ═══════════════════════════════════════════════════════════════════════
//  POST /api/contact  — create a new contact message
// ═══════════════════════════════════════════════════════════════════════
const createContact = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;

  // Basic presence check before hitting the DB (schema validates the rest)
  if (!name || !email || !subject || !message) {
    return res.status(400).json({
      success: false,
      message: "All fields are required: name, email, subject, message",
    });
  }

  // Prevent duplicate emails with a friendly pre-check (schema unique index
  // is the final source of truth and catches any race condition too)
  const existing = await Contact.findOne({ email: email.trim().toLowerCase() });
  if (existing) {
    return res.status(400).json({
      success: false,
      message: "A contact with this email already exists",
    });
  }

  const contact = await Contact.create({ name, email, subject, message });

  return res.status(201).json({
    success: true,
    message: "Message received! We'll get back to you soon. ✅",
    data: contact,
  });
});

// ═══════════════════════════════════════════════════════════════════════
//  GET /api/contact  — list all contacts (newest first)
// ═══════════════════════════════════════════════════════════════════════
const getContacts = asyncHandler(async (req, res) => {
  const contacts = await Contact.find().sort({ createdAt: -1 });

  return res.status(200).json({
    success: true,
    total: contacts.length,
    data: contacts,
  });
});

// ═══════════════════════════════════════════════════════════════════════
//  GET /api/contact/:id  — fetch a single contact by ID
// ═══════════════════════════════════════════════════════════════════════
const getContactById = asyncHandler(async (req, res) => {
  const contact = await Contact.findById(req.params.id);

  if (!contact) {
    return res.status(404).json({
      success: false,
      message: "Contact not found",
    });
  }

  return res.status(200).json({ success: true, data: contact });
});

// ═══════════════════════════════════════════════════════════════════════
//  PUT /api/contact/:id  — update an existing contact
// ═══════════════════════════════════════════════════════════════════════
const updateContact = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;

  const contact = await Contact.findById(req.params.id);
  if (!contact) {
    return res.status(404).json({
      success: false,
      message: "Contact not found",
    });
  }

  // If email is changing, make sure it isn't already used by another contact
  if (email && email.trim().toLowerCase() !== contact.email) {
    const duplicate = await Contact.findOne({ email: email.trim().toLowerCase() });
    if (duplicate) {
      return res.status(400).json({
        success: false,
        message: "A contact with this email already exists",
      });
    }
  }

  if (name !== undefined) contact.name = name;
  if (email !== undefined) contact.email = email;
  if (subject !== undefined) contact.subject = subject;
  if (message !== undefined) contact.message = message;

  // runValidators-equivalent happens automatically on .save() with schema validators
  const updated = await contact.save();

  return res.status(200).json({
    success: true,
    message: "Contact updated successfully",
    data: updated,
  });
});

// ═══════════════════════════════════════════════════════════════════════
//  DELETE /api/contact/:id  — remove a contact
// ═══════════════════════════════════════════════════════════════════════
const deleteContact = asyncHandler(async (req, res) => {
  const contact = await Contact.findById(req.params.id);

  if (!contact) {
    return res.status(404).json({
      success: false,
      message: "Contact not found",
    });
  }

  await contact.deleteOne();

  return res.status(200).json({
    success: true,
    message: "Contact deleted successfully",
  });
});

module.exports = {
  createContact,
  getContacts,
  getContactById,
  updateContact,
  deleteContact,
};
