import OlderMessages from "../components/OlderMessages";
import ChatSuggestions from "../components/ChatSuggestions";

import {
  MediaButton,
  MessageContent,
} from "../components/Media";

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
  Check,
  ChevronDown,
  ChevronUp,
  LogOut,
  MessageCircle,
  MessageSquarePlus,
  Users,
  Moon,
  Settings,
  Search,
  Send,
  Smile,
  Sun,
  X,
} from "lucide-react";

import GroupChat from "./GroupChat";

import usePersonalChat from "../hooks/usePersonalChat";
import useLiveInbox from "../hooks/useLiveInbox";

import {
  saveMessage,
  logout,
  findUser,
} from "../services/messageService";

import "../styles/chat.css";
import "../styles/groups.css";

const clock = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const emojis = [
  "👋",
  "😊",
  "😂",
  "🥹",
  "❤️",
  "😍",
  "🤩",
  "🙌",
  "👍",
  "🎉",
  "🔥",
  "🌊",
  "🌅",
  "🌸",
  "☕",
  "😎",
];

const colors = [
  "#fbd3ad",
  "#b5e3dc",
  "#e3d5ff",
  "#c9e1ff",
  "#ffd2de",
];

function day(at) {
  const date = new Date(at);

  return date.toDateString() === new Date().toDateString()
    ? "Today"
    : date.toLocaleDateString("en-IN", {
        dateStyle: "medium",
      });
}

function get(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function remember(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    return;
  }
}

function Avatar({ chat, online }) {
  const initials = chat.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(s => s[0])
    .join("");

  return (
    <span
      className="hc-avatar"
      aria-hidden="true"
      style={{
        background:
          colors[
            Number(String(chat.id).slice(-1)) %
              colors.length
          ],
      }}
    >
      {chat.avatar ? (
        <img src={chat.avatar} alt="" />
      ) : (
        initials
      )}

      {online && <i />}
    </span>
  );
}

function Dots() {
  return (
    <span className="hc-dots" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

function Coast({ art }) {
  return (
    <div
      className="hc-sky"
      data-art={art}
      aria-hidden="true"
    >
      <div className="hc-petals">
        {Array.from({ length: 10 }, (_, i) => (
          <i
            key={i}
            style={{
              left:
                (i % 2 ? 92 - i * 2 : i * 2) + "%",
              animationDelay: -1.73 * i + "s",
              animationDuration:
                9 + (i % 5) + "s",
            }}
          />
        ))}
      </div>

      <div className="hc-stars">
        {Array.from({ length: 32 }, (_, i) => (
          <i
            key={i}
            style={{
              left:
                ((i * 37 + i * i * 7) % 101) + "%",
              top:
                ((i * 23 + i * i * 4) % 53) + "%",
              animationDelay: -0.33 * i + "s",
            }}
          />
        ))}
      </div>
    </div>
  );
}

function StartChat({
  me,
  groupButton,
  onOpen,
  onQuery,
  onBusy,
  disabled,
}) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState("");

  const field = useRef(null);

  function edit(text) {
    setValue(text);
    onQuery?.(text);
    setHint("");
  }

  async function open(event) {
    event.preventDefault();

    if (busy || disabled) return;

    if (!value.includes("@")) {
      setHint(
        "Enter another member’s email above, then choose Open chat."
      );

      field.current?.focus();

      return;
    }

    setBusy(true);
    onBusy?.(true);
    setHint("");

    try {
      const peer = await findUser(
        value.trim(),
        me.id
      );

      edit("");

      onOpen(peer);
    } catch (err) {
      setHint(err.message);
    } finally {
      onBusy?.(false);
      setBusy(false);
    }
  }

  return (
    <form
      className="hc-start"
      onSubmit={open}
    >
      <div className="hc-search">
        <Search size={18} aria-hidden="true" />

        <input
          ref={field}
          type="search"
          aria-label="Search by name or email"
          placeholder={
            onQuery
              ? "Search by name or email"
              : "Enter a registered email"
          }
          value={value}
          maxLength={254}
          readOnly={busy}
          onChange={e => edit(e.target.value)}
        />
      </div>

      <div className="hc-actions">
        <button
          type="submit"
          disabled={disabled || busy}
        >
          <MessageSquarePlus size={18} />

          {busy
            ? "Finding…"
            : value.includes("@")
              ? "Open chat"
              : "New chat"}
        </button>

        {groupButton}
      </div>

      {hint && (
        <p
          role="status"
          className="hc-lookup-note"
        >
          {hint}
        </p>
      )}
    </form>
  );
}

function ProfileSettings({
  me,
  online,
  art,
  setArt,
}) {
  const dialog = useRef(null);

  function toggleWallpaper() {
    const next = !art;

    remember(
      "ht-art",
      next ? "on" : "off"
    );

    setArt(next);
  }

  return (
    <>
      <button
        type="button"
        className="hc-profile"
        aria-label={"Open settings for " + me.name}
        aria-haspopup="dialog"
        onClick={() =>
          dialog.current.showModal()
        }
      >
        <Avatar
          chat={me}
          online={online}
        />

        <span className="hc-account">
          <strong>{me.name}</strong>
          <small>Signed in</small>
        </span>

        <Settings size={18} />
      </button>

      <dialog
        ref={dialog}
        className="hc-settings"
        aria-label="Chat settings"
        onClick={e => {
          if (e.target === e.currentTarget) {
            dialog.current.close();
          }
        }}
      >
        <section>
          <header>
            <h2>Settings</h2>

            <button
              type="button"
              aria-label="Close settings"
              onClick={() =>
                dialog.current.close()
              }
            >
              <X size={19} />
            </button>
          </header>

          <button
            type="button"
            className="hc-wallpaper"
            role="switch"
            aria-label="Chat wallpaper"
            aria-checked={art}
            onClick={toggleWallpaper}
          >
            <span>
              <strong>
                Chat wallpaper
              </strong>

              <small>
                {art ? "Visible" : "Hidden"}{" "}
                in all chats
              </small>
            </span>

            <span
              className="hc-track"
              aria-hidden="true"
            />
          </button>
        </section>
      </dialog>
    </>
  );
}

export default function Chat() {
  const live = useLiveInbox();

  const [art, setArt] = useState(
    () => get("ht-art") !== "off"
  );

  const [dark, setDark] = useState(
    () => get("chirp-theme") === "dark"
  );

  const [error, setError] = useState("");
  const [groups, setGroups] = useState(false);
  const [firstPeer, setFirstPeer] = useState(null);

  function toggleTheme() {
    remember(
      "chirp-theme",
      dark ? "light" : "dark"
    );

    setDark(!dark);
  }

  const groupButton = (
    <button
      type="button"
      className="hg-link"
      onClick={() => setGroups(true)}
    >
      <Users size={18} />

      Groups
    </button>
  );

  if (!live.inbox) {
    return (
      <main
        className="hc hc-status"
        data-dark={dark}
      >
        <div>
          <h1>HeyThere</h1>

          <p role="status">
            {live.error ||
              "Loading conversations…"}
          </p>
        </div>
      </main>
    );
  }

  const shared = {
    dark,

    toggleTheme,

    scene: <Coast art={art} />,

    profile: (
      <ProfileSettings
        me={live.inbox.me}
        online={live.status === "Live"}
        art={art}
        setArt={setArt}
      />
    ),
  };

  return (
    <>
      <Activity
        mode={groups ? "hidden" : "visible"}
      >
        {live.inbox.chats.length ? (
          <ChatWindow
            {...shared}
            {...live.inbox}
            {...live}
            firstPeer={firstPeer}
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
                  "Start a personal chat or create a group."}
              </p>

              <StartChat
                me={live.inbox.me}
                groupButton={groupButton}
                onOpen={peer => {
                  setFirstPeer(peer.id);

                  live.addChat({
                    ...peer,
                    messages: [],
                  });
                }}
              />

              {shared.profile}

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
          {...shared}
          me={live.inbox.me}
          back={() => setGroups(false)}
        />
      )}
    </>
  );
}

export function ChatWindow({
  profile,
  scene,
  dark,
  toggleTheme,
  me,
  chats,
  status,
  online,
  typing,
  signalTyping,
  addChat,
  groupButton,
  firstPeer,
}) {
  const [activeId, setActiveId] = useState(
    firstPeer ?? chats[0].id
  );

  const [drafts, setDrafts] = useState({});
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");

  const [list, setList] = useState(
    () =>
      firstPeer == null &&
      !!window.matchMedia?.(
        "(max-width: 760px)"
      )?.matches
  );

  const [picker, setPicker] = useState(false);
  const [jump, setJump] = useState(false);
  const [ripple, setRipple] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [find, setFind] = useState(false);
  const [term, setTerm] = useState("");
  const [hit, setHit] = useState(0);
  const [searching, setSearching] = useState(false);

  const [seen, setSeen] = useState(() =>
    Object.fromEntries(
      chats.map(c => [
        c.id,
        c.seen ?? c.messages.at(-1)?.id ?? 0,
      ])
    )
  );

  const log = useRef(null);
  const input = useRef(null);
  const pinned = useRef(true);
  const retry = useRef(new Map());
  const busy = useRef(false);

  const active =
    chats.find(c => c.id === activeId) ??
    chats[0];

  usePersonalChat(
    me.id,
    list ? null : active.id,
    addChat,
    setError
  );

  const draft = drafts[active.id] ?? "";

  const isOnline = chat =>
    online.includes(String(chat.id));

  const writing = chat =>
    typing.includes(String(chat.id));

  const lastId =
    active.messages.at(-1)?.id ?? 0;

  const matches = term.trim()
    ? active.messages.filter(m =>
        m.text
          .toLowerCase()
          .includes(term.trim().toLowerCase())
      )
    : [];

  const selected = matches.length
    ? matches[hit % matches.length].id
    : null;

  const visible = chats.filter(
    c =>
      (filter === "All" || isOnline(c)) &&
      c.name
        .toLowerCase()
        .includes(query.trim().toLowerCase())
  );

  const last = active.messages.at(-1);

  const isTyping = writing(active);

  function edit(value) {
    setDrafts(old => ({
      ...old,
      [active.id]: value,
    }));

    signalTyping.current(
      active.id,
      !!value.trim()
    );
  }

  function choose(id) {
    signalTyping.current(active.id, false);

    setActiveId(id);
    setList(false);
    setError("");
    setPicker(false);
    setTerm("");
    setFind(false);
    setHit(0);
  }

  useEffect(() => {
    const media = window.matchMedia?.(
      "(max-width: 760px)"
    );

    if (!media) return;

    function resize() {
      if (!media.matches) {
        setList(false);
      }
    }

    media.addEventListener("change", resize);

    return () => {
      media.removeEventListener("change", resize);
    };
  }, []);

  function bottom() {
    const box = log.current;

    if (!box) return;

    box.scrollTop = box.scrollHeight;

    pinned.current = true;

    setJump(false);
  }

  useLayoutEffect(() => {
    bottom();
  }, [active.id, list]);

  useLayoutEffect(() => {
    if (pinned.current && !find) {
      bottom();
    } else if (!find) {
      setJump(true);
    }
  }, [lastId, isTyping, find]);

  useEffect(() => {
    if (list || jump || find) return;

    setSeen(old =>
      old[active.id] === lastId
        ? old
        : {
            ...old,
            [active.id]: lastId,
          }
    );
  }, [active.id, lastId, list, jump, find]);

  useLayoutEffect(() => {
    const box = log.current;

    if (!box) return;

    const observer = new ResizeObserver(() => {
      if (pinned.current) {
        box.scrollTop = box.scrollHeight;
      }
    });

    observer.observe(box);

    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (find && selected != null) {
      log.current
        ?.querySelector('[data-hit="true"]')
        ?.scrollIntoView({
          block: "center",
        });
    }
  }, [find, selected]);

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

    signalTyping.current(active.id, false);

    try {
      const previous = retry.current.get(
        active.id
      );

      const clientId =
        previous?.text === text
          ? previous.clientId
          : crypto.randomUUID();

      retry.current.set(active.id, {
        text,
        clientId,
      });

      const { message } = await saveMessage(
        me,
        active.id,
        text,
        clientId
      );

      addChat({
        id: active.id,
        name: active.name,
        messages: [message],
      });

      retry.current.delete(active.id);

      edit("");
      setFind(false);
      setTerm("");

      bottom();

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

  return (
    <main
      className="hc"
      data-dark={dark}
      data-list={list}
      data-motion="true"
      onKeyDown={e => {
        if (e.key === "Escape") {
          setPicker(false);
          setFind(false);
          setTerm("");
        }
      }}
      onPointerDown={e => {
        if (
          !e.target.closest(
            ".hc-emojis,.hc-smile"
          )
        ) {
          setPicker(false);
        }
      }}
    >
      <aside className="hc-side">
        <div className="hc-side-top">
          <Link
            className="hc-brand"
            to="/"
            aria-label="HeyThere home"
          >
            <MessageCircle
              size={30}
              strokeWidth={2.4}
            />

            HeyThere
          </Link>

          <span
            className="hc-live"
            data-live={status === "Live"}
            role="status"
          >
            {status}
          </span>
        </div>

        <StartChat
          me={me}
          groupButton={groupButton}
          disabled={sending}
          onQuery={setQuery}
          onBusy={setSearching}
          onOpen={peer => {
            addChat({
              ...peer,
              messages: [],
            });

            setFilter("All");

            choose(peer.id);
          }}
        />

        <div className="hc-filters">
          <h2>Messages</h2>

          <div>
            {["All", "Online"].map(f => (
              <button
                key={f}
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <nav aria-label="Conversations">
          {visible.map(chat => {
            const msg = chat.messages.at(-1);

            const pending =
              drafts[chat.id]?.trim();

            const unread = chat.messages.filter(
              m =>
                !m.mine &&
                m.id > (seen[chat.id] || 0)
            ).length;

            return (
              <button
                key={chat.id}
                aria-current={
                  chat.id === active.id
                }
                disabled={sending || searching}
                onClick={() => choose(chat.id)}
              >
                <Avatar
                  chat={chat}
                  online={isOnline(chat)}
                />

                <span className="hc-preview">
                  <strong>{chat.name}</strong>

                  <small>
                    {writing(chat) ? (
                      <b>
                        Typing
                        <Dots />
                      </b>
                    ) : pending ? (
                      "Draft: " + pending
                    ) : msg ? (
                      (msg.mine ? "You: " : "") +
                      msg.text
                    ) : (
                      "Start a conversation"
                    )}
                  </small>
                </span>

                <span className="hc-meta">
                  {msg && (
                    <time>
                      {day(msg.at) === "Today"
                        ? clock.format(msg.at)
                        : day(msg.at)}
                    </time>
                  )}

                  {unread > 0 && (
                    <b
                      aria-label={
                        unread + " unread"
                      }
                    >
                      {unread}
                    </b>
                  )}
                </span>
              </button>
            );
          })}

          {!visible.length &&
            !query.includes("@") && (
              <p>
                {query
                  ? "No matching conversations."
                  : "No contacts online right now."}
              </p>
            )}
        </nav>

        <footer>
          {profile}

          <button
            type="button"
            title="Log out"
            aria-label="Log out"
            disabled={sending}
            onClick={() =>
              logout().catch(e =>
                setError(e.message)
              )
            }
          >
            <LogOut size={19} />
          </button>
        </footer>
      </aside>

      <section
        className="hc-room"
        aria-label={active.name}
      >
        {scene}

        <header>
          <button
            className="hc-back"
            disabled={sending}
            aria-label="All chats"
            onClick={() => {
              setList(true);
              setPicker(false);

              signalTyping.current(
                active.id,
                false
              );
            }}
          >
            <ArrowLeft size={21} />
          </button>

          <Avatar
            chat={active}
            online={isOnline(active)}
          />

          <div className="hc-title">
            <h1>{active.name}</h1>

            <small
              role="status"
              data-online={isOnline(active)}
            >
              {writing(active)
                ? "Typing…"
                : status === "Live"
                  ? isOnline(active)
                    ? "Online"
                    : "Offline"
                  : status}
            </small>
          </div>

          <button
            title="Find a message"
            aria-label="Find a message"
            aria-pressed={find}
            onClick={() => {
              setFind(!find);
              setTerm("");
              setHit(0);
            }}
          >
            <Search size={20} />
          </button>

          <button
            title={
              dark ? "Day mode" : "Night mode"
            }
            aria-label={
              dark ? "Day mode" : "Night mode"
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

        {find && (
          <div className="hc-find">
            <input
              autoFocus
              value={term}
              placeholder="Find in this chat"
              aria-label="Find in this chat"
              onChange={e => {
                setTerm(e.target.value);
                setHit(0);
              }}
              onKeyDown={e => {
                if (e.key === "Enter") {
                  setHit(h => h + 1);
                }
              }}
            />

            <small>
              {matches.length
                ? (hit % matches.length) +
                  1 +
                  "/" +
                  matches.length
                : "0"}
            </small>

            <button
              aria-label="Previous match"
              disabled={!matches.length}
              onClick={() =>
                setHit(
                  h => h + matches.length - 1
                )
              }
            >
              <ChevronUp size={18} />
            </button>

            <button
              aria-label="Next match"
              disabled={!matches.length}
              onClick={() =>
                setHit(h => h + 1)
              }
            >
              <ChevronDown size={18} />
            </button>

            <button
              aria-label="Close search"
              onClick={() => {
                setFind(false);
                setTerm("");
                bottom();
              }}
            >
              <X size={18} />
            </button>
          </div>
        )}

        <div
          className="hc-history"
          onClick={e => {
            if (
              e.target.closest(
                "button,.hc-msg,.hc-day"
              )
            ) {
              return;
            }

            const rect =
              e.currentTarget.getBoundingClientRect();

            setRipple({
              x: e.clientX - rect.left,
              y: e.clientY - rect.top,
              id: e.timeStamp,
            });
          }}
        >
          {ripple && (
            <i
              className="hc-ripple"
              aria-hidden="true"
              key={ripple.id}
              style={{
                left: ripple.x,
                top: ripple.y,
              }}
              onAnimationEnd={() =>
                setRipple(null)
              }
            />
          )}

          <div
            className="hc-log"
            role="log"
            aria-label="Messages"
            tabIndex={0}
            ref={log}
            onScroll={e => {
              const box = e.currentTarget;

              pinned.current =
                box.scrollHeight -
                  box.scrollTop -
                  box.clientHeight <
                24;

              setJump(!pinned.current);
            }}
          >
            <div
              className="hc-thread"
              key={active.id}
            >
              <OlderMessages
  scope="dm"
  target={active.id}
  me={me}
  rows={active.messages}
  onLoad={messages => {
    pinned.current = false;

    addChat({
      id: active.id,
      name: active.name,
      messages,
    });
  }}
/>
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
                    data-hit={selected === m.id}
                    data-emoji={emojis.includes(
                      m.text
                    )}
                  >
                    <span className="hc-sr">
                      {m.mine
                        ? "You"
                        : active.name}
                      :{" "}
                    </span>

                   <MessageContent
  message={m}
  scope="dm"
/>

                    <time
                      dateTime={new Date(
                        m.at
                      ).toISOString()}
                    >
                      {clock.format(m.at)}

                      {m.mine && (
                        <Check
                          size={14}
                          aria-label="Saved"
                        />
                      )}
                    </time>
                  </div>
                </Fragment>
              ))}

              {writing(active) && (
                <div
                  className="hc-writing"
                  aria-label="Typing"
                >
                  <Dots />
                </div>
              )}
            </div>
          </div>

          {jump && (
            <button
              className="hc-jump"
              aria-label="Jump to latest message"
              onClick={() => {
                setFind(false);
                setTerm("");
                bottom();
              }}
            >
              <ArrowDown size={19} />
            </button>
          )}
        </div>

        {last &&
          emojis.includes(last.text) &&
          Date.now() - last.at < 2500 && (
            <div
              key={last.id}
              className="hc-burst"
              aria-hidden="true"
            >
              {[-2, -1, 0, 1, 2].map(i => (
                <i
                  key={i}
                  style={{ "--n": i }}
                >
                  {last.text}
                </i>
              ))}
            </div>
          )}

        {error && (
          <p className="hc-error" role="alert">
            {error}
          </p>
        )}
        <ChatSuggestions
  key={"dm-" + active.id}
  me={me}
  scope="dm"
  target={active.id}
  rows={active.messages}
  draft={draft}
  disabled={
    list ||
    picker ||
    searching ||
    sending
  }
  onPick={value => {
    edit(value);
    input.current?.focus();
  }}
/>


        <form
          className="hc-compose"
          onSubmit={send}
        >
          {picker && (
            <div className="hc-emojis">
              {emojis.map(icon => (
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

                    input.current?.focus();
                  }}
                >
                  {icon}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            className="hc-smile"
            aria-label="Emoji"
            disabled={sending}
            aria-expanded={picker}
            onClick={() => setPicker(!picker)}
          >
            <Smile size={24} />
          </button>

          <MediaButton
  key={active.id}
  scope="dm"
  target={active}
  me={me}
  disabled={sending || searching}
  onError={setError}
  onSent={message => {
    addChat({
      id: active.id,
      name: active.name,
      messages: [message],
    });

    bottom();
  }}
/>



          <textarea
            ref={input}
            readOnly={sending}
            maxLength={2000}
            rows={1}
            aria-label="Message"
            placeholder="Write a message…"
            value={draft}
            onChange={e => edit(e.target.value)}
            onBlur={() =>
              signalTyping.current(
                active.id,
                false
              )
            }
            onKeyDown={e => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();

                e.currentTarget.form.requestSubmit();
              }
            }}
          />

          <button
            className="hc-send"
            type="submit"
            disabled={
              sending || !draft.trim()
            }
            aria-label="Send message"
          >
            {sending ? (
              <Dots />
            ) : (
              <Send size={20} />
            )}
          </button>
        </form>
      </section>
    </main>
  );
}