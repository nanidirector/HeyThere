const { z } = require("zod");

const media = require("../services/mediaService");
const chat = require("../socket-io");

const AppError = require("../utils/AppError");

exports.validate = (req, res, next) => {
  const { scope, id } = req.params;

  if (
    !["dm", "group"].includes(scope) ||
    !/^[1-9]\d{0,19}$/.test(id) ||
    (
      (scope === "group" || req.method !== "POST") &&
      Number(id) > 2147483647
    )
  ) {
    throw new AppError(
      "INVALID_INPUT",
      "Invalid chat or message ID."
    );
  }

  next();
};

exports.prepare = async (req, res, next) => {
  const { scope, id } = req.params;

  const origin =
    process.env.FRONTEND_ORIGIN ||
    "http://localhost:5173";

  if (
    req.get("Origin") &&
    req.get("Origin") !== origin
  ) {
    throw new AppError(
      "FORBIDDEN",
      "Invalid origin."
    );
  }

  if (
    !req.is("application/octet-stream") ||
    !z.uuidv4()
      .safeParse(req.get("X-Client-Id"))
      .success
  ) {
    throw new AppError(
      "INVALID_INPUT",
      "Invalid file request."
    );
  }

  await media.checkTarget(
    req.user.id,
    scope,
    id
  );

  next();
};

exports.upload = async (req, res) => {
  const { scope, id } = req.params;

  const result = await media.send(
    req.user,
    scope,
    id,
    req.get("X-Client-Id"),
    req.get("X-File-Name"),
    req.body
  );

  if (result.created) {
    if (scope === "group") {
      chat.publishGroup(result.message);
    } else {
      chat.publish(
        req.user,
        result.recipient,
        result.message
      );
    }
  }

  res.status(result.created ? 201 : 200).json({
    message: result.message,
  });
};

exports.open = async (req, res, next) => {
  const file = await media.link(
    req.user.id,
    req.params.scope,
    req.params.id
  );

  if (file.url) {
    return res.redirect(302, file.url);
  }

  res.set(
    "X-Content-Type-Options",
    "nosniff"
  );

  if (file.type.startsWith("application/")) {
    res.attachment(file.name);
  }

  res.type(file.type);

  res.sendFile(
    file.path,
    {
      cacheControl: false,
    },
    err => {
      if (!err) return;

      if (err.code === "ENOENT") {
        return next(
          new AppError(
            "NOT_FOUND",
            "Attachment missing."
          )
        );
      }

      next(err);
    }
  );
};