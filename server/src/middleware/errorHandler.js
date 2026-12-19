// Express recognises error handlers by their 4 arguments,
// so `next` must stay in the signature even though it is unused.
function errorHandler(err, req, res, next) {
  // Mongoose schema validation failed (e.g. required field missing)
  if (err.name === "ValidationError") {
    const message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
    return res.status(400).json({
      error: { message, code: "VALIDATION_ERROR" },
    });
  }

  // MongoDB duplicate key (unique index violation)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    return res.status(409).json({
      error: { message: `${field} already exists`, code: "DUPLICATE_KEY" },
    });
  }

  // express.json() could not parse the request body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      error: { message: "Invalid JSON body", code: "INVALID_JSON" },
    });
  }

  // Anything else: log the details server-side, send a generic message.
  console.error(err);
  return res.status(500).json({
    error: { message: "Internal server error", code: "INTERNAL_ERROR" },
  });
}

module.exports = errorHandler;