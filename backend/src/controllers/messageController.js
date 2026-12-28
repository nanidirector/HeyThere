const {
  Op,
  Validator,
  UniqueConstraintError,
} = require("sequelize");

const Message =require("../models/Message");

const User = require("../models/User");
// Format database messages for React

function bubble(row, userId) {
  return {
    id: row.id,

    text: row.text,

    at: row.createdAt.getTime(),

    mine: row.senderId === userId,
  };
}

// ======================================
// SEND MESSAGE
// ======================================

exports.send = async (req, res) => {
  const senderId = req.user.id;

  const {
    recipientId,
    text,
    clientId,
  } = req.body || {};

  // Check whether the account has changed

  if (
    req.get("X-Chat-User") &&
    req.get("X-Chat-User") !== String(senderId)
  ) {
    return res.status(409).json({
      message:
        "Account changed. Reload this page.",
    });
  }

  // Validate incoming data

  if (
    !Number.isSafeInteger(recipientId) ||
    recipientId < 1 ||
    recipientId === senderId ||
    typeof text !== "string" ||
    !text.trim() ||
    text.trim().length > 2000 ||
    typeof clientId !== "string" ||
    !Validator.isUUID(clientId, 4)
  ) {
    return res.status(400).json({
      message:
        "Check the recipient, message and client ID.",
    });
  }

  // Find recipient

  const recipient = await User.findByPk(
    recipientId,
    {
      attributes: ["id"],
    }
  );

  if (!recipient) {
    return res.status(404).json({
      message: "Recipient not found.",
    });
  }

  let row;

  try {
    // Insert the message into MySQL

    row = await Message.create({
      senderId,

      recipientId,

      text: text.trim(),

      clientId,
    });
  } catch (error) {
    // Handle duplicate requests

    if (
      !(error instanceof UniqueConstraintError)
    ) {
      throw error;
    }

    const saved = await Message.findOne({
      where: {
        senderId,
        clientId,
      },
    });

    if (
      !saved ||
      saved.recipientId !== recipientId ||
      saved.text !== text.trim()
    ) {
      return res.status(409).json({
        message:
          "That request ID was already used.",
      });
    }

    return res.json({
      message: bubble(saved, senderId),
    });
  }

  res.status(201).json({
    message: bubble(row, senderId),
  });
};

// ======================================
// FETCH CONVERSATIONS AND MESSAGES
// ======================================

exports.inbox = async (req, res) => {
  const id = req.user.id;

  // Get other registered users

  const users = await User.findAll({
    where: {
      id: {
        [Op.ne]: id,
      },
    },

    attributes: ["id", "name"],

    order: [
      ["name", "ASC"],
      ["id", "ASC"],
    ],

    raw: true,
  });

  // Fetch messages involving current user

  const rows = await Message.findAll({
    where: {
      [Op.or]: [
        {
          senderId: id,
        },

        {
          recipientId: id,
        },
      ],
    },

    order: [["id", "ASC"]],
  });

  // Prepare conversation objects

  const chats = users.map((user) => ({
    ...user,
    messages: [],
  }));

  // Create a lookup map

  const byId = new Map(
    chats.map((chat) => [
      chat.id,
      chat,
    ])
  );

  // Group messages into conversations

  for (const row of rows) {
    const otherId =
      row.senderId === id
        ? row.recipientId
        : row.senderId;

    byId
      .get(otherId)
      ?.messages.push(
        bubble(row, id)
      );
  }

  // Recent conversations appear first

  chats.sort(
    (a, b) =>
      (b.messages.at(-1)?.id ?? 0) -
      (a.messages.at(-1)?.id ?? 0)
  );

  res.json({
    me: req.user,
    chats,
  });
};