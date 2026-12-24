const User = require("../models/User");

const {
  validateSignup,
  validateLogin,
} = require("../utils/validation");

const {
  hashPassword,
  verifyPassword,
} = require("../services/passwordService");



async function signup(req, res) {
  const { error, data } = validateSignup(
    req.body || {}
  );

  if (error) {
    return res.status(400).json({
      success: false,

      message: error,
    });
  }

  const {
    name,
    email,
    phone,
    password,
  } = data;

  const passwordHash = await hashPassword(
    password
  );

  await User.create({
    name,
    email,
    phone,
    passwordHash,
  });

  return res.status(201).json({
    success: true,

    message:
      "Account created successfully! You can now log in.",
  });
}


async function login(req, res) {
  const { error, data } = validateLogin(
    req.body || {}
  );

  if (error) {
    return res.status(400).json({
      success: false,

      message: error,
    });
  }

  const { where, password } = data;

  const user = await User.findOne({
    where,
  });

  let passwordMatches = false;

  if (user) {
    passwordMatches = await verifyPassword(
      user.passwordHash,
      password
    );
  } else {
    // Perform comparable work for unknown users.
    await hashPassword(password);
  }

  if (!passwordMatches) {
    return res.status(401).json({
      success: false,

      message:
        "Invalid email, phone number or password.",
    });
  }

  return res.status(200).json({
    success: true,
    message : `Login successful. Welcome, ${user.name}!`,

    user :{
        id: user.id,
        name :user.name,
    },
});
}

module.exports ={
    signup,
    login,
};
