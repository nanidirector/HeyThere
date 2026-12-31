const chatSocket = require("../socket-io");

const messageService = require("../services/messageService");

exports.send = async (req, res) => {
  const result = await messageService.send(
    req.user.id,
    req.validated
  );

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

exports.lookup = async (req, res) => {
  const user =
    await messageService.findContactByEmail(
      req.user.id,
      req.validated.email
    );

  res.json({
    user,
  });
};

exports.history = async (req, res) => {
  const archive = require("../services/archiveService");

  const {
    scope,
    target,
  } = req.params;

  const page = await archive.history(
    req.user.id,
    scope,
    target,
    req.query.before
  );

  res.json(page);
};