const jwt = require("jsonwebtoken");

function unauthorized(res, message) {
  return res.status(401).json({
    error: { message, code: "UNAUTHORIZED" },
  });
}

// Expects header: Authorization: Bearer <token>
function auth(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return unauthorized(res, "Missing or malformed Authorization header");
  }

  const token = header.split(" ")[1];

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.id, email: payload.email };
    next();
  } catch (err) {
    // Covers bad signature, malformed token, and expired token
    return unauthorized(res, "Invalid or expired token");
  }
}

module.exports = auth;