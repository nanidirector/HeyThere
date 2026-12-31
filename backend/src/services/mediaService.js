const ArchivedChat = require("../models/ArchivedChat");

const { createHash } = require("node:crypto");

const User = require("../models/User");
const Message = require("../models/Message");

const {
  GroupMessage,
} = require("../models/groups");

const messages = require("./messageService");
const groups = require("./groupService");
const storage = require("./s3Service");

const AppError = require("../utils/AppError");

const allowed = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "application/pdf",
  "application/zip",
]);

exports.checkTarget = async (userId, scope, id) => {
  if (scope === "group") {
    return groups.checkMember(userId, Number(id));
  }

  if (String(userId) === id) {
    throw new AppError(
      "INVALID_INPUT",
      "Select another user."
    );
  }

  const peer = await User.findByPk(id, {
    attributes: ["id"],
  });

  if (!peer || String(peer.id) !== id) {
    throw new AppError(
      "NOT_FOUND",
      "Recipient not found."
    );
  }
};

async function inspect(body, encoded) {
  if (!Buffer.isBuffer(body) || !body.length) {
    throw new AppError(
      "INVALID_INPUT",
      "Choose a non-empty file."
    );
  }

  const {
    fileTypeFromBuffer,
  } = await import("file-type");

  const info = await fileTypeFromBuffer(body)
    .catch(() => null);

  if (!allowed.has(info?.mime)) {
    throw new AppError(
      "UNSUPPORTED_MEDIA",
      "Unsupported or damaged file."
    );
  }

  let stem;

  try {
    stem = decodeURIComponent(encoded || "file")
      .replace(/\.[^.]*$/, "")
      .replace(/[^\p{L}\p{M}\p{N} _-]/gu, "_")
      .trim()
      .slice(0, 90);
  } catch {
    throw new AppError(
      "INVALID_INPUT",
      "Invalid filename."
    );
  }

  return {
    ...info,
    name: (stem || "file") + "." + info.ext,
  };
}

exports.send = async (
  user,
  scope,
  id,
  clientId,
  name,
  body
) => {
  const file = await inspect(body, name);

  const media = await storage.upload(body, file);

  media.digest = createHash("sha256")
    .update(body)
    .digest("hex");

  const data = {
    clientId,
    text: "📎 " + media.name,
  };

  let result;

  try {
    result =
      scope === "group"
        ? await groups.send(
            user,
            {
              ...data,
              groupId: Number(id),
            },
            media
          )
        : await messages.send(
            user.id,
            {
              ...data,
              recipientId: id,
            },
            media
          );
  } catch (err) {
    if (
      err instanceof AppError ||
      err.name === "SequelizeForeignKeyConstraintError"
    ) {
      await storage.remove(media.key);
    } else {
      console.error(
        "Check upload against database",
        media.key
      );
    }

    throw err;
  }

  if (!result.created) {
    await storage.remove(media.key);
  }

  return result;
};

exports.link = async (
  userId,
  scope,
  id
) => {
  const Model =
    scope === "group"
      ? GroupMessage
      : Message;

  const row =
    await Model.findByPk(id) ??
    await ArchivedChat.findOne({
      where: {
        scope,
        id,
      },
    });

  if (!row?.media?.key) {
    throw new AppError(
      "NOT_FOUND",
      "File not found."
    );
  }

  if (scope === "group") {
    await groups.checkMember(
      userId,
      row.groupId
    );
  } else if (
    ![row.senderId, row.recipientId]
      .map(String)
      .includes(String(userId))
  ) {
    throw new AppError(
      "FORBIDDEN",
      "This file is private."
    );
  }

  return storage.resolve(row.media);
};