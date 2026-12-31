const { randomUUID } = require("node:crypto");
const { UniqueConstraintError } = require("sequelize");

const {
  Group,
  Member,
  GroupMessage,
} = require("../models/groups");

const AppError = require("../utils/AppError");

function summary(group, userId) {
  const result = {
    id: group.id,
    name: group.name,
  };

  if (String(group.ownerId) === String(userId)) {
    result.invite = group.invite;
  }

  return result;
}

exports.list = async userId => {
  const rows = await Member.findAll({
    where: { userId },
    include: ["group"],
    order: [["groupId", "DESC"]],
  });

  return rows.map(row => summary(row.group, userId));
};

exports.create = (userId, name) => {
  return Group.sequelize.transaction(async transaction => {
    const group = await Group.create(
      {
        name,
        ownerId: userId,
        invite: randomUUID(),
      },
      { transaction }
    );

    await Member.create(
      {
        userId,
        groupId: group.id,
      },
      { transaction }
    );

    return summary(group, userId);
  });
};

exports.join = async (userId, invite) => {
  const group = await Group.findOne({
    where: { invite },
  });

  if (!group) {
    throw new AppError(
      "INVALID_INPUT",
      "Invalid invite code."
    );
  }

  await Member.findOrCreate({
    where: {
      userId,
      groupId: group.id,
    },
  });

  return summary(group, userId);
};

async function checkMember(userId, groupId) {
  const row = await Member.findOne({
    where: {
      userId,
      groupId,
    },
  });

  if (!row) {
    throw new AppError(
      "FORBIDDEN",
      "Join this group first."
    );
  }
}

exports.checkMember = checkMember;

function bubble(row, senderName) {
  return {
    id: row.id,
    groupId: row.groupId,
    senderId: row.senderId,
    senderName,
    text: row.text,
    media: row.media ?? null,
    at: row.createdAt.getTime(),
  };
}

exports.history = async groupId => {
  const rows = await GroupMessage.findAll({
    where: { groupId },

    order: [["id", "DESC"]],

    limit: 50,

    include: [
      {
        association: "sender",
        attributes: ["name"],
      },
    ],
  });

  return rows
    .reverse()
    .map(row => bubble(row, row.sender.name));
};

exports.send = async (
  user,
  { groupId, clientId, text },
  media = null
) => {
  const senderId = user.id;

  await checkMember(senderId, groupId);

  try {
    const row = await GroupMessage.create({
      groupId,
      senderId,
      text,
      clientId,
      media,
    });

    return {
      message: bubble(row, user.name),
      created: true,
    };
  } catch (err) {
    if (!(err instanceof UniqueConstraintError)) {
      throw err;
    }

    const row = await GroupMessage.findOne({
      where: {
        senderId,
        clientId,
      },
    });

    if (
      !row ||
      row.groupId !== groupId ||
      row.text !== text ||
      row.media?.digest !== media?.digest
    ) {
      throw new AppError(
        "CONFLICT",
        "Message ID already used."
      );
    }

    return {
      message: bubble(row, user.name),
      created: false,
    };
  }
};