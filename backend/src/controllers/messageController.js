const chatSocket = require("../realtime/chatSocket");
const messageService = require("../services/messageService");

// POST /api/messages
exports.send = async (req, res) => {
  const result = await messageService.send(
    req.user.id,
    req.validated
  );

  // Publish only newly created messages.
  if (result.created) {
    chatSocket.publish(
      req.user,
      result.recipient,
      result.message
    );
  }

  res.status(result.created ? 201 : 200).json({
    message: result.message,
  });
};

// GET /api/messages
exports.inbox = async (req, res) => {
  const chats = await messageService.inbox(
    req.user.id,
    req.query.afterId
  );

  res.json({
    me: req.user,
    chats,
  });
};