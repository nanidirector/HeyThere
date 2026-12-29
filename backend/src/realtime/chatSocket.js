const { WebSocket, WebSocketServer } = require("ws");
const { parse } = require("cookie");
const jwt = require("jsonwebtoken");

const token = require("../utils/token");
const authService = require("../services/authService");

const wss = new WebSocketServer({
  noServer: true,
  maxPayload: 1024,
});

// Attach WebSockets to our existing HTTP server.
exports.attach = (server) => {
  const origin =
    process.env.FRONTEND_ORIGIN || "http://localhost:5173";

  server.on("upgrade", async (req, socket, head) => {
    const onError = () => socket.destroy();

    socket.on("error", onError);

    // Accept connections only from our frontend.
    if (
      req.url !== "/api/live" ||
      req.headers.origin !== origin
    ) {
      return socket.destroy();
    }

    try {
      // Read the existing authentication cookie.
      const session = parse(
        req.headers.cookie || ""
      ).ht_session;

      // Verify the JWT.
      const id = token.verify(session);

      // Confirm that the user still exists.
      const user = await authService.getCurrentUser(id);

      // The JWT has already been verified above.
      const remaining =
        jwt.decode(session).exp * 1000 - Date.now();

      if (socket.destroyed || !(remaining > 0)) {
        return socket.destroy();
      }

      socket.off("error", onError);

      wss.handleUpgrade(req, socket, head, (ws) => {
        ws.userId = String(user.id);
        ws.session = session;
        ws.alive = true;

        ws.on("error", () => {
          ws.terminate();
        });

        // Confirm that the connection is still alive.
        ws.on("pong", () => {
          ws.alive = true;
        });

        // Messages must go through our validated REST API.
        ws.on("message", () => {
          ws.close(1008, "Use POST to send messages");
        });

        // Disconnect when the JWT expires.
        const expiry = setTimeout(() => {
          ws.close(4001, "Session expired");
        }, remaining);

        ws.on("close", () => {
          clearTimeout(expiry);
        });

        // Inform the frontend that authentication succeeded.
        ws.send(
          JSON.stringify({
            type: "ready",
            userId: ws.userId,
          })
        );
      });
    } catch {
      socket.destroy();
    }
  });

  // Detect broken or abandoned connections.
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) {
        ws.terminate();
      } else if (ws.readyState === WebSocket.OPEN) {
        ws.alive = false;
        ws.ping();
      }
    }
  }, 30000);

  server.on("close", () => {
    clearInterval(heartbeat);
  });
};

// Deliver a saved message to both participants.
exports.publish = (sender, recipient, message) => {
  for (const ws of wss.clients) {
    if (ws.readyState !== WebSocket.OPEN) {
      continue;
    }

    const mine = ws.userId === String(sender.id);

    // Only the sender and recipient can receive this message.
    if (!mine && ws.userId !== String(recipient.id)) {
      continue;
    }

    const peer = mine ? recipient : sender;

    const chat = {
      id: peer.id,
      name: peer.name,
      messages: [
        {
          ...message,
          mine,
        },
      ],
    };

    ws.send(
      JSON.stringify({
        type: "chat",
        chat,
      })
    );
  }
};

// Refresh contact lists after a new account is created.
exports.contactsChanged = () => {
  for (const ws of wss.clients) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: "contacts",
        })
      );
    }
  }
};

// Disconnect tabs belonging to a logged-out session.
exports.closeSession = (session) => {
  if (!session) return;

  for (const ws of wss.clients) {
    if (ws.session === session) {
      ws.close(4001, "Session changed");
    }
  }
};