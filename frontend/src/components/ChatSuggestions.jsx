import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

import "../styles/suggestions.css";

function complete(draft, choice) {
  if (!draft.trim()) return choice;

  const base = draft.trimEnd();

  const word = base.match(
    /[\p{L}\p{M}]{2,}$/u
  )?.[0];

  if (
    word &&
    choice.toLowerCase().startsWith(
      word.toLowerCase()
    )
  ) {
    const rest = choice.slice(word.length);

    if (
      base === draft ||
      rest.startsWith(" ")
    ) {
      return base + rest;
    }
  }

  const space =
    /\s$/.test(draft) ||
    /^[.,!?;:]/.test(choice)
      ? ""
      : " ";

  return draft + space + choice;
}

export default function ChatSuggestions({
  me,
  scope,
  target,
  rows,
  draft,
  onPick,
  disabled,
}) {
  const [access, setAccess] = useState("off");

  const [result, setResult] = useState(null);

  const [picked, setPicked] = useState("");

  const latest = rows.at(-1);

  const predict = Boolean(draft.trim());

  const eligible = predict
    ? draft.trim().length >= 3 &&
      draft.length <= 500 &&
      draft !== picked
    : latest &&
      !latest.media &&
      String(latest.senderId) !== String(me.id);

  const body =
    access === "on" &&
    !disabled &&
    eligible
      ? JSON.stringify({
          scope,
          target: String(target),
          draft,
          ids: rows
            .slice(-5)
            .map(row => row.id),
        })
      : null;

  useEffect(() => {
    if (!body) return;

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setResult({
        body,
        status: "Thinking…",
      });

      try {
        const res = await fetch(
          "/api/ai/suggest",
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json",
              "X-Chat-User": String(me.id),
            },

            body,

            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(20000),
            ]),
          }
        );

        const data = await res.json();

        if (controller.signal.aborted) {
          return;
        }

        if (!res.ok) {
          setResult({
            body,
            status:
              res.status === 429
                ? "AI limit reached"
                : "AI unavailable",
          });

          return;
        }

        setResult({
          body,
          items: data.suggestions,
        });
      } catch {
        if (!controller.signal.aborted) {
          setResult({
            body,
            status: "AI unavailable",
          });
        }
      }
    }, predict ? 750 : 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [body, me.id, predict]);

  function choose(choice) {
    const value = complete(draft, choice);

    setPicked(value);

    setResult(null);

    onPick(value);
  }

  const current =
    result?.body === body
      ? result
      : null;

  if (access === "ask") {
    return (
      <div className="ht-ai ht-ai-ask">
        <span>
          Share drafts and up to 5 recent messages
          with Google Gemini? Only enable for demo
          text everyone agreed to share.
        </span>

        <button
          type="button"
          onClick={() => setAccess("on")}
        >
          Enable
        </button>

        <button
          type="button"
          onClick={() => setAccess("off")}
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div
      className="ht-ai"
      role="group"
      aria-label="Writing suggestions"
    >
      <button
        type="button"
        aria-pressed={access === "on"}
        onClick={() => {
          setAccess(
            access === "on"
              ? "off"
              : "ask"
          );

          setResult(null);
          setPicked("");
        }}
      >
        <Sparkles size={15} />

        {access === "on"
          ? "AI on"
          : "AI suggestions"}
      </button>

      {current?.status && (
        <span role="status">
          {current.status}
        </span>
      )}

      {current?.items?.map(item => (
        <button
          type="button"
          key={item}
          onClick={() => choose(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}