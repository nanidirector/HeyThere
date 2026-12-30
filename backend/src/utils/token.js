require("dotenv").config({ quiet: true });

const jwt = require("jsonwebtoken");
const { randomUUID } = require("node:crypto");
const AppError = require("./AppError");

const secret = process.env.JWT_SECRET;

if (!secret || secret.length < 32) {
  throw new Error("Set a strong JWT_SECRET in backend/.env");
}

function sign(userId) {
  return jwt.sign(
    { userId },
    secret,
    {
      algorithm: "HS256",
      expiresIn: "8h",
      jwtid: randomUUID(),
    }
  );
}

function verifySession(session) {
  try {
    const { userId, exp } = jwt.verify(
      session,
      secret,
      {
        algorithms: ["HS256"],
      }
    );

    const validId =
      typeof userId === "number"
        ? Number.isSafeInteger(userId) && userId > 0
        : typeof userId === "string" &&
          /^[1-9]\d{0,19}$/.test(userId);

    if (!validId || !Number.isSafeInteger(exp)) {
      throw new Error("Invalid session");
    }

    return {
      userId,
      expires: exp * 1000,
    };
  } catch {
    throw new AppError(
      "UNAUTHORIZED",
      "Please log in again."
    );
  }
}

function verify(session) {
  return verifySession(session).userId;
}

module.exports = {
  sign,
  verify,
  verifySession,
};