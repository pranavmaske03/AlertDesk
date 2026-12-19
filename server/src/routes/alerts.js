const express = require("express");
const { body, param, query, validationResult } = require("express-validator");

const Alert = require("../models/Alert");
const auth = require("../middleware/auth");
const { computeDueAt } = require("../utils/sla");

const router = express.Router();

const SEVERITIES = Alert.schema.path("severity").enumValues;
const STATUSES = Alert.schema.path("status").enumValues;

const USER_FIELDS = "name email";
const POPULATE_USERS = [
  { path: "assignedTo", select: USER_FIELDS },
  { path: "createdBy", select: USER_FIELDS },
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

    if (!alert) {
      return res.status(404).json({
        error: { message: "Alert not found", code: "NOT_FOUND" },
      });
    }

    res.status(200).json({ alert });
  } catch (err) {
    next(err);
  }
});

module.exports = router;