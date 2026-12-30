const { parse } = require("cookie");
const token = require("../utils/token");
const authService = require("../services/authService");

function readSession(socket) {
  return parse(
    socket.request.headers.cookie || ""
  ).ht_session;
}

async function socketAuth(socket, next) {
  try {
    const session = readSession(socket);

    const { userId, expires } = token.verifySession(session);

    const user = await authService.getCurrentUser(userId);

    if (Date.now() >= expires) {
      return next(new Error("UNAUTHORIZED"));
    }

    if (socket.handshake.auth?.account !== String(user.id)) {
      return next(new Error("ACCOUNT_CHANGED"));
    }

    socket.data.user = {
      id: user.id,
      name: user.name,
    };

    socket.data.expires = expires;
  } catch (err) {
    if (err.code === "UNAUTHORIZED") {
      return next(new Error("UNAUTHORIZED"));
    }

    if (process.env.NODE_ENV !== "production") {
  console.error("Socket authentication failed", err.stack);
} else {
  console.error(
    "Socket authentication failed",
    err.code || err.name
  );
}

    return next(new Error("SERVER_ERROR"));
  }

  next();
}

module.exports = {
  socketAuth,
  readSession,
};