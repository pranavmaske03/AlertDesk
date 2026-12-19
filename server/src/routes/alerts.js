const express = require("express");
const { body, param, query, validationResult } = require("express-validator");

const Alert = require("../models/Alert");
const User = require("../models/User");
const auth = require("../middleware/auth");
const { computeDueAt } = require("../utils/sla");
const { assertTransition } = require("../utils/stateMachine");

const router = express.Router();

const SEVERITIES = Alert.schema.path("severity").enumValues;
const STATUSES = Alert.schema.path("status").enumValues;

const USER_FIELDS = "name email";
// Used on every alert response. timeline.by is populated so the timeline
// is self-contained: { _id, name, email }, never a bare id.
const POPULATE_USERS = [
  { path: "assignedTo", select: USER_FIELDS },
  { path: "createdBy", select: USER_FIELDS },
  { path: "timeline.by", select: USER_FIELDS },
];
router.use(auth);

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const message = errors
      .array()
      .map((e) => e.msg)
      .join(", ");
    return res.status(400).json({
      error: { message, code: "VALIDATION_ERROR" },
    });
  }
  next();
}

function notFound(res, message, code = "NOT_FOUND") {
  return res.status(404).json({ error: { message, code } });
}

function requiredString(field, label) {
  return body(field)
    .exists()
    .withMessage(`${label} is required`)
    .bail()
    .isString()
    .withMessage(`${label} must be a string`)
    .bail()
    .trim()
    .notEmpty()
    .withMessage(`${label} is required`)
    .bail();
}

function optionalQueryString(field) {
  return query(field)
    .optional({ values: "falsy" })
    .isString()
    .withMessage(`${field} must be a single value`)
    .bail();
}

const createRules = [
  requiredString("title", "Title")
    .isLength({ min: 3, max: 120 })
    .withMessage("Title must be 3-120 characters"),
  requiredString("description", "Description")
    .isLength({ max: 2000 })
    .withMessage("Description must be at most 2000 characters"),
  requiredString("service", "Service"),
  body("severity")
    .exists()
    .withMessage("Severity is required")
    .bail()
    .isString()
    .withMessage("Severity must be a string")
    .bail()
    .isIn(SEVERITIES)
    .withMessage(`Severity must be one of: ${SEVERITIES.join(", ")}`),
];

const listRules = [
  optionalQueryString("status")
    .isIn(STATUSES)
    .withMessage(`status must be one of: ${STATUSES.join(", ")}`),
  optionalQueryString("severity")
    .isIn(SEVERITIES)
    .withMessage(`severity must be one of: ${SEVERITIES.join(", ")}`),
  optionalQueryString("service"),
  optionalQueryString("assignedTo")
    .isMongoId()
    .withMessage("assignedTo must be a valid user id"),
];

const idRules = [param("id").isMongoId().withMessage("Invalid alert id")];

const statusRules = [
  ...idRules,
  body("status")
    .exists()
    .withMessage("Status is required")
    .bail()
    .isString()
    .withMessage("Status must be a string")
    .bail()
    .isIn(STATUSES)
    .withMessage(`Status must be one of: ${STATUSES.join(", ")}`),
];

// assignedTo must be present; null means "unassign", otherwise a Mongo id
const assignRules = [
  ...idRules,
  body("assignedTo")
    .exists()
    .withMessage("assignedTo is required (user id or null)")
    .bail()
    .if((value) => value !== null)
    .isMongoId()
    .withMessage("assignedTo must be a valid user id or null"),
];

const commentRules = [
  ...idRules,
  requiredString("note", "Note")
    .isLength({ min: 1, max: 500 })
    .withMessage("Note must be 1-500 characters"),
];

router.post("/", createRules, validate, async (req, res, next) => {
  try {
    const { title, description, service, severity } = req.body;
    const alert = await Alert.create({
      title,
      description,
      service,
      severity,
      createdBy: req.user.id,
      dueAt: computeDueAt(severity),
      timeline: [{ action: "created", by: req.user.id }],
    });

    await alert.populate(POPULATE_USERS);

    res.status(201).json({ alert });
  } catch (err) {
    next(err);
  }
});

router.get("/", listRules, validate, async (req, res, next) => {
  try {
    const { status, severity, assignedTo } = req.query;
    const service = req.query.service && req.query.service.trim().toLowerCase();

    const filter = {};
    if (status) filter.status = status;
    if (severity) filter.severity = severity;
    if (service) filter.service = service; // stored lowercase by the schema
    if (assignedTo) filter.assignedTo = assignedTo;

    const alerts = await Alert.find(filter)
      .populate(POPULATE_USERS)
      .sort({ createdAt: -1 });

    res.status(200).json({ alerts });
  } catch (err) {
    next(err);
  }
});

// GET /api/alerts/:id
router.get("/:id", idRules, validate, async (req, res, next) => {
  try {
    const alert = await Alert.findById(req.params.id).populate(POPULATE_USERS);

    if (!alert) return notFound(res, "Alert not found");

    res.status(200).json({ alert });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/alerts/:id/status
router.patch("/:id/status", statusRules, validate, async (req, res, next) => {
  try {
    const newStatus = req.body.status;

    const alert = await Alert.findById(req.params.id);
    if (!alert) return notFound(res, "Alert not found");

    const oldStatus = alert.status;

    // State machine is the single source of truth for allowed transitions
    try {
      assertTransition(oldStatus, newStatus);
    } catch (transitionErr) {
      return res.status(400).json({
        error: { message: transitionErr.message, code: "INVALID_TRANSITION" },
      });
    }

    alert.status = newStatus;
    if (newStatus === "resolved") alert.resolvedAt = new Date();
    if (newStatus === "open") alert.resolvedAt = null; // reopen

    alert.timeline.push({
      action: "status_changed",
      from: oldStatus,
      to: newStatus,
      by: req.user.id,
    });

    await alert.save();
    await alert.populate(POPULATE_USERS);

    res.status(200).json({ alert });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/alerts/:id/assign
router.patch("/:id/assign", assignRules, validate, async (req, res, next) => {
  try {
    const { assignedTo } = req.body; // user id string or null

    const alert = await Alert.findById(req.params.id);
    if (!alert) return notFound(res, "Alert not found");

    // New assignee: also confirms the user exists
    let newName = null;
    if (assignedTo !== null) {
      const user = await User.findById(assignedTo).select("name");
      if (!user) return notFound(res, "User not found", "USER_NOT_FOUND");
      newName = user.name;
    }

    // Previous assignee's name (null if unassigned or the user no longer exists)
    let oldName = null;
    if (alert.assignedTo) {
      const prevUser = await User.findById(alert.assignedTo).select("name");
      oldName = prevUser ? prevUser.name : null;
    }

    // alert.assignedTo still stores the real ObjectId (or null)
    alert.assignedTo = assignedTo;
    // Timeline stores names, so entries stay readable on their own
    alert.timeline.push({
      action: "assigned",
      from: oldName,
      to: newName,
      by: req.user.id,
    });

    await alert.save();
    await alert.populate(POPULATE_USERS);

    res.status(200).json({ alert });
  } catch (err) {
    next(err);
  }
});

// POST /api/alerts/:id/comments
router.post("/:id/comments", commentRules, validate, async (req, res, next) => {
  try {
    const alert = await Alert.findById(req.params.id);
    if (!alert) return notFound(res, "Alert not found");

    alert.timeline.push({
      action: "commented",
      by: req.user.id,
      note: req.body.note, // already trimmed by requiredString
    });

    await alert.save();
    await alert.populate(POPULATE_USERS);

    res.status(201).json({ alert });
  } catch (err) {
    next(err);
  }
});

// GET /api/alerts/:id/timeline
router.get("/:id/timeline", idRules, validate, async (req, res, next) => {
  try {
    const alert = await Alert.findById(req.params.id)
      .select("timeline")
      .populate("timeline.by", USER_FIELDS); // name + email only, never passwordHash

    if (!alert) return notFound(res, "Alert not found");

    res.status(200).json({ timeline: alert.timeline });
  } catch (err) {
    next(err);
  }
});

module.exports = router;