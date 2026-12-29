require("dotenv").config({
  quiet: true,
});

const jwt = require("jsonwebtoken");

const AppError = require("./AppError");

const secret = process.env.JWT_SECRET;

if (!secret || secret.length < 32) {
  throw new Error(
    "Set a strong JWT_SECRET in backend/.env"
  );
}

// Generate JWT

exports.sign = userId => {
  return jwt.sign(
    {
      userId,
    },

    secret,

    {
      algorithm: "HS256",
      expiresIn: "8h",
    }
  );
};

// Verify JWT

exports.verify = token => {
  try {
    const payload = jwt.verify(
      token,
      secret,
      {
        algorithms: ["HS256"],
      }
    );

    if (!payload.userId) {
      throw new Error("Missing user ID");
    }

    return payload.userId;
  } catch {
    throw new AppError(
      "UNAUTHORIZED",
      "Please log in again."
    );
  }
};