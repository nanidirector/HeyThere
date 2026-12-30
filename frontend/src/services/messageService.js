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

export function roomFor(a, b) {
  return "dm:" + [String(a), String(b)]
    .sort()
    .join(":");
}

export async function findUser(email) {
  if (!socket.connected) {
    throw new Error(
      "Wait for the chat to reconnect."
    );
  }

  const result = await socket
    .timeout(5000)
    .emitWithAck("find_user", email.trim());

  if (!result?.ok) {
    throw new Error(
      result?.error || "Search failed."
    );
  }

  return result.user;
}

let joining;

export function joinPersonalRoom(myId, recipientId) {
  const roomId = roomFor(myId, recipientId);

  const key = socket.id + "/" + roomId;

  if (joining?.key === key) {
    return joining.promise;
  }

  const promise = new Promise((resolve, reject) => {
    socket.timeout(5000).emit(
      "join_room",
      {
        roomId,
        recipientId,
      },
      (err, reply) => {
        if (
          err ||
          !reply?.ok ||
          reply.roomId !== roomId
        ) {
          reject(
            new Error(
              reply?.error ||
              "Could not join this chat."
            )
          );
        } else {
          resolve(roomId);
        }
      }
    );
  });

  joining = {
    key,
    roomId,
    promise,
  };

  promise.catch(() => {
    if (joining?.promise === promise) {
      joining = null;
    }
  });

  return promise;
}

export function leavePersonalRoom(roomId) {
  if (joining?.roomId === roomId) {
    joining = null;
  }

  if (socket.connected) {
    socket.emit("leave_room", {
      roomId,
    });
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

  const roomId = await joinPersonalRoom(
    me.id,
    recipientId
  );

  if (!socket.connected) {
    return sendHttp();
  }

  let reply;

  try {
    reply = await socket
      .timeout(8000)
      .emitWithAck("new_message", {
        ...body,
        roomId,
      });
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