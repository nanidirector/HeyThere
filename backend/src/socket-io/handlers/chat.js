const messages = require("../../services/messageService");
const schema = require("../../validators/messageValidator");
const { userRoom } = require("./presence");

function publishMessage(io, sender, recipient, message) {
  function push(to, peer, mine) {
    io.to(userRoom(to.id)).emit("chat", {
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
}

function registerChat(io, socket) {
  const { user } = socket.data;

  socket.on("message:send", async (body, ack) => {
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

    try {
      const result = await messages.send(
        user.id,
        check.data
      );

      if (result.created) {
        publishMessage(
          io,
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
        "Message failed",
        err.code || err.name
      );

      ack({
        ok: false,
        error: "Could not save the message.",
      });
    }
  });
}

module.exports = {
  registerChat,
  publishMessage,
};