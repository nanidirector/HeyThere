const { z } = require("zod");

exports.send = z.object({
  recipientId: z.union([
    z.number()
      .int()
      .positive(),

    z.string()
      .regex(/^[1-9]\d{0,19}$/),
  ]),

  text: z
    .string()
    .trim()
    .min(
      1,
      "Message cannot be empty."
    )
    .max(2000),

  clientId: z
    .uuidv4()
    .transform(value =>
      value.toLowerCase()
    ),
});