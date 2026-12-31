const AppError = require("../utils/AppError");

const statuses = {
  INVALID_INPUT: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNSUPPORTED_MEDIA: 415,
  STORAGE: 502,
};

module.exports = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    return res.status(statuses[err.code] || 500).json({
      success: false,
      code: err.code,
      message: err.message,
    });
  }

  if (err.status === 413) {
    return res.status(413).json({
      success: false,
      message: req.originalUrl.startsWith("/api/media")
        ? "File size must be 10 MB or less."
        : "Request size is too large.",
    });
  }

  if ([400, 415].includes(err.status)) {
    return res.status(err.status).json({
      success: false,
      message: "Invalid request format.",
    });
  }

  console.error(
    "Request failed:",
    err.name,
    err.original?.code || err.code
  );

  res.status(500).json({
    success: false,
    message: "Server error. Try again later.",
  });
};