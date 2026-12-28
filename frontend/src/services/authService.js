async function post(action, body) {
  try {
    const response = await fetch(
      "/api/auth/" + action,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(body),

        signal: AbortSignal.timeout(15000),
      }
    );

    const data = await response.json();

    return {
      success:
        response.ok &&
        data.success === true,

      message:
        data.message ||
        "Unexpected API response.",
    };
  } catch {
    return {
      success: false,

      message:
        "Could not reach the API. Check the backend and Vite proxy.",
    };
  }
}

// Signup

export function signupUser({
  fullName,
  email,
  phone,
  password,
}) {
  return post("signup", {
    name: fullName,
    email,
    phone,
    password,
  });
}

// Login

export async function loginUser({
  identifier,
  password,
}) {
  const result = await post("login", {
    identifier,
    password,
  });

  if (result.success) {
    window.location.replace("/chat");
  }

  return result;
}