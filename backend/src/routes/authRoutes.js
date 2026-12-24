const express = require("express");

const {
  rateLimit,
} = require("express-rate-limit");

const {
  signup,
  login,
} = require("../controllers/authController");

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 30,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,

    message:
      "Too many requests. Please try again later.",
  },
});

router.use(authLimiter);

router.post("/signup", signup);

router.post("/login", login);

module.exports = router;