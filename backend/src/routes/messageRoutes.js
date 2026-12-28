const router = require("express").Router();

const {
  requireUser,
} = require("../middleware/session");

const {
  inbox,
  send,
} = require("../controllers/messageController");

// Authenticate the user before processing requests

router.use(requireUser);

// Get previous messages

router.get("/", inbox);

// Store a new message

router.post("/", send);

module.exports = router;