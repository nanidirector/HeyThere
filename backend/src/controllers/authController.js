const chatSocket = require("../socket-io");
const authService = require("../services/authService");
const token = require("../utils/token");

const cookie = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  path: "/api",
};

exports.signup = async (req, res) => {
  await authService.signup(req.validated);

  chatSocket.contactsChanged();

  res.status(201).json({
    success: true,
    message: "Account created! You can now log in.",
  });
};

exports.login = async (req, res) => {
  const user = await authService.login(
    req.validated
  );

  chatSocket.closeSession(
    req.cookies.ht_session
  );

  res.cookie(
    "ht_session",
    token.sign(user.id),
    {
      ...cookie,
      maxAge: 8 * 60 * 60 * 1000,
    }
  );

  res.json({
    success: true,
    message: "Login successful. Welcome, " + user.name + "!",
  });
};

exports.logout = (req, res) => {
  chatSocket.closeSession(
    req.cookies.ht_session
  );

  res.clearCookie("ht_session", cookie);

  res.json({
    success: true,
    message: "Logged out.",
  });
};