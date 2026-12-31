const router = require("express").Router();

const { rateLimit } = require("express-rate-limit");

const requireUser = require("../middleware/authMiddleware");

const validate = require("../middleware/validate");

const schema = require("../validators/messageValidator");

const controller = require("../controllers/messageController");

const lookupLimit = rateLimit({
  windowMs: 60000,

  limit: 20,

  keyGenerator: req => String(req.user.id),

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    message: "Too many searches. Try again in a minute.",
  },
});

router.use(requireUser);

router.get(
  "/history/:scope/:target",
  controller.history
);

router.post(
  "/lookup",
  lookupLimit,
  validate(schema.lookup),
  controller.lookup
);

router.get(
  "/",
  controller.inbox
);

router.post(
  "/",
  validate(schema.send),
  controller.send
);

module.exports = router;