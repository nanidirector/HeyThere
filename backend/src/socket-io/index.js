const { Server } = require("socket.io");

const {
  socketAuth,
  guardEvents,
  readSession,
} = require("./middleware");

const {
  createPresence,
} = require("./handlers/presence");

const {
  registerChat,
  publishMessage,
} = require("./handlers/chat");

const registerTyping = require("./handlers/typing");

const registerPersonalChat = require(
  "./handlers/personalChat"
);

const registerGroupChat = require("./handlers/groupChat");

let io;

function attach(server) {
  const origin =
    process.env.FRONTEND_ORIGIN ||
    "http://localhost:5173";

  io = new Server(server, {
    path: "/api/socket.io",

    cors: {
      origin,
      credentials: true,
    },

    allowRequest: (req, done) => {
      done(null, req.headers.origin === origin);
    },

    maxHttpBufferSize: 32768,
  });

  const presence = createPresence(io);

  io.use(socketAuth);

  io.on("connection", socket => {
    guardEvents(socket);

    presence.register(socket);

    registerChat(io, socket);

    registerPersonalChat(io, socket);

    registerGroupChat(io, socket);

    registerTyping(
      io,
      socket,
      presence.isOnline
    );

    if (process.env.NODE_ENV === "development") {
      const id = socket.data.user.id;

      console.log(
        "Connected user",
        id,
        "socket",
        socket.id
      );

      socket.once("disconnect", reason => {
        console.log(
          "Disconnected user",
          id,
          reason
        );
      });
    }
  });

  return io;
}

function publish(sender, recipient, message) {
  publishMessage(
    io,
    sender,
    recipient,
    message
  );
}

function publishGroup(message) {
  io.to("group:" + message.groupId)
    .emit("group:message", message);
}

function contactsChanged() {
  io.emit("contacts");
}

function closeSession(session) {
  if (!session) {
    return;
  }

  for (const socket of io.sockets.sockets.values()) {
    if (readSession(socket) === session) {
      socket.disconnect(true);
    }
  }
}

module.exports = {
  attach,
  publish,
  publishGroup,
  contactsChanged,
  closeSession,
};