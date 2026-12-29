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

// Protect all message routes

router.use(requireUser);

// Fetch conversations

router.get(
  "/",

  controller.inbox
);

// Send a message

router.post(
  "/",

  validate(schema.send),

  controller.send
);

module.exports = router;