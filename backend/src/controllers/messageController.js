const messageService = require(
  "../services/messageService"
);

exports.send = async (req, res) => {
  const result = await messageService.send(
    req.user.id,

    req.validated
  );

  res.status(
    result.created ? 201 : 200
  ).json({
    message: result.message,
  });
};


exports.inbox = async (req, res) => {
  const chats = await messageService.inbox(
    req.user.id
  );

  res.status(200).json({
    me: req.user,

    chats,
  });
};