const router = require("express").Router();

const {
  rateLimit,
} = require("express-rate-limit");

const validate = require(
  "../middleware/validate"
);

const schema = require(
  "../validators/authValidator"
);

const controller = require(
  "../controllers/authController"
);

// Limit repeated authentication requests

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 30,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,

    message:
      "Too many attempts. Try again later.",
  },
});

// Signup

router.post(
  "/signup",

  limiter,

  validate(schema.signup),

  controller.signup
);

// Login

router.post(
  "/login",

  limiter,

  validate(schema.login),

  controller.login
);

// Logout

router.post(
  "/logout",

  controller.logout
);

module.exports = router;