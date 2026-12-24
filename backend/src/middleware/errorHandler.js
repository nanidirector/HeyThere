const {
  UniqueConstraintError,
  ValidationError,
} = require("sequelize");

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Duplicate email or phone number

  if (err instanceof UniqueConstraintError) {
    return res.status(409).json({
      success: false,

      message:
        "An account with this email or phone number already exists.",
    });
  }

  // Sequelize validation errors

  if (err instanceof ValidationError) {
    return res.status(400).json({
      success: false,

      message: "Invalid user details.",
    });
  }

  // Invalid JSON body

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,

      message: "Invalid JSON request.",
    });
  }

  // Request body too large

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      success: false,

      message: "Request body is too large.",
    });
  }

  if (err.status === 415) {
    return res.status(415).json({
      success: false,

      message: "Unsupported request format.",
    });
  }

  // Unexpected server errors

  console.error("Server error:", {
    name: err.name,
    code: err.original?.code,
  });

  return res.status(500).json({
    success: false,

    message:
      "Something went wrong. Please try again later.",
  });
}

module.exports = errorHandler;