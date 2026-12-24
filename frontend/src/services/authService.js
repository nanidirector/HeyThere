const API_URL = "/api/auth";

async function sendRequest(endpoint, body) {
  try {
    const response = await fetch(
      `${API_URL}/${endpoint}`,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(body),

        signal: AbortSignal.timeout(15000),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,

        message:
          result.message ||
          "Request failed. Please try again.",
      };
    }

    return {
      success: result.success,

      message: result.message,

      user: result.user,
    };

  } catch (error) {
    if (error.name === "TimeoutError") {
      return {
        success: false,

        message:
          "Request timed out. Please try again.",
      };
    }

    return {
      success: false,

      message:
        "Unable to reach the server. Please try again.",
    };
  }
}


export async function signupUser({
  fullName,
  email,
  phone,
  password,
}) {
  return sendRequest("signup", {
    name: fullName,
    email,
    phone,
    password,
  });
}



export async function loginUser({
  identifier,
  password,
}) {
  return sendRequest("login", {
    identifier,
    password,
  });
}