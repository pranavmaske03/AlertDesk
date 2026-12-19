const express = require("express");

const Alert = require("../models/Alert");
const auth = require("../middleware/auth");

const router = express.Router();

const SEVERITIES = Alert.schema.path("severity").enumValues;
const STATUSES = Alert.schema.path("status").enumValues;

router.use(auth);

// Turn [{ _id: "open", count: 3 }] into { open: 3, investigating: 0, resolved: 0 }
// so every key is always present, even when there are no alerts.
function toCounts(keys, rows) {
  const counts = {};
  keys.forEach((key) => {
    counts[key] = 0;
  });
  rows.forEach((row) => {
    counts[row._id] = row.count;
  });
  return counts;
}

// GET /api/stats
router.get("/", async (req, res, next) => {
  try {
    const now = new Date();

    // One pipeline with independent branches over the same collection scan
    const [facets] = await Alert.aggregate([
      {
        $facet: {
          byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
          bySeverity: [{ $group: { _id: "$severity", count: { $sum: 1 } } }],
          overdue: [
            { $match: { status: { $ne: "resolved" }, dueAt: { $lt: now } } },
            { $count: "count" },
          ],
          total: [{ $count: "count" }],
        },
      },
    ]);

    // $count emits nothing when nothing matches, so default to 0
    res.status(200).json({
      byStatus: toCounts(STATUSES, facets.byStatus),
      bySeverity: toCounts(SEVERITIES, facets.bySeverity),
      overdue: facets.overdue[0] ? facets.overdue[0].count : 0,
      total: facets.total[0] ? facets.total[0].count : 0,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;