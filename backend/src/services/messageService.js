const {
  Op,
  UniqueConstraintError,
} = require("sequelize");

const User = require("../models/User");
const Message = require("../models/Message");
const AppError = require("../utils/AppError");

function sameId(a, b) {
  return String(a) === String(b);
}

function bubble(row, userId) {
  return {
    id: row.id,
    senderId: row.senderId,
    text: row.text,
    media: row.media ?? null,
    at: row.createdAt.getTime(),
    mine: sameId(row.senderId, userId),
  };
}

// Save a message in the database.
exports.send = async (
  senderId,
  { recipientId, text, clientId },
  media = null
) => {
  if (sameId(senderId, recipientId)) {
    throw new AppError(
      "INVALID_INPUT",
      "Select another user."
    );
  }

  const recipient = await User.findByPk(recipientId, {
    attributes: ["id", "name"],
    raw: true,
  });

  if (!recipient) {
    throw new AppError(
      "NOT_FOUND",
      "Recipient not found."
    );
  }

  try {
    const row = await Message.create({
      senderId,
      recipientId,
      text,
      clientId,
      media,
    });

    return {
      created: true,
      recipient,
      message: bubble(row, senderId),
    };
  } catch (err) {
    if (!(err instanceof UniqueConstraintError)) {
      throw err;
    }

    const saved = await Message.findOne({
      where: {
        senderId,
        clientId,
      },
    });

    if (
      !saved ||
      !sameId(saved.recipientId, recipientId) ||
      saved.text !== text ||
      saved.media?.digest !== media?.digest
    ) {
      throw new AppError(
        "CONFLICT",
        "That request ID was already used."
      );
    }

    return {
      created: false,
      message: bubble(saved, senderId),
    };
  }
};

// Fetch conversations and messages.
exports.inbox = async (userId, afterId = "0") => {
  // Validate the message ID received from the frontend.
  if (
    typeof afterId !== "string" ||
    !/^(0|[1-9]\d{0,9})$/.test(afterId) ||
    Number(afterId) > 2147483647
  ) {
    throw new AppError(
      "INVALID_INPUT",
      "Invalid afterId."
    );
  }

  // Fetch all other registered users.
  const users = await User.findAll({
    where: {
      id: {
        [Op.ne]: userId,
      },
    },

    attributes: ["id", "name"],

    order: [
      ["name", "ASC"],
      ["id", "ASC"],
    ],

    raw: true,
  });

  // Fetch only messages involving the logged-in user.
  const rows = await Message.findAll({
    where: {
      [Op.or]: [
        { senderId: userId },
        { recipientId: userId },
      ],

      id: {
        [Op.gt]: Number(afterId),
      },
    },

    order: [["id", "ASC"]],
  });

  // Create an empty conversation for each contact.
  const chats = users.map((user) => ({
    ...user,
    messages: [],
  }));

  const byId = new Map(
    chats.map((chat) => [
      String(chat.id),
      chat,
    ])
  );

  // Place each message in the correct conversation.
  for (const row of rows) {
    const otherId = sameId(row.senderId, userId)
      ? row.recipientId
      : row.senderId;

    byId
      .get(String(otherId))
      ?.messages.push(bubble(row, userId));
  }

  // Display recently active conversations first.
  return chats.sort(
    (a, b) =>
      (b.messages.at(-1)?.id ?? 0) -
      (a.messages.at(-1)?.id ?? 0)
  );
};

exports.findContactByEmail = async (myId, email) => {
  const user = await User.findOne({
    where: { email },

    attributes: ["id", "name"],

    raw: true,
  });

  if (!user) {
    throw new AppError(
      "NOT_FOUND",
      "No account found."
    );
  }

  if (sameId(user.id, myId)) {
    throw new AppError(
      "INVALID_INPUT",
      "Enter someone else's email."
    );
  }

  return user;
};