import { socket } from "./socket";

export function subscribe(change) {
  socket.on("connect", change);

  socket.on("disconnect", change);

  return () => {
    socket.off("connect", change);

    socket.off("disconnect", change);
  };
}

export function connection() {
  return socket.connected ? socket.id : null;
}

export async function ask(event, payload = {}) {
  if (!socket.connected) {
    throw new Error("Waiting for a connection.");
  }

  const reply = await socket
    .timeout(8000)
    .emitWithAck(event, payload);

  if (!reply?.ok) {
    throw new Error(
      reply?.error || "Request failed."
    );
  }

  return reply;
}