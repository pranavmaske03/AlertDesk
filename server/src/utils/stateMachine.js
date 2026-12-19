const ALLOWED_TRANSITIONS = {
  open: ["investigating", "resolved"],
  investigating: ["resolved", "open"],
  resolved: ["open"],
};

function canTransition(from, to) {
  const allowed = ALLOWED_TRANSITIONS[from];
  return Array.isArray(allowed) && allowed.includes(to);
}

function assertTransition(from, to) {
  if (!canTransition(from, to)) {
    throw new Error(`Invalid status transition: ${from} -> ${to}`);
  }
}

module.exports = { ALLOWED_TRANSITIONS, canTransition, assertTransition };