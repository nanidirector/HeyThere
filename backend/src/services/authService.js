const argon2 = require("argon2");

const {
  UniqueConstraintError,
} = require("sequelize");

const User = require("../models/User");

const AppError = require("../utils/AppError");

// Password hashing configuration

const options = {
  type: argon2.argon2id,

  memoryCost: 19456,

  timeCost: 2,

  parallelism: 1,
};

exports.signup = async ({
  name,
  email,
  phone,
  password,
}) => {
  const passwordHash = await argon2.hash(
    password,
    options
  );

  try {
    await User.create({
      name,

      email,

      phone,

      passwordHash,
    });
  } catch (err) {
    if (
      err instanceof UniqueConstraintError
    ) {
      throw new AppError(
        "CONFLICT",
        "Email or phone already registered."
      );
    }

    throw err;
  }
};

exports.login = async ({
  identifier,
  password,
}) => {
  const where = identifier.includes("@")
    ? {
        email: identifier,
      }
    : {
        phone: identifier,
      };

  const user = await User.findOne({
    where,
  });

  let matches = false;

  if (user) {
    matches = await argon2.verify(
      user.passwordHash,
      password
    );
  } else {
    // Perform comparable password hashing work
    // when the account does not exist.

    await argon2.hash(password, options);
  }

  if (!matches) {
    throw new AppError(
      "UNAUTHORIZED",
      "Invalid email, phone number or password."
    );
  }

  return {
    id: user.id,

    name: user.name,
  };
};

exports.getCurrentUser = async id => {
  const user = await User.findByPk(id, {
    attributes: ["id", "name"],

    raw: true,
  });

  if (!user) {
    throw new AppError(
      "UNAUTHORIZED",
      "Please log in again."
    );
  }

  return user;
};