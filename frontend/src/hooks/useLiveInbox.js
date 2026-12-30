import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  loadInbox,
} from "../services/messageService";

import { socket } from "../services/socket";


// ==========================================
// MERGE MESSAGES WITHOUT DUPLICATES
// ==========================================

function mergeChats(current, updates) {
  const users = new Map(
    current.map((chat) => [
      String(chat.id),
      chat,
    ])
  );

  for (const chat of updates) {
    const key = String(chat.id);

    const old = users.get(key);

    const messages = new Map(
      (old?.messages || []).map((message) => [
        String(message.id),
        message,
      ])
    );

    for (const message of chat.messages) {
      messages.set(
        String(message.id),
        message
      );
    }

    users.set(key, {
      ...old,

      ...chat,

      messages: [...messages.values()].sort(
        (a, b) => a.id - b.id
      ),
    });
  }

  return [...users.values()].sort(
    (a, b) =>
      (b.messages.at(-1)?.id ?? 0) -
      (a.messages.at(-1)?.id ?? 0)
  );
}


// ==========================================
// CUSTOM REACT HOOK
// ==========================================

export default function useLiveInbox() {
  const [inbox, setInbox] = useState(null);

  const [status, setStatus] =
    useState("Connecting");

  const [error, setError] = useState("");

  const [online, setOnline] = useState([]);

  const [typing, setTyping] = useState([]);

  const signalTyping = useRef(() => {});


  // Add a newly received chat message

  function addChat(chat) {
    setInbox((old) =>
      old && {
        ...old,

        chats: mergeChats(
          old.chats,
          [chat]
        ),
      }
    );
  }


  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    const pollOnly =
      new URLSearchParams(
        location.search
      ).get("poll") === "1";

    const writers = new Map();

    let account;

    let target;

    let idle;

    let lastSent;

    let afterId = 0;

    let busy = false;

    let queued = false;

    let retry = false;


    // ======================================
    // LOAD MESSAGES FROM DATABASE
    // ======================================

    async function sync() {
      if (signal.aborted) return;

      if (busy) {
        queued = true;

        return;
      }

      busy = true;

      try {
        const { me, chats } =
          await loadInbox(
            signal,
            afterId
          );

        if (signal.aborted) return;

        if (
          account &&
          account !== String(me.id)
        ) {
          return location.reload();
        }

        account = String(me.id);


        // Update the database cursor

        for (const chat of chats) {
          afterId = Math.max(
            afterId,
            chat.messages.at(-1)?.id ?? 0
          );
        }


        // Merge the latest messages

        setInbox((old) => ({
          me,

          chats: mergeChats(
            old?.chats || [],
            chats
          ),
        }));

        setError("");

        retry = false;

        setStatus(
          socket.connected
            ? "Live"
            : "Polling"
        );


        // Connect after authentication

        if (
          !pollOnly &&
          !socket.active
        ) {
          socket.auth = {
            account,
          };

          socket.connect();
        }
      } catch (err) {
        if (signal.aborted) return;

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


    // ======================================
    // STOP TYPING
    // ======================================

    function stop() {
      clearTimeout(idle);

      if (
        target &&
        socket.connected
      ) {
        socket.emit("typing", {
          to: target,

          active: false,
        });
      }

      target = null;
    }


    // ======================================
    // SEND TYPING EVENT
    // ======================================

    signalTyping.current = (
      peer,
      active
    ) => {
      const to = String(peer);

      if (
        !active ||
        !socket.connected
      ) {
        return stop();
      }

      if (
        target &&
        target !== to
      ) {
        stop();
      }

      if (
        !target ||
        Date.now() - lastSent > 1000
      ) {
        socket.emit("typing", {
          to,

          active: true,
        });

        target = to;

        lastSent = Date.now();
      }

      clearTimeout(idle);

      idle = setTimeout(stop, 1600);
    };


    // ======================================
    // RECEIVE TYPING EVENTS
    // ======================================

    function onTyping({
      key,
      from,
      active,
    }) {
      if (active) {
        writers.set(key, from);
      } else {
        writers.delete(key);
      }

      setTyping([
        ...new Set(writers.values()),
      ]);
    }


    // ======================================
    // HANDLE DISCONNECTION
    // ======================================

    function onDisconnect() {
      stop();

      writers.clear();

      setOnline([]);

      setTyping([]);

      setStatus("Polling");
    }


    // ======================================
    // HANDLE CONNECTION ERRORS
    // ======================================

    function onError(err) {
      onDisconnect();

      if (
        err.message === "ACCOUNT_CHANGED"
      ) {
        location.reload();
      } else if (
        err.message === "UNAUTHORIZED"
      ) {
        location.replace("/login");
      } else {
        console.warn(
          "Socket.IO connection:",
          err.message
        );
      }
    }


    // ======================================
    // REGISTER SOCKET.IO LISTENERS
    // ======================================

    socket.on(
      "connect",
      sync
    );

    socket.on(
      "disconnect",
      onDisconnect
    );

    socket.on(
      "connect_error",
      onError
    );

    socket.on(
      "presence",
      setOnline
    );

    socket.on(
      "typing",
      onTyping
    );

    socket.on(
      "chat",
      addChat
    );

    socket.on(
      "contacts",
      sync
    );


    // Initial database request

    sync();


    // ======================================
    // FALLBACK POLLING
    // ======================================

    const timer = setInterval(() => {
      if (
        !busy &&
        (!socket.connected || retry)
      ) {
        sync();
      }
    }, 3000);


    // ======================================
    // CLEANUP
    // ======================================

    return () => {
      controller.abort();

      clearInterval(timer);

      stop();

      socket.off(
        "connect",
        sync
      );

      socket.off(
        "disconnect",
        onDisconnect
      );

      socket.off(
        "connect_error",
        onError
      );

      socket.off(
        "presence",
        setOnline
      );

      socket.off(
        "typing",
        onTyping
      );

      socket.off(
        "chat",
        addChat
      );

      socket.off(
        "contacts",
        sync
      );

      socket.disconnect();
    };
  }, []);


  return {
    inbox,

    status,

    error,

    online,

    typing,

    signalTyping,

    addChat,
  };
}