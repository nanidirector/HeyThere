const chatSocket = require("../realtime/chatSocket");
const authService = require("../services/authService");
const token = require("../utils/token");

const cookie = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  path: "/api",
};

// POST /api/auth/signup
exports.signup = async (req, res) => {
  await authService.signup(req.validated);

  // Inform connected users about contact changes.
  chatSocket.contactsChanged();

  res.status(201).json({
    success: true,
    message: "Account created! You can now log in.",
  });
};

// POST /api/auth/login
exports.login = async (req, res) => {
  const user = await authService.login(
    req.validated
  );

  // Close connections belonging to the previous session.
  chatSocket.closeSession(req.cookies.ht_session);

  res.cookie("ht_session", token.sign(user.id), {
    ...cookie,
    maxAge: 8 * 60 * 60 * 1000,
  });

  res.json({
    success: true,
    message:
      "Login successful. Welcome, " + user.name + "!",
  });
};

// POST /api/auth/logout
exports.logout = (req, res) => {
  chatSocket.closeSession(req.cookies.ht_session);

  res.clearCookie("ht_session", cookie);

  res.json({
    success: true,
    message: "Logged out.",
  });
};