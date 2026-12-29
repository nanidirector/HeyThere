const router = require("express").Router();

const requireUser = require(
  "../middleware/authMiddleware"
);

const validate = require(
  "../middleware/validate"
);

const schema = require(
  "../validators/messageValidator"
);

const controller = require(
  "../controllers/messageController"
);

// Protect all message endpoints

router.use(requireUser);

// Get previous messages

router.get(
  "/",

  controller.inbox
);

// Send a new message

router.post(
  "/",

  validate(schema.send),

  controller.send
);

module.exports = router;