const auth = require("../../services/authService");
const messages = require("../../services/messageService");
const schema = require("../../validators/messageValidator");
const { publishMessage } = require("./chat");

const joinSchema = schema.send
  .pick({ recipientId: true })
  .strict();

function roomFor(a, b) {
  return "dm:" + [String(a), String(b)]
    .sort()
    .join(":");
}

function registerPersonalChat(io, socket) {
  const sender = socket.data.user;

  let currentRoom;
  let selection = 0;

  socket.on("join_room", async (body, ack) => {
    if (typeof ack !== "function") {
      return;
    }

    const check = joinSchema.safeParse(body);

    if (
      !check.success ||
      String(check.data.recipientId) === String(sender.id)
    ) {
      return ack({
        ok: false,
        error: "Select another user.",
      });
    }

    const request = ++selection;

    try {
      const peer = await auth.getCurrentUser(
        check.data.recipientId
      );

      if (request !== selection || !socket.connected) {
        return ack({
          ok: false,
          error: "Chat changed.",
        });
      }

      const room = roomFor(sender.id, peer.id);

      if (currentRoom && currentRoom !== room) {
        socket.leave(currentRoom);
      }

      socket.join(room);

      currentRoom = room;

      ack({
        ok: true,
        room,
      });
    } catch (err) {
      const error =
        err.code === "UNAUTHORIZED"
          ? "Contact not found."
          : "Could not open this chat.";

      ack({
        ok: false,
        error,
      });
    }
  });

  socket.on("new_message", async (body, ack) => {
    if (typeof ack !== "function") {
      return;
    }

    const check = schema.send.safeParse(body);

    if (!check.success) {
      return ack({
        ok: false,
        error: "Invalid message.",
      });
    }

    const room = roomFor(
      sender.id,
      check.data.recipientId
    );

    if (
      room !== currentRoom ||
      !socket.rooms.has(room)
    ) {
      return ack({
        ok: false,
        error: "Open this chat first.",
      });
    }

    try {
      const result = await messages.send(
        sender.id,
        check.data
      );

      const {
        recipient,
        message,
        created,
      } = result;

      if (created) {
        io.to(room).emit("new_message", {
          sender,
          recipient,
          message,
        });

        publishMessage(
          io.except(room),
          sender,
          recipient,
          message
        );
      }

      ack({
        ok: true,
        message,
      });
    } catch (err) {
      console.error(
        "Personal message failed",
        err.code || err.name
      );

      ack({
        ok: false,
        error: "Could not save the message.",
      });
    }
  });
}

module.exports = registerPersonalChat;