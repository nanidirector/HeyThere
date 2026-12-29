const authService = require(
  "../services/authService"
);

const token = require("../utils/token");

// Authentication cookie configuration

const cookie = {
  httpOnly: true,

  sameSite: "strict",

  secure:
    process.env.NODE_ENV === "production",

  path: "/api",
};

exports.signup = async (req, res) => {
  await authService.signup(
    req.validated
  );

  res.status(201).json({
    success: true,

    message:
      "Account created! You can now log in.",
  });
};

exports.login = async (req, res) => {
  const user = await authService.login(
    req.validated
  );

  const accessToken = token.sign(user.id);

  res.cookie(
    "ht_session",
    accessToken,
    {
      ...cookie,

      maxAge: 8 * 60 * 60 * 1000,
    }
  );

  res.status(200).json({
    success: true,

    message:
      "Login successful. Welcome, " +
      user.name +
      "!",
  });
};

exports.logout = (req, res) => {
  res.clearCookie(
    "ht_session",
    cookie
  );

  res.status(200).json({
    success: true,

    message: "Logged out.",
  });
};