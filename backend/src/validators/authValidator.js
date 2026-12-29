const { z } = require("zod");

const {
  parsePhoneNumberFromString,
} = require("libphonenumber-js");

// Normalize phone numbers

function normalizePhone(value) {
  if (!/^\+?[\d ()-]{6,32}$/.test(value)) {
    return "";
  }

  const number = parsePhoneNumberFromString(
    value,
    {
      defaultCountry: "IN",
      extract: false,
    }
  );

  return number?.isValid()
    ? number.number
    : "";
}

// Email validation

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email());

// Phone validation

const phone = z
  .string()
  .trim()
  .transform(normalizePhone)
  .pipe(
    z.string().min(
      1,
      "Enter a valid phone number."
    )
  );

// Password validation

const password = z
  .string()
  .max(128)
  .refine(
    value => value.trim().length > 0,
    "Enter your password."
  );

// Signup validation schema

exports.signup = z.preprocess(
  body => ({
    ...body,

    name: body?.name ?? body?.fullName,
  }),

  z.object({
    name: z
      .string()
      .trim()
      .min(2)
      .max(80),

    email,

    phone,

    password: password.min(
      8,
      "Use at least 8 characters."
    ),
  })
);

// Login validation schema

exports.login = z.preprocess(
  body => ({
    identifier:
      body?.identifier ??
      body?.email ??
      body?.phone,

    password: body?.password,
  }),

  z.object({
    identifier: z.union(
      [email, phone],
      {
        error:
          "Enter a valid email or phone number.",
      }
    ),

    password,
  })
);