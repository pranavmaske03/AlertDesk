const mongoose = require("mongoose");
const { SLA_HOURS, computeDueAt } = require("../utils/sla");

const SEVERITIES = ["critical", "high", "medium", "low"];
const STATUSES = ["open", "investigating", "resolved"];
const TIMELINE_ACTIONS = ["created", "status_changed", "assigned", "commented"];

const timelineEntrySchema = new mongoose.Schema(
  {
    action: { type: String, enum: TIMELINE_ACTIONS, required: true },
    from: { type: String },
    to: { type: String },
    by: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    at: { type: Date, default: Date.now },
    note: { type: String, maxlength: 500 },
  },
  { _id: false }
);

const alertSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 3,
    maxlength: 120,
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000,
  },
  service: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
  },
  severity: {
    type: String,
    enum: SEVERITIES,
    required: true,
  },
  status: {
    type: String,
    enum: STATUSES,
    default: "open",
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  dueAt: {
    type: Date,
    required: true,
  },
  resolvedAt: {
    type: Date,
    default: null,
  },
  timeline: [timelineEntrySchema],
}, { timestamps: true });

alertSchema.pre("validate", function (next) {
  const severityIsKnown = Object.prototype.hasOwnProperty.call(
    SLA_HOURS,
    this.severity
  );
  if (!this.dueAt && severityIsKnown) {
    this.dueAt = computeDueAt(this.severity);
  }
  next();
});

alertSchema.index({ status: 1, severity: 1, service: 1 });

module.exports = mongoose.model("Alert", alertSchema);