require("dotenv").config({ quiet: true });

const jwt = require("jsonwebtoken");
const User = require("../models/User");

const secret = process.env.JWT_SECRET;

if (!secret || secret.length < 32) {
  throw new Error(
    "Set JWT_SECRET in backend/.env before starting the server."
  );
}

const options = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  path: "/api",
};

// Create the authentication session

exports.startSession = (res, user) => {
  const token = jwt.sign(
    {
      userId: user.id,
    },
    secret,
    {
      algorithm: "HS256",
      expiresIn: "8h",
    }
  );

  res.cookie("ht_session", token, {
    ...options,
    maxAge: 8 * 60 * 60 * 1000,
  });
};

// Logout

exports.logout = (req, res) => {
  res.clearCookie("ht_session", options);

  res.json({
    success: true,
  });
};

// Verify authenticated user

exports.requireUser = async (req, res, next) => {
  res.set("Cache-Control", "no-store");

  let payload;

  try {
    payload = jwt.verify(
      req.cookies.ht_session,
      secret,
      {
        algorithms: ["HS256"],
      }
    );
  } catch {
    return res.status(401).json({
      message: "Please log in again.",
    });
  }

  const user = await User.findByPk(payload.userId, {
    attributes: ["id", "name"],
  });

  if (!user) {
    return res.status(401).json({
      message: "Please log in again.",
    });
  }

  req.user = user;

  next();
};