import { useEffect, useState } from "react";
import { loadInbox } from "../services/messageService";

// Combine existing messages with incoming messages.
function mergeChats(current, updates) {
  const byUser = new Map(
    current.map((chat) => [
      String(chat.id),
      chat,
    ])
  );

  for (const chat of updates) {
    const key = String(chat.id);

    const old = byUser.get(key);

    // A newly registered user or new conversation.
    if (!old) {
      byUser.set(key, chat);
      continue;
    }

    // No new messages for this conversation.
    if (!chat.messages.length) {
      continue;
    }

    // Use database message IDs to prevent duplicates.
    const byId = new Map(
      old.messages.map((message) => [
        message.id,
        message,
      ])
    );

    for (const message of chat.messages) {
      byId.set(message.id, message);
    }

    byUser.set(key, {
      ...old,

      messages: [...byId.values()].sort(
        (a, b) => a.id - b.id
      ),
    });
  }

  // Recently active conversations appear first.
  return [...byUser.values()].sort(
    (a, b) =>
      (b.messages.at(-1)?.id ?? 0) -
      (a.messages.at(-1)?.id ?? 0)
  );
}

export default function useLiveInbox() {
  const [inbox, setInbox] = useState(null);

  const [status, setStatus] = useState(
    "Connecting"
  );

  const [error, setError] = useState("");

  // Add a message received through HTTP or WebSocket.
  function addChat(chat) {
    setInbox((old) => ({
      ...old,
      chats: mergeChats(old.chats, [chat]),
    }));
  }

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    // Allows us to demonstrate polling separately.
    const pollingOnly =
      new URLSearchParams(
        window.location.search
      ).get("poll") === "1";

    let socket;

    let myId;

    let afterId = 0;

    let busy = false;

    let queued = false;

    let live = false;

    let retry = false;

    // Fetch messages from the database.
    async function sync() {
      if (signal.aborted) {
        return;
      }

      // Avoid overlapping HTTP requests.
      if (busy) {
        queued = true;
        return;
      }

      busy = true;

      try {
        const { me, chats } = await loadInbox(
          signal,
          afterId
        );

        if (signal.aborted) {
          return;
        }

        // Protect against an account change in another tab.
        if (
          myId &&
          myId !== String(me.id)
        ) {
          return window.location.reload();
        }

        myId = String(me.id);

        // Remember the latest successfully fetched message ID.
        for (const chat of chats) {
          afterId = Math.max(
            afterId,
            chat.messages.at(-1)?.id ?? 0
          );
        }

        setInbox((old) => ({
          me,

          chats: mergeChats(
            old?.chats ?? [],
            chats
          ),
        }));

        retry = false;

        setError("");

        setStatus(
          live ? "Live" : "Polling"
        );

        // Start or restore the WebSocket connection.
        if (!pollingOnly && !socket) {
          connect();
        }
      } catch (err) {
        if (signal.aborted) {
          return;
        }

        retry = true;

        setStatus("Reconnecting");

        setError(err.message);
      } finally {
        busy = false;

        if (queued) {
          queued = false;
          sync();
        }
      }
    }

    // Establish a WebSocket connection.
    function connect() {
      const protocol =
        window.location.protocol === "https:"
          ? "wss:"
          : "ws:";

      try {
        socket = new WebSocket(
          protocol +
            "//" +
            window.location.host +
            "/api/live"
        );
      } catch {
        // Continue using HTTP polling.
        return;
      }

      socket.onmessage = (event) => {
        if (signal.aborted) {
          return;
        }

        const data = JSON.parse(event.data);

        // Server successfully authenticated this socket.
        if (data.type === "ready") {
          if (data.userId !== myId) {
            socket.close();
            return window.location.reload();
          }

          live = true;

          // Fetch messages missed during disconnection.
          sync();
        }

        // A new message has arrived.
        else if (
          live &&
          data.type === "chat"
        ) {
          addChat(data.chat);
        }

        // A new contact has registered.
        else if (data.type === "contacts") {
          sync();
        }
      };

      // Automatically enable polling after disconnection.
      socket.onclose = () => {
        if (signal.aborted) {
          return;
        }

        socket = null;

        live = false;

        setStatus("Polling");
      };
    }

    // Load all previous messages on the initial visit.
    sync();

    // Poll every three seconds when WebSockets are unavailable.
    const timer = setInterval(() => {
      if (!busy && (!live || retry)) {
        sync();
      }
    }, 3000);

    // Remove connections and timers when leaving the page.
    return () => {
      clearInterval(timer);

      controller.abort();

      socket?.close();
    };
  }, []);

  return {
    inbox,
    status,
    error,
    addChat,
  };
}