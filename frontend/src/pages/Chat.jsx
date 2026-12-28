import {
  Fragment,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  ArrowDown,
  ArrowLeft,
  Moon,
  Search,
  Send,
  Smile,
  Sun,
} from "lucide-react";

import { makeChats } from "../data/demoChats";

import "../styles/chat.css";


// ========================================
// TIME FORMATTER
// ========================================

const clock = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});


// ========================================
// DATE FORMATTER
// ========================================

function day(at) {
  const date = new Date(at);

  return date.toDateString() === new Date().toDateString()
    ? "Today"
    : date.toLocaleDateString("en-IN", {
        dateStyle: "medium",
      });
}


// ========================================
// AVATAR COMPONENT
// ========================================

function Avatar({ chat }) {
  const initials = chat.name
    .split(" ")
    .map((word) => word[0])
    .join("");

  return (
    <span
      className="ht-avatar"
      style={{ background: chat.color }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}


// ========================================
// MAIN CHAT COMPONENT
// ========================================

export default function Chat() {

  // Store all conversations
  const [chats, setChats] = useState(makeChats);

  // Currently selected conversation
  const [activeId, setActiveId] = useState(
    chats[0].id
  );

  // Store unsent messages separately
  const [drafts, setDrafts] = useState({});

  // Search conversation
  const [query, setQuery] = useState("");

  // Mobile conversation list
  const [showList, setShowList] = useState(false);

  // Scroll-to-bottom button
  const [showJump, setShowJump] = useState(false);

  // Emoji picker
  const [emojis, setEmojis] = useState(false);

  // Dark mode
  const [dark, setDark] = useState(false);


  // ========================================
  // DOM REFERENCES
  // ========================================

  const log = useRef(null);

  const input = useRef(null);

  const atBottom = useRef(true);


  // ========================================
  // FIND ACTIVE CONVERSATION
  // ========================================

  const active = chats.find(
    (chat) => chat.id === activeId
  );


  // ========================================
  // GET CURRENT MESSAGE DRAFT
  // ========================================

  const draft = drafts[activeId] ?? "";


  // ========================================
  // SEARCH CONVERSATIONS
  // ========================================

  const visible = chats.filter((chat) =>
    chat.name
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );


  // ========================================
  // UPDATE MESSAGE DRAFT
  // ========================================

  function updateDraft(text) {
    setDrafts((prev) => ({
      ...prev,
      [activeId]: text,
    }));
  }


  // ========================================
  // SCROLL TO LATEST MESSAGE
  // ========================================

  function jumpToEnd() {
    const box = log.current;

    box.scrollTop = box.scrollHeight;

    atBottom.current = true;

    setShowJump(false);
  }


  // ========================================
  // AUTOMATIC SCROLLING
  // ========================================

  useLayoutEffect(() => {
    jumpToEnd();
  }, [
    activeId,
    active.messages.length,
    showList,
  ]);


  // ========================================
  // HANDLE WINDOW AND INPUT RESIZING
  // ========================================

  useLayoutEffect(() => {
    const box = log.current;

    const observer = new ResizeObserver(() => {
      if (atBottom.current) {
        box.scrollTop = box.scrollHeight;
      }
    });

    observer.observe(box);

    return () => observer.disconnect();
  }, []);


  // ========================================
  // SEND MESSAGE
  // ========================================

  function send(event) {
    event.preventDefault();

    const text = draft.trim();

    // Prevent empty messages
    if (!text) return;

    const at = Date.now();

    // Create a new message
    const message = {
      id: at,
      at,
      mine: true,
      text,
    };

    // Update conversation messages
    setChats((prev) => {
      const chat = prev.find(
        (item) => item.id === activeId
      );

      const updated = {
        ...chat,

        messages: [
          ...chat.messages,
          message,
        ],
      };

      // Move the latest conversation to the top
      return [
        updated,

        ...prev.filter(
          (item) => item.id !== activeId
        ),
      ];
    });

    // Clear input
    updateDraft("");

    // Close emoji picker
    setEmojis(false);

    // Restore keyboard focus
    input.current.focus();
  }


  // ========================================
  // KEYBOARD CONTROLS
  // ========================================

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


  // ========================================
  // CHAT INTERFACE
  // ========================================

  return (
    <main
      className="ht-chat"
      data-list={showList}
      data-dark={dark}
    >

      {/* ==================================
          LEFT SIDEBAR
      ================================== */}

      <aside className="ht-rail">

        {/* Brand logo */}

        <Link
          to="/"
          className="ht-wordmark"
          aria-label="HeyThere home"
        >
          <svg
            viewBox="0 0 52 44"
            width="36"
            fill="currentColor"
            aria-hidden="true"
          >
            <circle
              cx="40"
              cy="9"
              r="6"
              fill="#eb983d"
            />

            <path
              d="M1 2C15 4 26 9 32 19C36 16
              41 16 45 20L51 21L45 23C39 33
              27 36 18 32L3 42L12 29L1 25L16
              24C11 18 6 11 1 2Z"
            />

            <path
              d="M12 0C22 2 30 6 34 14L31
              16C26 9 19 4 12 0Z"
            />
          </svg>

          HeyThere
        </Link>


        {/* ==================================
            SEARCH BOX
        ================================== */}

        <label className="ht-search">

          <Search size={18} />

          <input
            type="search"
            placeholder="Find a conversation"
            aria-label="Find a conversation"
            value={query}
            onChange={(event) =>
              setQuery(event.target.value)
            }
          />

        </label>


        {/* ==================================
            CONVERSATION LIST
        ================================== */}

        <h2>Chats</h2>

        <nav aria-label="Conversations">

          {visible.map((chat) => {
            const last = chat.messages.at(-1);

            return (
              <button
                key={chat.id}
                aria-current={chat.id === activeId}
                onClick={() => {
                  setActiveId(chat.id);

                  setShowList(false);

                  setEmojis(false);
                }}
              >

                <Avatar chat={chat} />

                <span className="ht-summary">

                  <strong>
                    {chat.name}
                  </strong>

                  <small>
                    {last.mine && "You: "}
                    {last.text}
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


        {/* Sidebar footer */}

        <footer>
          Local demo · Messages reset on refresh
        </footer>

      </aside>


      {/* ==================================
          RIGHT CHAT WINDOW
      ================================== */}

      <section
        className="ht-room"
        aria-label={active.name}
      >

        {/* ==================================
            CHAT HEADER
        ================================== */}

        <header>

          {/* Mobile back button */}

          <button
            className="ht-back"
            aria-label="All chats"
            onClick={() => setShowList(true)}
          >
            <ArrowLeft size={21} />
          </button>


          {/* Selected contact avatar */}

          <Avatar chat={active} />


          {/* Contact name */}

          <div>

            <h1>
              {active.name}
            </h1>

            <small>
              Demo conversation
            </small>

          </div>


          {/* Theme toggle */}

          <button
            className="ht-theme"
            aria-label="Dark mode"
            aria-pressed={dark}
            onClick={() => setDark(!dark)}
          >
            {dark ? (
              <Sun size={20} />
            ) : (
              <Moon size={20} />
            )}
          </button>

        </header>


        {/* ==================================
            MESSAGE HISTORY
        ================================== */}

        <div className="ht-history">

          <div
            className="ht-log"
            ref={log}
            role="log"
            aria-label="Messages"
            tabIndex={0}
            onScroll={(event) => {
              const box = event.currentTarget;

              const distance =
                box.scrollHeight -
                box.scrollTop -
                box.clientHeight;

              atBottom.current = distance < 12;

              setShowJump(distance > 80);
            }}
          >

            {active.messages.map((message, index) => (
              <Fragment key={message.id}>

                {/* Date separator */}

                {(
                  !index ||
                  day(message.at) !==
                    day(active.messages[index - 1].at)
                ) && (
                  <div className="ht-day">
                    {day(message.at)}
                  </div>
                )}


                {/* Message bubble */}

                <div
                  className="ht-bubble"
                  data-mine={message.mine}
                >

                  {/* Screen reader sender name */}

                  <span className="ht-sr">
                    {message.mine ? "You" : active.name}:{" "}
                  </span>


                  {/* Image message */}

                  {message.image && (
                    <img
                      src={message.image}
                      alt="A mountain lake at sunset"
                    />
                  )}


                  {/* Message text */}

                  {message.text}


                  {/* Timestamp */}

                  <time
                    dateTime={
                      new Date(message.at).toISOString()
                    }
                  >
                    {clock.format(message.at)}
                  </time>

                </div>

              </Fragment>
            ))}

          </div>


          {/* ==================================
              SCROLL DOWN BUTTON
          ================================== */}

          {showJump && (
            <button
              className="ht-jump"
              onClick={jumpToEnd}
              aria-label="Jump to latest message"
            >
              <ArrowDown size={20} />
            </button>
          )}

        </div>


        {/* ==================================
            MESSAGE INPUT AREA
        ================================== */}

        <form
          className="ht-compose"
          onSubmit={send}
        >

          {/* Emoji picker */}

          {emojis && (
            <div className="ht-emojis">

              {[
                "😄",
                "❤️",
                "😂",
                "👍",
                "🙌",
                "☕",
              ].map((icon) => (

                <button
                  key={icon}
                  type="button"
                  onClick={() => {
                    updateDraft(draft + icon);

                    setEmojis(false);

                    input.current.focus();
                  }}
                >
                  {icon}
                </button>

              ))}

            </div>
          )}


          {/* Emoji toggle button */}

          <button
            type="button"
            aria-label="Emoji"
            aria-expanded={emojis}
            onClick={() => setEmojis(!emojis)}
          >
            <Smile size={22} />
          </button>


          {/* Message textarea */}

          <textarea
            rows={1}
            ref={input}
            value={draft}
            placeholder="Write a message…"
            aria-label="Message"
            onChange={(event) =>
              updateDraft(event.target.value)
            }
            onKeyDown={onKey}
          />


          {/* Send message button */}

          <button
            type="submit"
            className="ht-send"
            aria-label="Send message"
            disabled={!draft.trim()}
          >
            <Send size={20} />
          </button>

        </form>

      </section>

    </main>
  );
}