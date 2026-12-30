import { socket } from "./socket";

async function request(path, options = {}) {
  const timeout = AbortSignal.timeout(15000);

  const response = await fetch("/api/" + path, {
    credentials: "same-origin",
    ...options,

    signal: options.signal
      ? AbortSignal.any([options.signal, timeout])
      : timeout,
  });

  if (response.status === 401) {
    window.location.replace("/login");

    throw new Error("Please log in again.");
  }

  const data = await response.json().catch(() => null);

  if (!response.ok || !data) {
    throw new Error(
      data?.message ||
      "Check your backend and Vite proxy."
    );
  }

  return data;
}

export function loadInbox(signal, afterId = 0) {
  return request(
    "messages?afterId=" + afterId,
    { signal }
  );
}

let joining;

export async function joinPersonalRoom(recipientId) {
  const key = socket.id + ":" + recipientId;

  if (joining?.key === key) {
    return joining.promise;
  }

  const promise = socket
    .timeout(5000)
    .emitWithAck("join_room", {
      recipientId,
    })
    .then(reply => {
      if (!reply?.ok) {
        throw new Error(
          reply?.error || "Could not join chat."
        );
      }

      return reply.room;
    });

  joining = {
    key,
    promise,
  };

  try {
    return await promise;
  } catch (err) {
    if (joining?.promise === promise) {
      joining = undefined;
    }

    throw err;
  }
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

  const sendHttp = () =>
    request("messages", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
        "X-Chat-User": String(me.id),
      },

      body: JSON.stringify(body),
    });

  if (!socket.connected) {
    return sendHttp();
  }

  await joinPersonalRoom(recipientId);

  if (!socket.connected) {
    return sendHttp();
  }

  let reply;

  try {
    reply = await socket
      .timeout(8000)
      .emitWithAck("new_message", body);
  } catch {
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