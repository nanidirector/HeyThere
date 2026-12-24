const { Validator } = require("sequelize");

const {
  parsePhoneNumberFromString,
} = require("libphonenumber-js");

function cleanText(value) {
  return typeof value === "string"
    ? value.trim()
    : "";
}

function normalizeEmail(value) {
  return cleanText(value).toLowerCase();
}

function normalizePhone(value) {
  const raw = cleanText(value);

  if (!/^\+?[\d ()-]{6,32}$/.test(raw)) {
    return "";
  }

  const phone = parsePhoneNumberFromString(
    raw,
    {
      defaultCountry: "IN",
      extract: false,
    }
  );

  return phone?.isValid()
    ? phone.number
    : "";
}

function isValidEmail(email) {
  return (
    typeof email === "string" &&
    email.length <= 254 &&
    Validator.isEmail(email)
  );
}

function validateSignup(body) {
  const name = cleanText(
    body.name ?? body.fullName
  );

  const email = normalizeEmail(body.email);

  const phone = normalizePhone(body.phone);

  const password = body.password;

  if (name.length < 2 || name.length > 80) {
    return {
      error: "Name must contain 2 to 80 characters.",
    };
  }

  if (!isValidEmail(email)) {
    return {
      error: "Enter a valid email address.",
    };
  }

  if (!phone) {
    return {
      error: "Enter a valid phone number.",
    };
  }

  if (
    typeof password !== "string" ||
    !password.trim() ||
    password.length < 8 ||
    password.length > 128
  ) {
    return {
      error:
        "Password must contain 8 to 128 characters.",
    };
  }

  return {
    data: {
      name,
      email,
      phone,
      password,
    },
  };
}

function validateLogin(body) {
  const identifier = cleanText(
    body.identifier ??
    body.email ??
    body.phone
  );

  const password = body.password;

  if (!identifier) {
    return {
      error: "Email or phone number is required.",
    };
  }

  if (
    typeof password !== "string" ||
    !password.trim() ||
    password.length > 128
  ) {
    return {
      error: "Enter a valid password.",
    };
  }

  const email = normalizeEmail(identifier);

  const phone = normalizePhone(identifier);

  if (!isValidEmail(email) && !phone) {
    return {
      error: "Enter a valid email or phone number.",
    };
  }

  return {
    data: {
      where: phone
        ? { phone }
        : { email },

      password,
    },
  };
}

module.exports = {
  validateSignup,
  validateLogin,
};