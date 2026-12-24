import {
  parsePhoneNumberFromString,
} from "libphonenumber-js";

export function normalizePhone(value) {
  const text = value.trim();

  if (!/^\+?[\d ()-]{6,32}$/.test(text)) {
    return "";
  }

  const phone = parsePhoneNumberFromString(
    text,
    {
      defaultCountry: "IN",
      extract: false,
    }
  );

  return phone?.isValid()
    ? phone.number
    : "";
}

export function normalizeEmail(value) {
  return value.trim().toLowerCase();
}

export function isValidEmail(value) {
  const emailPattern =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  return (
    value.trim().length <= 254 &&
    emailPattern.test(value.trim())
  );
}

export function validateField(name, value) {
  switch (name) {

    case "fullName":

      if (!value.trim()) {
        return "Full name is required.";
      }

      if (value.trim().length < 2) {
        return "Enter at least 2 characters.";
      }

      if (value.trim().length > 80) {
        return "Name cannot exceed 80 characters.";
      }

      return "";

    case "email":

      if (!value.trim()) {
        return "Email is required.";
      }

      if (!isValidEmail(value)) {
        return "Enter a valid email address.";
      }

      return "";

    case "phone":

      if (!value.trim()) {
        return "Phone number is required.";
      }

      if (!normalizePhone(value)) {
        return "Enter a valid phone number.";
      }

      return "";

    case "password":

      if (!value.trim()) {
        return "Password is required.";
      }

      if (value.length < 8) {
        return "Password must contain at least 8 characters.";
      }

      if (value.length > 128) {
        return "Password cannot exceed 128 characters.";
      }

      return "";

    case "identifier":

      if (!value.trim()) {
        return "Email or phone number is required.";
      }

      if (
        !isValidEmail(value) &&
        !normalizePhone(value)
      ) {
        return "Enter a valid email or phone number.";
      }

      return "";

    default:
      return "";
  }
}