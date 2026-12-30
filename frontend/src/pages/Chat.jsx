import GroupChat from "./GroupChat";

import {
  Activity,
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

import useLiveInbox from "../hooks/useLiveInbox";
import usePersonalChat from "../hooks/usePersonalChat";

import {
  saveMessage,
  logout,
  findUser,
} from "../services/messageService";
import "../styles/chat.css";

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

function readTheme() {
  try {
    return (
      localStorage.getItem("chirp-theme") === "dark"
    );
  } catch {
    return false;
  }
}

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

export default function Chat() {
  const live = useLiveInbox();

  const [error, setError] = useState("");

  const [groups, setGroups] = useState(false);

  const dark = get("chirp-theme") === "dark";

  const groupButton = (
    <button
      className="hg-link"
      onClick={() => setGroups(true)}
    >
      Groups
    </button>
  );

  if (!live.inbox) {
    return (
      <main
        className="hc hc-status"
        data-dark={dark}
      >
        <p role="status">
          {live.error || "Loading conversations…"}
        </p>
      </main>
    );
  }

  return (
    <>
      <Activity
        mode={groups ? "hidden" : "visible"}
      >
        {live.inbox.chats.length ? (
          <ChatWindow
            {...live.inbox}
            {...live}
            groupButton={groupButton}
          />
        ) : (
          <main
            className="hc hc-status"
            data-dark={dark}
          >
            <div>
              <h1>HeyThere</h1>

              <p>
                {error ||
                  "Create a group or wait for your first contact."}
              </p>

              {groupButton}

              <button
                onClick={() =>
                  logout().catch(e =>
                    setError(e.message)
                  )
                }
              >
                Log out
              </button>
            </div>
          </main>
        )}
      </Activity>

      {groups && (
        <GroupChat
          me={live.inbox.me}
          dark={dark}
          back={() => setGroups(false)}
        />
      )}
    </>
  );
}

function ChatWindow({
  me,
  chats,
  status,
  addChat,
}) {
  const [activeId, setActiveId] = useState(
    chats[0].id
  );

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

  const active =
  chats.find((c) => c.id === activeId) ?? chats[0];

const [searching, setSearching] = useState(false);

const [searchError, setSearchError] = useState("");

usePersonalChat(
  me.id,
  list ? null : active.id,
  addChat,
  setError
);

  const draft = drafts[activeId] ?? "";

  const visible = chats.filter((chat) =>
    chat.name
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  // Switch between light and dark themes.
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

  // Save a separate draft for each conversation.
  function edit(text) {
    setDrafts((prev) => ({
      ...prev,
      [activeId]: text,
    }));
  }

async function openByEmail(event) {
  event.preventDefault();

  if (
    !query.includes("@") ||
    searching ||
    sending
  ) {
    return;
  }

  setSearching(true);

  setSearchError("");

  try {
    const peer = await findUser(
      query,
      me.id
    );

    addChat({
      ...peer,
      messages: [],
    });

    setQuery("");

    setFilter("All");

    choose(peer.id);
  } catch (err) {
    setSearchError(err.message);
  } finally {
    setSearching(false);
  }
}
  // Scroll to the newest message.
  function toBottom() {
    const box = log.current;

    if (!box) return;

    box.scrollTop = box.scrollHeight;

    pinned.current = true;

    setJump(false);
  }

  // Scroll when changing conversations.
  useLayoutEffect(() => {
    toBottom();
  }, [activeId, list]);

  // Respect users who are reading older messages.
  useLayoutEffect(() => {
    if (pinned.current) {
      toBottom();
    } else {
      setJump(true);
    }
  }, [activeId, active.messages.length]);

  // Maintain scroll position when the window resizes.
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

  // Send a message through our existing API.
  async function send(event) {
    event.preventDefault();

    const text = draft.trim();

    if (!text || busy.current || searching) {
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

      const { message } = await saveMessage(
        me,
        activeId,
        text,
        clientId
      );

      // Merge the saved message into the inbox.
      addChat({
        id: active.id,
        name: active.name,
        messages: [message],
      });

      toBottom();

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

  // Enter sends a message.
  // Shift + Enter creates a new line.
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
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setPicker(false);
        }
      }}
    >
      {/* LEFT SIDEBAR */}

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

        <form
  className="hc-search"
  onSubmit={openByEmail}
>
  <Search size={19} />

  <input
    type="search"
    aria-label="Search by name or email"
    placeholder="Name or email address"
    value={query}
    maxLength={254}
    readOnly={searching}
    onChange={e => {
      setQuery(e.target.value);
      setSearchError("");
    }}
  />

  {query.includes("@") && (
    <button
      type="submit"
      disabled={sending || searching}
    >
      {searching ? "Finding…" : "Open chat"}
    </button>
  )}
</form>

{searchError && (
  <p className="hc-error" role="alert">
    {searchError}
  </p>
)}

        <h2>
          Chats<span>.</span>
        </h2>

        {/* CONVERSATION LIST */}

        <nav aria-label="Conversations">
          {visible.map((chat) => {
            const last = chat.messages.at(-1);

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
                  <strong>{chat.name}</strong>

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

          {!visible.length && !query.includes("@") && (
            <p>No matching conversations.</p>
          )}
        </nav>

        {/* LOGGED-IN USER */}

        <footer>
          <span>Signed in as {me.name}</span>

          <button
            disabled={sending || searching}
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

      {/* CHAT WINDOW */}

      <section
        className="hc-room"
        data-art={art}
        aria-label={active.name}
      >
        {/* CHAT HEADER */}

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
              <span role="status">
                {status}
              </span>

              {" · "}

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
            onScroll={(event) => {
              const box = event.currentTarget;

              const gap =
                box.scrollHeight -
                box.scrollTop -
                box.clientHeight;

              pinned.current = gap < 24;

              setJump(!pinned.current);
            }}
          >
            {!active.messages.length && (
              <div className="hc-day">
                Say hello to {active.name}
              </div>
            )}

            {active.messages.map(
              (message, index) => (
                <Fragment key={message.id}>
                  {/* DATE SEPARATOR */}

                  {(!index ||
                    day(message.at) !==
                      day(
                        active.messages[index - 1]
                          .at
                      )) && (
                    <div className="hc-day">
                      {day(message.at)}
                    </div>
                  )}

                  {/* MESSAGE BUBBLE */}

                  <div
                    className="hc-msg"
                    data-mine={message.mine}
                  >
                    <span className="hc-sr">
                      {message.mine
                        ? "You"
                        : active.name}
                      {": "}
                    </span>

                    {message.text}

                    <time
                      dateTime={new Date(
                        message.at
                      ).toISOString()}
                    >
                      {clock.format(message.at)}
                    </time>
                  </div>
                </Fragment>
              )
            )}
          </div>

          {/* JUMP TO LATEST MESSAGE */}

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

        {/* MESSAGE COMPOSER */}

        <form
          className="hc-compose"
          onSubmit={send}
        >
          {/* EMOJI PICKER */}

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

          {/* MESSAGE INPUT */}

          <textarea
            ref={input}
            readOnly={sending}
            maxLength={2000}
            rows={1}
            aria-label="Message"
            placeholder="Write a message…"
            value={draft}
            onChange={(event) =>
              edit(event.target.value)
            }
            onKeyDown={onKey}
          />

          {/* SEND BUTTON */}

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