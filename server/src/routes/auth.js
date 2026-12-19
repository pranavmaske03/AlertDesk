const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");

const User = require("../models/User");
const auth = require("../middleware/auth");

const router = express.Router();

// Shape of the user object returned to clients. passwordHash is never included.
function toUserResponse(user) {
  return { id: user.id, name: user.name, email: user.email };
}

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

// Turns express-validator results into our unified 400 response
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

const registerRules = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("email")
    .trim()
    .isEmail()
    .withMessage("A valid email is required")
    .toLowerCase(),
  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters"),
];

const loginRules = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("A valid email is required")
    .toLowerCase(),
  body("password").notEmpty().withMessage("Password is required"),
];

// POST /api/auth/register
router.post("/register", registerRules, validate, async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({
        error: { message: "Email already registered", code: "EMAIL_TAKEN" },
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });

    res.status(201).json({ token: signToken(user), user: toUserResponse(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post("/login", loginRules, validate, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    const passwordOk = user && (await bcrypt.compare(password, user.passwordHash));

    // Same message for unknown email and wrong password,
    // so the response doesn't reveal which emails are registered.
    if (!passwordOk) {
      return res.status(401).json({
        error: {
          message: "Invalid email or password",
          code: "INVALID_CREDENTIALS",
        },
      });
    }

    res.status(200).json({ token: signToken(user), user: toUserResponse(user) });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get("/me", auth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(401).json({
        error: { message: "User no longer exists", code: "UNAUTHORIZED" },
      });
    }

    res.status(200).json({ user: toUserResponse(user) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;