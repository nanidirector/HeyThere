const AppError = require("../utils/AppError");

const statuses = {
  INVALID_INPUT: 400,

  UNAUTHORIZED: 401,

  NOT_FOUND: 404,

  CONFLICT: 409,
};

module.exports = function errorMiddleware(
  err,
  req,
  res,
  next
) {
  if (res.headersSent) {
    return next(err);
  }

  // Handle application errors

  if (err instanceof AppError) {
    return res.status(
      statuses[err.code] || 500
    ).json({
      success: false,

      code: err.code,

      message: err.message,
    });
  }

  // Handle malformed JSON and request size

  if ([400, 413, 415].includes(err.status)) {
    return res.status(err.status).json({
      success: false,

      message:
        "Check the JSON format and request size.",
    });
  }

  // Handle unexpected errors

  console.error(
    "Request failed:",
    err.name,
    err.original?.code || err.code
  );

  return res.status(500).json({
    success: false,

    message: "Server error. Try again later.",
  });
};