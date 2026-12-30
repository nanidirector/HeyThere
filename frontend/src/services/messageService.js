import { socket } from "./socket";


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
        "Check your backend and Vite proxy."
    );
  }

  return data;
}


export function loadInbox(
  signal,
  afterId = 0
) {
  return request(
    "messages?afterId=" + afterId,
    { signal }
  );
}


export async function saveMessage(
  me,
  recipientId,
  text,
  clientId
) {
  const body = {
    recipientId,
    text,
    clientId,
  };


  // HTTP fallback

  const sendHttp = () =>
    request("messages", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",

        "X-Chat-User": String(me.id),
      },

      body: JSON.stringify(body),
    });


  // Use HTTP when Socket.IO is disconnected

  if (!socket.connected) {
    return sendHttp();
  }


  let reply;

  try {
    reply = await socket
      .timeout(8000)
      .emitWithAck(
        "message:send",
        body
      );
  } catch {
    // Reuse clientId to prevent duplicate saves.

    return sendHttp();
  }


  if (!reply?.ok) {
    throw new Error(
      reply?.error || "Message failed."
    );
  }

  return {
    message: reply.message,
  };
}

export async function logout() {
  await request("auth/logout", {
    method: "POST",
  });

  socket.disconnect();

  window.location.replace("/login");
}