const SLA_HOURS = {
  critical: 2,
  high: 8,
  medium: 24,
  low: 72,
};

const MS_PER_HOUR = 60 * 60 * 1000;

function computeDueAt(severity, fromDate = new Date()) {
  if (!Object.prototype.hasOwnProperty.call(SLA_HOURS, severity)) {
    throw new Error("Unknown severity");
  }
  return new Date(fromDate.getTime() + SLA_HOURS[severity] * MS_PER_HOUR);
}

function isOverdue(alert) {
  return Boolean(
    alert.status !== "resolved" && alert.dueAt && alert.dueAt < new Date()
  );
}

module.exports = { SLA_HOURS, computeDueAt, isOverdue };