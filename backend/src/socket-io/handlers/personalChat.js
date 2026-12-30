const { z } = require("zod");

const auth = require("../../services/authService");
const messages = require("../../services/messageService");
const schema = require("../../validators/messageValidator");

const {
  roomFor,
  publishMessage,
} = require("./chat");

const emailSchema = z
  .string()
  .trim()
  .max(254)
  .toLowerCase()
  .pipe(z.email());

const joinSchema = schema.send
  .pick({
    recipientId: true,
  })
  .extend({
    roomId: z.string().max(50),
  })
  .strict();

function registerPersonalChat(io, socket) {
  const sender = socket.data.user;

  let selected;

  function leave() {
    if (selected) {
      socket.leave(selected.roomId);
    }

    selected = null;
  }

  socket.on("find_user", async (email, ack) => {
    if (typeof ack !== "function") {
      return;
    }

    const check = emailSchema.safeParse(email);

    if (!check.success) {
      return ack({
        ok: false,
        error: "Enter a valid email.",
      });
    }

    try {
      const user =
        await messages.findContactByEmail(
          check.data
        );

      if (!user) {
        return ack({
          ok: false,
          error: "No account found.",
        });
      }

      if (String(user.id) === String(sender.id)) {
        return ack({
          ok: false,
          error: "Enter someone else's email.",
        });
      }

      ack({
        ok: true,
        user,
      });
    } catch {
      ack({
        ok: false,
        error: "Search failed. Try again.",
      });
    }
  });

  socket.on("leave_room", body => {
    if (
      selected &&
      selected.roomId === body?.roomId
    ) {
      leave();
    }
  });

  socket.on("join_room", async (body, ack) => {
    if (typeof ack !== "function") {
      return;
    }

    const check = joinSchema.safeParse(body);

    if (!check.success) {
      return ack({
        ok: false,
        error: "Invalid room.",
      });
    }

    const {
      recipientId,
      roomId,
    } = check.data;

    if (
      String(recipientId) === String(sender.id) ||
      roomId !== roomFor(sender.id, recipientId)
    ) {
      return ack({
        ok: false,
        error: "Invalid room.",
      });
    }

    leave();

    selected = check.data;

    try {
      const peer =
        await auth.getCurrentUser(recipientId);

      if (
        !socket.connected ||
        selected !== check.data
      ) {
        return ack({
          ok: false,
          error: "Chat changed.",
        });
      }

      if (roomId !== roomFor(sender.id, peer.id)) {
        leave();

        return ack({
          ok: false,
          error: "Invalid contact.",
        });
      }

      socket.join(roomId);

      ack({
        ok: true,
        roomId,
      });
    } catch {
      if (selected === check.data) {
        leave();
      }

      ack({
        ok: false,
        error: "Could not join this chat.",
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

    const roomId = roomFor(
      sender.id,
      check.data.recipientId
    );

    if (
      body.roomId !== roomId ||
      selected?.roomId !== roomId ||
      !socket.rooms.has(roomId)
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

      if (result.created) {
        publishMessage(
          io,
          sender,
          result.recipient,
          result.message
        );
      }

      ack({
        ok: true,
        message: result.message,
      });
    } catch {
      ack({
        ok: false,
        error: "Could not save the message.",
      });
    }
  });
}

module.exports = registerPersonalChat;