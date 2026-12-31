const router = require("express").Router();
const { z } = require("zod");
const { rateLimit } = require("express-rate-limit");

const requireUser = require(
  "../middleware/authMiddleware"
);

const validate = require(
  "../middleware/validate"
);

const ai = require(
  "../controllers/aiController"
);

const schema = z.strictObject({
  scope: z.enum(["dm", "group"]),

  target: z.string().regex(/^[1-9]\d{0,19}$/),

  draft: z.string().max(500),

  ids: z.array(
    z.number()
      .int()
      .positive()
      .max(2147483647)
  ).max(5),
})
.refine(
  value =>
    value.scope !== "group" ||
    Number(value.target) <= 2147483647
)
.refine(
  value =>
    value.ids.every(
      (number, index) =>
        !index ||
        number > value.ids[index - 1]
    )
);

const limit = rateLimit({
  windowMs: 60000,

  limit: 15,

  keyGenerator: req => String(req.user.id),

  message: {
    message:
      "AI limit reached. Try again in a minute.",
  },
});

router.post(
  "/suggest",
  requireUser,
  limit,
  validate(schema),
  ai.suggest
);

module.exports = router;