async function request(path, options = {}) {
  const timeout = AbortSignal.timeout(15000);

  const response = await fetch(
    "/api/" + path,
    {
      credentials: "same-origin",

      ...options,

      signal: options.signal
        ? AbortSignal.any([
            options.signal,
            timeout,
          ])
        : timeout,
    }
  );

  // Handle expired login session

  if (response.status === 401) {
    window.location.replace("/login");

    throw new Error(
      "Please log in again."
    );
  }

  const data = await response
    .json()
    .catch(() => null);

  if (!response.ok || !data) {
    throw new Error(
      data?.message ||
        "Check the backend and Vite proxy."
    );
  }

  return data;
}

// Get conversations from database

export function loadInbox(signal) {
  return request("messages", {
    signal,
  });
}

// Send message to backend

export function saveMessage(
  me,
  recipientId,
  text,
  clientId
) {
  return request("messages", {
    method: "POST",

    headers: {
      "Content-Type": "application/json",

      "X-Chat-User": String(me.id),
    },

    body: JSON.stringify({
      recipientId,
      text,
      clientId,
    }),
  });
}

// Logout

export async function logout() {
  await request("auth/logout", {
    method: "POST",
  });

  window.location.replace("/login");
}