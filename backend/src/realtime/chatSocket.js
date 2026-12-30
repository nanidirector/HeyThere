const { Server } = require("socket.io");

const { parse } = require("cookie");

const { randomUUID } = require("node:crypto");

const jwt = require("jsonwebtoken");

const token = require("../utils/token");

const auth = require("../services/authService");

const messages = require("../services/messageService");

const schema = require("../validators/messageValidator");

// Create a private room name for each user

const room = (id) => "user:" + id;

// Track connected tabs for every user

const counts = new Map();

let io;


exports.attach = (server) => {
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
      done(
        null,
        req.headers.origin === origin
      );
    },

    maxHttpBufferSize: 32768,
  });


  io.use(async (socket, next) => {
    try {
      const session = parse(
        socket.request.headers.cookie || ""
      ).ht_session;

      const user = await auth.getCurrentUser(
        token.verify(session)
      );

      const expires =
        jwt.decode(session).exp * 1000;

      if (!(expires > Date.now())) {
        return next(
          new Error("UNAUTHORIZED")
        );
      }

      if (
        socket.handshake.auth.account !==
        String(user.id)
      ) {
        return next(
          new Error("ACCOUNT_CHANGED")
        );
      }

      socket.data = {
        user,
        expires,
      };

      socket.session = session;

      next();
    } catch (err) {
      next(
        new Error(
          err.code === "UNAUTHORIZED"
            ? "UNAUTHORIZED"
            : "SERVER_ERROR"
        )
      );
    }
  });


  // Listen for authenticated connections

  io.on("connection", handleConnection);
};


function handleConnection(socket) {
  const { user, expires } = socket.data;

  const id = String(user.id);

  const key = randomUUID();

  const expiry = setTimeout(() => {
    socket.disconnect(true);
  }, expires - Date.now());


  // Join the user's personal room

  socket.join(room(id));


  // Track multiple browser tabs

  counts.set(
    id,
    (counts.get(id) || 0) + 1
  );


  // Notify connected users

  io.emit(
    "presence",
    [...counts.keys()]
  );


  let peer;

  let idle;

  let since = Date.now();

  let count = 0;



  socket.use((packet, next) => {
    if (Date.now() - since >= 1000) {
      since = Date.now();

      count = 0;
    }

    if (
      ++count > 15 ||
      Date.now() >= expires
    ) {
      return socket.disconnect(true);
    }

    next();
  });


  function stop() {
    clearTimeout(idle);

    if (peer) {
      io.to(room(peer)).emit("typing", {
        key,
        from: id,
        active: false,
      });
    }

    peer = null;
  }

  socket.on("typing", (data) => {
    const to = data?.to;

    if (
      typeof to !== "string" ||
      to === id ||
      !counts.has(to)
    ) {
      return;
    }

    if (
      data.active === false &&
      peer === to
    ) {
      return stop();
    }

    if (data.active !== true) {
      return;
    }

    if (peer !== to) {
      stop();
    }

    peer = to;

    io.to(room(to)).emit("typing", {
      key,
      from: id,
      active: true,
    });

    clearTimeout(idle);

    idle = setTimeout(stop, 3200);
  });


  socket.on(
    "message:send",
    async (body, ack) => {
      if (typeof ack !== "function") {
        return;
      }

      const check =
        schema.send.safeParse(body);

      if (!check.success) {
        return ack({
          ok: false,
          error: "Invalid message.",
        });
      }

      try {
        const result = await messages.send(
          user.id,
          check.data
        );

        if (result.created) {
          exports.publish(
            user,
            result.recipient,
            result.message
          );
        }

        ack({
          ok: true,
          message: result.message,
        });
      } catch (err) {
        console.error(
          "Message failed:",
          err.code || err.name
        );

        ack({
          ok: false,
          error: "Could not save the message.",
        });
      }
    }
  );


  socket.on("disconnect", () => {
    clearTimeout(expiry);

    stop();

    const count = counts.get(id) - 1;

    if (count) {
      counts.set(id, count);
    } else {
      counts.delete(id);
    }

    io.emit(
      "presence",
      [...counts.keys()]
    );
  });
}


exports.publish = (
  sender,
  recipient,
  message
) => {
  function push(to, peer, mine) {
    io.to(room(to.id)).emit("chat", {
      id: peer.id,

      name: peer.name,

      messages: [
        {
          ...message,
          mine,
        },
      ],
    });
  }

  push(sender, recipient, true);

  push(recipient, sender, false);
};




exports.contactsChanged = () => {
  io.emit("contacts");
};



exports.closeSession = (session) => {
  if (!session) return;

  for (
    const socket of io.sockets.sockets.values()
  ) {
    if (socket.session === session) {
      socket.disconnect(true);
    }
  }
};