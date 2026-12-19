const express = require("express");

const User = require("../models/User");
const auth = require("../middleware/auth");

const router = express.Router();

router.use(auth);

// GET /api/users
// Used by the assignee dropdown. Only _id, name and email are selected,
// so passwordHash (and every other field) never leaves the database.
router.get("/", async (req, res, next) => {
  try {
    const users = await User.find({}, "name email")
      .sort({ name: 1 })
      .collation({ locale: "en" }) // case-insensitive: "alice" sorts next to "Bob"
      .lean();

    res.status(200).json({ users });
  } catch (err) {
    next(err);
  }
});

module.exports = router;