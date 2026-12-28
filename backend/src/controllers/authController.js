const { startSession } = require("../middleware/session");

const argon2 = require("argon2");

const { Validator } = require("sequelize");

const {
  parsePhoneNumberFromString,
} = require("libphonenumber-js");

const User = require("../models/User");

// Password hashing configuration

const options = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

// Remove unnecessary spaces

function text(value) {
  return typeof value === "string"
    ? value.trim()
    : "";
}

// Normalize phone number

function normalizePhone(value) {
  const raw = text(value);

  if (!/^\+?[\d ()-]{6,32}$/.test(raw)) {
    return "";
  }

  const phone = parsePhoneNumberFromString(raw, {
    defaultCountry: "IN",
    extract: false,
  });

  return phone?.isValid()
    ? phone.number
    : "";
}

// Validate password

function validPassword(value) {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length >= 8 &&
    value.length <= 128
  );
}

// =========================================
// SIGNUP CONTROLLER
// =========================================

exports.signup = async (req, res) => {
  const body = req.body || {};

  const name = text(
    body.name ?? body.fullName
  );

  const email = text(
    body.email
  ).toLowerCase();

  const phone = normalizePhone(body.phone);

  if (
    name.length < 2 ||
    name.length > 80 ||
    !Validator.isEmail(email) ||
    !phone ||
    !validPassword(body.password)
  ) {
    return res.status(400).json({
      success: false,

      message:
        "Check your name, email, phone and password (8–128 characters).",
    });
  }

  // Hash password

  const passwordHash = await argon2.hash(
    body.password,
    options
  );

  // Save user in MySQL

  await User.create({
    name,
    email,
    phone,
    passwordHash,
  });

  res.status(201).json({
    success: true,

    message:
      "Account created! You can now log in.",
  });
};

// =========================================
// LOGIN CONTROLLER
// =========================================

exports.login = async (req, res) => {
  const body = req.body || {};

  const id = text(
    body.identifier ??
      body.email ??
      body.phone
  );

  const email = id.toLowerCase();

  const phone = normalizePhone(id);

  if (
    (!Validator.isEmail(email) && !phone) ||
    !text(body.password) ||
    body.password.length > 128
  ) {
    return res.status(400).json({
      success: false,

      message:
        "Enter a valid email or phone number and your password.",
    });
  }

  // Search for user

  const user = await User.findOne({
    where: phone
      ? { phone }
      : { email },
  });

  let matches = false;

  // Verify password

  if (user) {
    matches = await argon2.verify(
      user.passwordHash,
      body.password
    );
  } else {
    await argon2.hash(
      body.password,
      options
    );
  }

  if (!matches) {
    return res.status(401).json({
      success: false,

      message:
        "Invalid email, phone number or password.",
    });
  }

  // Create JWT session

  startSession(res, user);

  res.status(200).json({
    success: true,

    message:
      "Login successful. Welcome, " +
      user.name +
      "!",
  });
};