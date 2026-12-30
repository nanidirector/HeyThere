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

    if (!session) {
      return next(new Error("UNAUTHORIZED"));
    }

    const { userId, expires } =
      token.verifySession(session);

    const user =
      await authService.getCurrentUser(userId);

    if (Date.now() >= expires) {
      return next(new Error("UNAUTHORIZED"));
    }

    if (
      socket.handshake.auth?.account !== String(user.id)
    ) {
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

    console.error(
      "Socket authentication failed",
      process.env.NODE_ENV === "production"
        ? err.name
        : err.stack
    );

    return next(new Error("SERVER_ERROR"));
  }

  next();
}

function guardEvents(socket) {
  const { expires } = socket.data;

  const timer = setTimeout(() => {
    socket.disconnect(true);
  }, expires - Date.now());

  socket.once("disconnect", () => {
    clearTimeout(timer);
  });

  let since = Date.now();
  let count = 0;

  socket.use((packet, next) => {
    const now = Date.now();

    if (now - since >= 1000) {
      since = now;
      count = 0;
    }

    count += 1;

    if (count > 15 || now >= expires) {
      return socket.disconnect(true);
    }

    next();
  });
}

module.exports = {
  socketAuth,
  guardEvents,
  readSession,
};