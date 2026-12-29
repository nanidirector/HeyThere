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

    text: row.text,

    at: row.createdAt.getTime(),

    mine: sameId(row.senderId, userId),
  };
}


exports.send = async (
  senderId,
  {
    recipientId,
    text,
    clientId,
  }
) => {
  // Prevent messaging yourself

  if (sameId(senderId, recipientId)) {
    throw new AppError(
      "INVALID_INPUT",
      "Select another user."
    );
  }

  // Check whether recipient exists

  const recipient = await User.findByPk(
    recipientId,
    {
      attributes: ["id"],
    }
  );

  if (!recipient) {
    throw new AppError(
      "NOT_FOUND",
      "Recipient not found."
    );
  }

  try {
    // Store message in the database

    const row = await Message.create({
      senderId,

      recipientId,

      text,

      clientId,
    });

    return {
      created: true,

      message: bubble(row, senderId),
    };
  } catch (err) {
    // Handle duplicate request attempts

    if (
      !(err instanceof UniqueConstraintError)
    ) {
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
      !sameId(
        saved.recipientId,
        recipientId
      ) ||
      saved.text !== text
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

exports.inbox = async userId => {
  // Fetch registered users except current user

  const users = await User.findAll({
    where: {
      id: {
        [Op.ne]: userId,
      },
    },

    attributes: [
      "id",
      "name",
    ],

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
          senderId: userId,
        },

        {
          recipientId: userId,
        },
      ],
    },

    order: [
      ["id", "ASC"],
    ],
  });

  // Create the conversation list

  const chats = users.map(user => ({
    ...user,

    messages: [],
  }));

  // Create a lookup map

  const byId = new Map(
    chats.map(chat => [
      String(chat.id),
      chat,
    ])
  );

  // Group messages by conversation

  for (const row of rows) {
    const otherId = sameId(
      row.senderId,
      userId
    )
      ? row.recipientId
      : row.senderId;

    byId
      .get(String(otherId))
      ?.messages.push(
        bubble(row, userId)
      );
  }

  // Sort recent conversations first

  return chats.sort(
    (a, b) =>
      (b.messages.at(-1)?.id ?? 0) -
      (a.messages.at(-1)?.id ?? 0)
  );
};