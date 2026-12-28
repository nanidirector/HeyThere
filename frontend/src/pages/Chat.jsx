import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown, ArrowLeft, Image as Landscape, ImageOff,
  Moon, Search, Send, Smile, Sun,
} from "lucide-react";
import { makeChats } from "../data/demoChats";
import "../styles/chat.css";

const clock = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric", minute: "2-digit", hour12: true,
});

function day(at) {
  const date = new Date(at);
  return date.toDateString() === new Date().toDateString()
    ? "Today"
    : date.toLocaleDateString("en-IN", { dateStyle: "medium" });
}

function readTheme() {
  try {
    return localStorage.getItem("chirp-theme") === "dark";
  } catch {
    return false;
  }
}

function Avatar({ chat }) {
  const initials = chat.name.split(" ").map(word => word[0]).join("");

  return (
    <span
      className="hc-avatar"
      style={{ background: chat.color }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export default function Chat() {
  const [chats, setChats] = useState(makeChats);
  const [activeId, setActiveId] = useState(chats[0].id);
  const [drafts, setDrafts] = useState({});
  const [query, setQuery] = useState("");
  const [dark, setDark] = useState(readTheme);
  const [art, setArt] = useState(true);
  const [list, setList] = useState(false);
  const [picker, setPicker] = useState(false);
  const [jump, setJump] = useState(false);

  const log = useRef(null);
  const input = useRef(null);
  const pinned = useRef(true);
  const sequence = useRef(0);

  const active = chats.find(c => c.id === activeId);

  const draft = drafts[activeId] ?? "";

  const visible = chats.filter(c =>
    c.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  // Change theme and remember the preference
  function toggleTheme() {
    setDark(!dark);

    try {
      localStorage.setItem(
        "chirp-theme",
        dark ? "light" : "dark"
      );
    } catch {
      // The theme still works when storage is blocked.
    }
  }

  // Maintain a separate draft for every conversation
  function edit(text) {
    setDrafts(prev => ({
      ...prev,
      [activeId]: text,
    }));
  }

  // Scroll to the latest message
  function toBottom() {
    const box = log.current;

    box.scrollTop = box.scrollHeight;
    pinned.current = true;
    setJump(false);
  }

  // Scroll when opening a chat or sending a message
  useLayoutEffect(() => {
    toBottom();
  }, [activeId, active.messages.length, list]);

  // Handle changes in available chat window height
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

  // Send a new message
  function send(event) {
    event.preventDefault();

    const text = draft.trim();

    if (!text) return;

    const message = {
      id: "local-" + ++sequence.current,
      at: Date.now(),
      mine: true,
      text,
    };

    setChats(prev => {
      const chat = prev.find(c => c.id === activeId);

      const updated = {
        ...chat,
        messages: [...chat.messages, message],
      };

      return [
        updated,
        ...prev.filter(c => c.id !== activeId),
      ];
    });

    edit("");
    setPicker(false);
    input.current.focus();
  }

  // Enter sends a message
  // Shift + Enter creates a new line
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
      onKeyDown={e => {
        if (e.key === "Escape") setPicker(false);
      }}
    >
      {/* =====================================
          LEFT SIDEBAR
      ====================================== */}

      <aside className="hc-side">

        {/* HeyThere logo */}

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

            <path
              d="M1 2C15 4 26 9 32 19C36 16 41 16 45 20L51 21L45 23C39 33 27 36 18 32L3 42L12 29L1 25L16 24C11 18 6 11 1 2Z"
            />

            <path
              d="M12 0C22 2 30 6 34 14L31 16C26 9 19 4 12 0Z"
            />
          </svg>

          HeyThere
        </Link>

        {/* Search conversations */}

        <label className="hc-search">
          <Search size={18} />

          <input
            type="search"
            placeholder="Find a conversation"
            aria-label="Find a conversation"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </label>

        {/* Conversations heading */}

        <h2>
          Chats<span>.</span>
        </h2>

        {/* Conversation list */}

        <nav aria-label="Conversations">
          {visible.map(chat => {
            const last = chat.messages.at(-1);
            const pending = drafts[chat.id]?.trim();

            return (
              <button
                key={chat.id}
                aria-current={chat.id === activeId}
                onClick={() => {
                  setActiveId(chat.id);
                  setList(false);
                  setPicker(false);
                }}
              >
                <Avatar chat={chat} />

                <span className="hc-preview">
                  <strong>{chat.name}</strong>

                  <small>
                    {pending
                      ? "Draft: " + pending
                      : (last.mine ? "You: " : "") + last.text}
                  </small>
                </span>

                <time>
                  {day(last.at) === "Today"
                    ? clock.format(last.at)
                    : day(last.at)}
                </time>
              </button>
            );
          })}

          {!visible.length && (
            <p>No matching conversations.</p>
          )}
        </nav>

        <footer>
          Local demo · Messages reset on refresh
        </footer>
      </aside>

      {/* =====================================
          RIGHT CHAT WINDOW
      ====================================== */}

      <section
        className="hc-room"
        data-art={art}
        aria-label={active.name}
      >
        {/* Chat header */}

        <header>

          {/* Mobile back button */}

          <button
            className="hc-back"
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

          {/* Wallpaper visibility button */}

          <button
            aria-label="Chat wallpaper"
            aria-pressed={art}
            title={art ? "Hide wallpaper" : "Show wallpaper"}
            onClick={() => setArt(!art)}
          >
            {art
              ? <ImageOff size={19} />
              : <Landscape size={19} />}
          </button>

          {/* Theme button */}

          <button
            aria-label={dark ? "Switch to day" : "Switch to night"}
            onClick={toggleTheme}
          >
            {dark
              ? <Sun size={20} />
              : <Moon size={20} />}
          </button>
        </header>

        {/* =====================================
            MESSAGE HISTORY
        ====================================== */}

        <div className="hc-history">
          <div
            className="hc-log"
            role="log"
            aria-label="Messages"
            tabIndex={0}
            ref={log}
            onScroll={e => {
              const box = e.currentTarget;

              const gap =
                box.scrollHeight -
                box.scrollTop -
                box.clientHeight;

              pinned.current = gap < 12;

              setJump(gap > 80);
            }}
          >
            {active.messages.map((m, i) => (
              <Fragment key={m.id}>

                {/* Date separator */}

                {(!i ||
                  day(m.at) !==
                    day(active.messages[i - 1].at)) && (
                  <div className="hc-day">
                    {day(m.at)}
                  </div>
                )}

                {/* Message bubble */}

                <div
                  className="hc-msg"
                  data-mine={m.mine}
                >
                  <span className="hc-sr">
                    {m.mine ? "You" : active.name}:{" "}
                  </span>

                  {/* Shared image */}

                  {m.image && (
                    <img
                      src={m.image}
                      alt="Shared landscape"
                    />
                  )}

                  {/* Message text */}

                  {m.text}

                  {/* Timestamp */}

                  <time
                    dateTime={new Date(m.at).toISOString()}
                  >
                    {clock.format(m.at)}
                  </time>
                </div>
              </Fragment>
            ))}
          </div>

          {/* Scroll to latest message */}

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

        {/* =====================================
            MESSAGE INPUT BOX
        ====================================== */}

        <form
          className="hc-compose"
          onSubmit={send}
        >
          {/* Emoji picker */}

          {picker && (
            <div className="hc-emojis">
              {["😄", "❤️", "😂", "👍", "🙌", "☕"].map(icon => (
                <button
                  type="button"
                  key={icon}
                  onClick={() => {
                    edit(draft + icon);
                    setPicker(false);
                    input.current.focus();
                  }}
                >
                  {icon}
                </button>
              ))}
            </div>
          )}

          {/* Emoji button */}

          <button
            type="button"
            aria-label="Emoji"
            aria-expanded={picker}
            onClick={() => setPicker(!picker)}
          >
            <Smile size={22} />
          </button>

          {/* Message textarea */}

          <textarea
            ref={input}
            rows={1}
            aria-label="Message"
            placeholder="Write a message…"
            value={draft}
            onChange={e => edit(e.target.value)}
            onKeyDown={onKey}
          />

          {/* Send button */}

          <button
            type="submit"
            className="hc-send"
            aria-label="Send message"
            disabled={!draft.trim()}
          >
            <Send size={19} />
          </button>
        </form>
      </section>
    </main>
  );
}