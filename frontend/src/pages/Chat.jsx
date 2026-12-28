import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  ArrowDown,
  ArrowLeft,
  Image as Landscape,
  ImageOff,
  Moon,
  Search,
  Send,
  Smile,
  Sun,
} from "lucide-react";

import {
  loadInbox,
  saveMessage,
  logout,
} from "../services/messageService";

import "../styles/chat.css";

// ======================================
// DATE AND TIME
// ======================================

const clock = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function day(at) {
  const date = new Date(at);

  return date.toDateString() ===
    new Date().toDateString()
    ? "Today"
    : date.toLocaleDateString("en-IN", {
        dateStyle: "medium",
      });
}

// ======================================
// READ SAVED THEME
// ======================================

function readTheme() {
  try {
    return (
      localStorage.getItem("chirp-theme") === "dark"
    );
  } catch {
    return false;
  }
}

// ======================================
// AVATAR COMPONENT
// ======================================

function Avatar({ chat }) {
  const initials = chat.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("");

  const colors = [
    "#ffcf9f",
    "#b5ded7",
    "#e4ccff",
    "#bddafa",
  ];

  return (
    <span
      className="hc-avatar"
      style={{
        background: colors[chat.id % 4],
      }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

// ======================================
// FETCH CHAT DATA
// ======================================

export default function Chat() {
  const [inbox, setInbox] = useState(null);

  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    loadInbox(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setInbox(data);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      });

    return () => controller.abort();
  }, []);

  if (!inbox || !inbox.chats.length) {
    return (
      <main
        className="hc hc-status"
        data-dark={readTheme()}
      >
        <div>
          <h1>HeyThere</h1>

          <p role="status">
            {error ||
              (inbox
                ? "No other accounts yet. Register a second user in a private window, then reload."
                : "Loading conversations…")}
          </p>

          {(error || inbox) && (
            <button
              onClick={() =>
                window.location.reload()
              }
            >
              Reload
            </button>
          )}

          {inbox && (
            <button
              onClick={() =>
                logout().catch((err) =>
                  setError(err.message)
                )
              }
            >
              Log out
            </button>
          )}
        </div>
      </main>
    );
  }

  return (
    <ChatWindow
      me={inbox.me}
      initialChats={inbox.chats}
    />
  );
}

// ======================================
// MAIN CHAT WINDOW
// ======================================

function ChatWindow({ me, initialChats }) {
  const [chats, setChats] =
    useState(initialChats);

  const [activeId, setActiveId] =
    useState(chats[0].id);

  const [drafts, setDrafts] = useState({});

  const [query, setQuery] = useState("");

  const [dark, setDark] = useState(readTheme);

  const [art, setArt] = useState(true);

  const [list, setList] = useState(false);

  const [picker, setPicker] = useState(false);

  const [jump, setJump] = useState(false);

  const [sending, setSending] = useState(false);

  const [error, setError] = useState("");

  const log = useRef(null);

  const input = useRef(null);

  const pinned = useRef(true);

  const retry = useRef(new Map());

  const busy = useRef(false);

  // Get selected conversation

  const active = chats.find(
    (chat) => chat.id === activeId
  );

  // Get current draft

  const draft = drafts[activeId] ?? "";

  // Filter conversations

  const visible = chats.filter((chat) =>
    chat.name
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  // ======================================
  // TOGGLE THEME
  // ======================================

  function toggleTheme() {
    setDark(!dark);

    try {
      localStorage.setItem(
        "chirp-theme",
        dark ? "light" : "dark"
      );
    } catch {
      // Theme still works if storage is blocked.
    }
  }

  // ======================================
  // SAVE DRAFT
  // ======================================

  function edit(text) {
    setDrafts((prev) => ({
      ...prev,
      [activeId]: text,
    }));
  }

  // ======================================
  // SCROLL TO BOTTOM
  // ======================================

  function toBottom() {
    const box = log.current;

    box.scrollTop = box.scrollHeight;

    pinned.current = true;

    setJump(false);
  }

  useLayoutEffect(() => {
    toBottom();
  }, [
    activeId,
    active.messages.length,
    list,
  ]);

  useLayoutEffect(() => {
    const box = log.current;

    const observer = new ResizeObserver(() => {
      if (pinned.current) {
        box.scrollTop = box.scrollHeight;
      }
    });

    observer.observe(box);

    return () => observer.disconnect();
  }, []);

  // ======================================
  // SEND MESSAGE
  // ======================================

  async function send(event) {
    event.preventDefault();

    const text = draft.trim();

    if (!text || busy.current) {
      return;
    }

    busy.current = true;

    setSending(true);

    setError("");

    setPicker(false);

    try {
      const previous =
        retry.current.get(activeId);

      const clientId =
        previous?.text === text
          ? previous.clientId
          : crypto.randomUUID();

      retry.current.set(activeId, {
        text,
        clientId,
      });

      // Call backend API

      const { message } = await saveMessage(
        me,
        activeId,
        text,
        clientId
      );

      // Update the conversation

      setChats((prev) => {
        const chat = prev.find(
          (c) => c.id === activeId
        );

        const updated = {
          ...chat,

          messages: [
            ...chat.messages,
            message,
          ],
        };

        return [
          updated,

          ...prev.filter(
            (c) => c.id !== activeId
          ),
        ];
      });

      retry.current.delete(activeId);

      edit("");

      input.current?.focus();
    } catch (err) {
      setError(
        "Could not confirm the send. " +
          err.message
      );
    } finally {
      busy.current = false;

      setSending(false);
    }
  }

  // ======================================
  // KEYBOARD CONTROLS
  // ======================================

  function onKey(event) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();

      event.currentTarget.form.requestSubmit();
    }
  }

  return (
    <main
      className="hc"
      data-dark={dark}
      data-list={list}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setPicker(false);
        }
      }}
    >
      {/* SIDEBAR */}

      <aside className="hc-side">
        <Link
          to="/"
          className="hc-brand"
          aria-label="HeyThere home"
        >
          <svg
            viewBox="0 0 52 44"
            width="38"
            fill="currentColor"
            aria-hidden="true"
          >
            <circle
              cx="40"
              cy="9"
              r="6"
              fill="#ff843c"
            />

            <path d="M1 2C15 4 26 9 32 19C36 16 41 16 45 20L51 21L45 23C39 33 27 36 18 32L3 42L12 29L1 25L16 24C11 18 6 11 1 2Z" />

            <path d="M12 0C22 2 30 6 34 14L31 16C26 9 19 4 12 0Z" />
          </svg>

          HeyThere
        </Link>

        {/* SEARCH */}

        <label className="hc-search">
          <Search size={18} />

          <input
            type="search"
            placeholder="Find a conversation"
            aria-label="Find a conversation"
            value={query}
            onChange={(e) =>
              setQuery(e.target.value)
            }
          />
        </label>

        <h2>
          Chats<span>.</span>
        </h2>

        {/* CONVERSATION LIST */}

        <nav aria-label="Conversations">
          {visible.map((chat) => {
            const last =
              chat.messages.at(-1);

            const pending =
              drafts[chat.id]?.trim();

            return (
              <button
                key={chat.id}
                disabled={sending}
                aria-current={
                  chat.id === activeId
                }
                onClick={() => {
                  setError("");
                  setActiveId(chat.id);
                  setList(false);
                  setPicker(false);
                }}
              >
                <Avatar chat={chat} />

                <span className="hc-preview">
                  <strong>
                    {chat.name}
                  </strong>

                  <small>
                    {pending
                      ? "Draft: " + pending
                      : last
                        ? (last.mine
                            ? "You: "
                            : "") + last.text
                        : "Start a conversation"}
                  </small>
                </span>

                {last && (
                  <time>
                    {day(last.at) === "Today"
                      ? clock.format(last.at)
                      : day(last.at)}
                  </time>
                )}
              </button>
            );
          })}

          {!visible.length && (
            <p>No matching conversations.</p>
          )}
        </nav>

        {/* CURRENT USER */}

        <footer>
          <span>
            Signed in as {me.name}
          </span>

          <button
            disabled={sending}
            onClick={() =>
              logout().catch((err) =>
                setError(err.message)
              )
            }
          >
            Log out
          </button>
        </footer>
      </aside>

      {/* CHAT ROOM */}

      <section
        className="hc-room"
        data-art={art}
        aria-label={active.name}
      >
        <header>
          <button
            className="hc-back"
            disabled={sending}
            aria-label="All chats"
            onClick={() => {
              setList(true);
              setPicker(false);
            }}
          >
            <ArrowLeft size={21} />
          </button>

          <Avatar chat={active} />

          <div className="hc-title">
            <h1>{active.name}</h1>

            <small>
              {active.messages.length}{" "}

              {active.messages.length === 1
                ? "message"
                : "messages"}
            </small>
          </div>

          {/* WALLPAPER TOGGLE */}

          <button
            aria-label="Chat wallpaper"
            aria-pressed={art}
            title={
              art
                ? "Hide wallpaper"
                : "Show wallpaper"
            }
            onClick={() => setArt(!art)}
          >
            {art ? (
              <ImageOff size={19} />
            ) : (
              <Landscape size={19} />
            )}
          </button>

          {/* THEME TOGGLE */}

          <button
            aria-label={
              dark
                ? "Switch to day"
                : "Switch to night"
            }
            onClick={toggleTheme}
          >
            {dark ? (
              <Sun size={20} />
            ) : (
              <Moon size={20} />
            )}
          </button>
        </header>

        {/* MESSAGE HISTORY */}

        <div className="hc-history">
          <div
            className="hc-log"
            role="log"
            aria-label="Messages"
            tabIndex={0}
            ref={log}
            onScroll={(e) => {
              const box = e.currentTarget;

              const gap =
                box.scrollHeight -
                box.scrollTop -
                box.clientHeight;

              pinned.current = gap < 12;

              setJump(gap > 80);
            }}
          >
            {!active.messages.length && (
              <div className="hc-day">
                Say hello to {active.name}
              </div>
            )}

            {active.messages.map((m, i) => (
              <Fragment key={m.id}>
                {(!i ||
                  day(m.at) !==
                    day(
                      active.messages[i - 1].at
                    )) && (
                  <div className="hc-day">
                    {day(m.at)}
                  </div>
                )}

                <div
                  className="hc-msg"
                  data-mine={m.mine}
                >
                  <span className="hc-sr">
                    {m.mine
                      ? "You"
                      : active.name}
                    :{" "}
                  </span>

                  {m.text}

                  <time
                    dateTime={new Date(
                      m.at
                    ).toISOString()}
                  >
                    {clock.format(m.at)}
                  </time>
                </div>
              </Fragment>
            ))}
          </div>

          {/* SCROLL DOWN */}

          {jump && (
            <button
              className="hc-jump"
              aria-label="Jump to latest message"
              onClick={toBottom}
            >
              <ArrowDown size={20} />
            </button>
          )}
        </div>

        {/* ERROR MESSAGE */}

        {error && (
          <p
            className="hc-error"
            role="alert"
          >
            {error}
          </p>
        )}

        {/* MESSAGE INPUT */}

        <form
          className="hc-compose"
          onSubmit={send}
        >
          {picker && (
            <div className="hc-emojis">
              {[
                "😄",
                "❤️",
                "😂",
                "👍",
                "🙌",
                "☕",
              ].map((icon) => (
                <button
                  type="button"
                  key={icon}
                  onClick={() => {
                    if (
                      (draft + icon).length <=
                      2000
                    ) {
                      edit(draft + icon);
                    }

                    setPicker(false);

                    input.current.focus();
                  }}
                >
                  {icon}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            disabled={sending}
            aria-label="Emoji"
            aria-expanded={picker}
            onClick={() =>
              setPicker(!picker)
            }
          >
            <Smile size={22} />
          </button>

          <textarea
            ref={input}
            readOnly={sending}
            maxLength={2000}
            rows={1}
            aria-label="Message"
            placeholder="Write a message…"
            value={draft}
            onChange={(e) =>
              edit(e.target.value)
            }
            onKeyDown={onKey}
          />

          <button
            type="submit"
            className="hc-send"
            aria-label="Send message"
            disabled={
              sending || !draft.trim()
            }
          >
            {sending ? (
              "…"
            ) : (
              <Send size={19} />
            )}
          </button>
        </form>
      </section>
    </main>
  );
}