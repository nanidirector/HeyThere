const token = require("../utils/token");

const authService = require(
  "../services/authService"
);

const AppError = require(
  "../utils/AppError"
);

module.exports = async function requireUser(
  req,
  res,
  next
) {
  const id = token.verify(
    req.cookies.ht_session
  );

  req.user =
    await authService.getCurrentUser(id);

  // Detect an account change in another tab

  const expected = req.get("X-Chat-User");

  if (
    expected &&
    expected !== String(req.user.id)
  ) {
    throw new AppError(
      "CONFLICT",
      "Account changed. Reload this page."
    );
  }

  next();
};