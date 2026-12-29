const AppError = require("../utils/AppError");

module.exports = schema => {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      throw new AppError(
        "INVALID_INPUT",
        result.error.issues[0].message
      );
    }

    req.validated = result.data;

    next();
  };
};