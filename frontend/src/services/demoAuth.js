import { hash, compare } from "bcryptjs";

import {
  normalizeEmail,
  normalizePhone,
  isValidEmail,
} from "../utils/validation";

const accounts = [];

export async function signupUser({
  fullName,
  email,
  phone,
  password,
}) {
  const normalizedEmail = normalizeEmail(email);

  const normalizedPhone = normalizePhone(phone);

  const existingUser = accounts.find(
    (user) =>
      user.email === normalizedEmail ||
      user.phone === normalizedPhone
  );

  if (existingUser) {
    return {
      success: false,
      message:
        "An account with this email or phone number already exists.",
    };
  }

  const passwordHash = await hash(password, 10);

  const user = {
    fullName: fullName.trim(),
    email: normalizedEmail,
    phone: normalizedPhone,
    passwordHash,
  };

  accounts.push(user);

  return {
    success: true,
    message: "Demo account created! You can now log in.",
  };
}

export async function loginUser({
  identifier,
  password,
}) {
  const emailLogin = isValidEmail(identifier);

  const normalizedIdentifier = emailLogin
    ? normalizeEmail(identifier)
    : normalizePhone(identifier);

  const user = accounts.find((account) =>
    emailLogin
      ? account.email === normalizedIdentifier
      : account.phone === normalizedIdentifier
  );

  if (!user) {
    return {
      success: false,
      message: "Invalid email, phone number or password.",
    };
  }

  const passwordMatches = await compare(
    password,
    user.passwordHash
  );

  if (!passwordMatches) {
    return {
      success: false,
      message: "Invalid email, phone number or password.",
    };
  }

  return {
    success: true,
    message: `Demo login successful. Welcome, ${user.fullName}!`,
  };
}