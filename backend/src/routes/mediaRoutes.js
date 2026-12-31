const express = require("express");

const {
  rateLimit,
} = require("express-rate-limit");

const requireUser = require("../middleware/authMiddleware");

const controller = require("../controllers/mediaController");

const router = express.Router();

const limit = rateLimit({
  windowMs: 60000,
  limit: 10,

  keyGenerator: req => String(req.user.id),

  message: {
    message: "Upload limit reached. Try again in a minute.",
  },
});

router.use(requireUser);

router.get(
  "/:scope/:id",
  controller.validate,
  controller.open
);

router.post(
  "/:scope/:id",
  limit,
  controller.validate,
  controller.prepare,
  express.raw({
    type: "application/octet-stream",
    limit: "10mb",
    inflate: false,
  }),
  controller.upload
);

module.exports = router;