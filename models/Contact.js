// models/Contact.js
// ─────────────────────────────────────────────────────────────────────────
// Mongoose schema/model for a Contact document.
// Enforces validation at the schema level so the database is always the
// final source of truth — never trust application logic blindly.
// ─────────────────────────────────────────────────────────────────────────
const mongoose = require("mongoose");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const contactSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters long"],
      maxlength: [100, "Name cannot exceed 100 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      unique: true, // prevent duplicate emails
      validate: {
        validator: (value) => EMAIL_REGEX.test(value),
        message: (props) => `${props.value} is not a valid email address`,
      },
    },
    subject: {
      type: String,
      required: [true, "Subject is required"],
      trim: true,
      minlength: [3, "Subject must be at least 3 characters long"],
      maxlength: [150, "Subject cannot exceed 150 characters"],
    },
    message: {
      type: String,
      required: [true, "Message is required"],
      trim: true,
      minlength: [10, "Message must be at least 10 characters long"],
      maxlength: [2000, "Message cannot exceed 2000 characters"],
    },
  },
  {
    timestamps: true, // adds createdAt & updatedAt automatically
  }
);

// Friendly duplicate-key error message (email unique index) surfaced to the
// controller layer via err.code === 11000.
contactSchema.post("save", function (error, doc, next) {
  if (error.name === "MongoServerError" && error.code === 11000) {
    next(new Error("A contact with this email already exists"));
  } else {
    next(error);
  }
});

module.exports = mongoose.model("Contact", contactSchema);
