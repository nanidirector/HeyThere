import OlderMessages from "../components/OlderMessages";
import ChatSuggestions from "../components/ChatSuggestions";
import {
  MediaButton,
  MessageContent,
} from "../components/Media";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import {
  ArrowLeft,
  Send,
  Users,
  Moon,
  Sun,
} from "lucide-react";

import { socket } from "../services/socket";

import {
  ask,
  subscribe,
  connection,
} from "../services/groupSocket";

import "../styles/groups.css";

function merge(rows, incoming) {
  const map = new Map(
    rows.map(row => [row.id, row])
  );

  for (const row of incoming) {
    map.set(row.id, row);
  }

  return [...map.values()].sort(
    (a, b) => a.id - b.id
  );
}

export default function GroupChat({
  me,
  back,
  dark,
  toggleTheme,
  profile,
  scene,
}) {
  const session = useSyncExternalStore(
    subscribe,
    connection
  );

  const [groups, setGroups] = useState([]);
  const [active, select] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [version, refresh] = useState(0);

  function add(group) {
    setGroups(old => merge(old, [group]));
  }

  useEffect(() => {
    if (!session) return;

    let current = true;

    setError("");

    socket.on("group:added", add);

    ask("group:list")
      .then(({ groups }) => {
        if (current) {
          setGroups(old =>
            merge(old, groups)
          );
        }
      })
      .catch(err => {
        if (current) {
          setError(err.message);
        }
      });

    return () => {
      current = false;

      socket.off("group:added", add);
    };
  }, [session, version]);

  async function submit(event, field) {
    event.preventDefault();

    if (!session || busy) return;

    const form = event.currentTarget;

    const value = new FormData(form)
      .get(field)
      .trim();

    setBusy(true);
    setError("");

    try {
      const action =
        field === "name"
          ? "group:create"
          : "group:join";

      const { group } = await ask(action, {
        [field]: value,
      });

      add(group);

      select(group);

      form.reset();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main
      className="hc hg"
      data-dark={dark}
      data-list={!active}
    >
      <aside className="hc-side">
        <div className="hc-side-top">
          <button
            type="button"
            onClick={back}
            className="hg-link"
          >
            <ArrowLeft size={18} />

            Messages
          </button>

          <button
            type="button"
            className="hc-theme"
            title={
              dark ? "Day mode" : "Night mode"
            }
            aria-label={
              dark ? "Day mode" : "Night mode"
            }
            onClick={toggleTheme}
          >
            {dark ? (
              <Sun size={19} />
            ) : (
              <Moon size={19} />
            )}
          </button>

          <span
            className="hc-live"
            data-live={!!session}
          >
            {session ? "Live" : "Offline"}
          </span>
        </div>

        <h2>Groups</h2>

        <form
          className="hc-search"
          onSubmit={e => submit(e, "name")}
        >
          <input
            name="name"
            aria-label="Group name"
            placeholder="New group name"
            required
            minLength={2}
            maxLength={60}
          />

          <button
            type="submit"
            disabled={!session || busy}
          >
            Create
          </button>
        </form>

        <form
          className="hc-search"
          onSubmit={e =>
            submit(e, "invite")
          }
        >
          <input
            name="invite"
            aria-label="Invite code"
            placeholder="Paste invite code"
            required
          />

          <button
            type="submit"
            disabled={!session || busy}
          >
            Join
          </button>
        </form>

        {error && (
          <p
            role="alert"
            className="hc-error"
          >
            {error}{" "}

            <button
              type="button"
              onClick={() =>
                refresh(v => v + 1)
              }
            >
              Reload groups
            </button>
          </p>
        )}

        <nav aria-label="My groups">
          {groups
            .slice()
            .reverse()
            .map(g => (
              <button
                key={g.id}
                aria-current={
                  active?.id === g.id
                }
                onClick={() => select(g)}
              >
                <span className="hc-avatar">
                  <Users size={22} />
                </span>

                <span className="hc-preview">
                  <strong>{g.name}</strong>

                  <small>
                    {g.invite
                      ? "Owner"
                      : "Member"}
                  </small>
                </span>
              </button>
            ))}
        </nav>

        <footer>
          {profile}
        </footer>
      </aside>

      {active ? (
        <Thread
          scene={scene}
          key={active.id}
          group={active}
          me={me}
          session={session}
          back={() => select(null)}
        />
      ) : (
        <section className="hc-room hg-empty">
          {scene}

          <div className="hc-day">
            Create a group, join with a code
            or open a conversation.
          </div>
        </section>
      )}
    </main>
  );
}

function Thread({
  group,
  me,
  session,
  back,
  scene,
}) {
  const groupId = group.id;

  const input = useRef(null);
  const [rows, setRows] = useState([]);
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [version, refresh] = useState(0);

  const retry = useRef(null);
  const log = useRef(null);
  const pinned = useRef(true);

  useEffect(() => {
    setReady(false);

    if (!session) return;

    let current = true;

    setError("");

    function receive(message) {
      if (message.groupId === groupId) {
        setRows(old =>
          merge(old, [message])
        );
      }
    }

    socket.on("group:message", receive);

    ask("group:open", { groupId })
      .then(({ messages }) => {
        if (!current) return;

        setRows(old =>
          merge(old, messages)
        );

        setReady(true);
      })
      .catch(err => {
        if (current) {
          setError(err.message);
        }
      });

    return () => {
      current = false;

      socket.off("group:message", receive);

      if (connection() === session) {
        socket.emit("group:close", {
          groupId,
        });
      }
    };
  }, [session, groupId, version]);

  useEffect(() => {
    if (pinned.current && log.current) {
      log.current.scrollTop =
        log.current.scrollHeight;
    }
  }, [rows]);

  async function send(event) {
    event.preventDefault();

    const text = draft.trim();

    if (
      !ready ||
      !session ||
      !text ||
      sending
    ) {
      return;
    }

    setSending(true);
    setError("");

    try {
      if (retry.current?.text !== text) {
        retry.current = {
          groupId,
          text,
          clientId: crypto.randomUUID(),
        };
      }

      const { message } = await ask(
        "group:send",
        retry.current
      );

      pinned.current = true;

      setRows(old =>
        merge(old, [message])
      );

      retry.current = null;

      setDraft("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="hc-room">
      {scene}

      <header>
        <button
          type="button"
          className="hc-back"
          onClick={back}
          aria-label="All groups"
        >
          <ArrowLeft size={21} />
        </button>

        <div className="hc-title">
          <h1>{group.name}</h1>

          <small role="status">
            {!session
              ? "Offline"
              : ready
                ? "Group chat"
                : "Opening…"}
          </small>
        </div>

        {group.invite && (
          <label className="hg-code">
            Select invite code

            <input
              readOnly
              value={group.invite}
              onClick={e =>
                e.target.select()
              }
              onFocus={e =>
                e.target.select()
              }
            />
          </label>
        )}
      </header>

      <div className="hc-history">
        <div
          className="hc-log"
          ref={log}
          role="log"
          aria-label="Group messages"
          onScroll={e => {
            const box = e.currentTarget;

            pinned.current =
              box.scrollHeight -
                box.scrollTop -
                box.clientHeight <
              32;
          }}
        >
          <div className="hc-thread">
            {ready && (
  <OlderMessages
    scope="group"
    target={groupId}
    me={me}
    rows={rows}
    onLoad={messages => {
      pinned.current = false;

      setRows(old =>
        merge(old, messages)
      );
    }}
  />
)}
            {ready && !rows.length && (
              <div className="hc-day">
                Start the conversation
              </div>
            )}

            {rows.map(m => {
              const mine =
                String(m.senderId) ===
                String(me.id);

              return (
                <div
                  className="hc-msg"
                  data-mine={mine}
                  key={m.id}
                >
                  {!mine && (
                    <strong>
                      {m.senderName}
                    </strong>
                  )}

                  <MessageContent
  message={m}
  scope="group"
/>

                  <time
                    dateTime={new Date(
                      m.at
                    ).toISOString()}
                  >
                    {new Date(
                      m.at
                    ).toLocaleString(
                      "en-IN",
                      {
                        day: "numeric",
                        month: "short",
                        hour: "numeric",
                        minute: "2-digit",
                      }
                    )}
                  </time>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {error && (
        <p
          className="hc-error"
          role="alert"
        >
          {error}{" "}

          <button
            type="button"
            onClick={() =>
              refresh(v => v + 1)
            }
          >
            Reopen
          </button>
        </p>
      )}

      <ChatSuggestions
  key={"group-" + groupId}
  me={me}
  scope="group"
  target={groupId}
  rows={rows}
  draft={draft}
  disabled={
    !ready ||
    !session ||
    sending
  }
  onPick={value => {
    setDraft(value);
    input.current?.focus();
  }}
/>
      <form
        className="hc-compose"
        onSubmit={send}
      >

       <MediaButton
  scope="group"
  target={group}
  me={me}
  disabled={!session || !ready || sending}
  onError={setError}
  onSent={message => {
    pinned.current = true;

    setRows(old => merge(old, [message]));
  }}
/> 
        <textarea
        ref ={input}
          rows={1}
          maxLength={2000}
          placeholder="Message the group…"
          aria-label="Group message"
          value={draft}
          readOnly={sending}
          onChange={e =>
            setDraft(e.target.value)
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
          type="submit"
          className="hc-send"
          aria-label="Send to group"
          disabled={
            !session ||
            !ready ||
            sending ||
            !draft.trim()
          }
        >
          <Send size={20} />
        </button>
      </form>
    </section>
  );
}