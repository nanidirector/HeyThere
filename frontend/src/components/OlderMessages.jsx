import { useState } from "react";

export default function OlderMessages({
  scope,
  target,
  me,
  rows,
  onLoad,
}) {
  const [state, setState] = useState("idle");

  async function load() {
    if (state === "loading") {
      return;
    }

    setState("loading");

    const before = rows[0]?.id;

    const query = before
      ? "?before=" + before
      : "";

    try {
      const res = await fetch(
        "/api/messages/history/" +
          scope +
          "/" +
          target +
          query,

        {
          headers: {
            "X-Chat-User": String(me.id),
          },

          signal: AbortSignal.timeout(15000),
        }
      );

      if (res.status === 401) {
        return window.location.replace(
          "/login"
        );
      }

      if (!res.ok) {
        throw new Error();
      }

      const page = await res.json();

      if (page.messages.length) {
        onLoad(page.messages);
      }

      setState(
        page.hasMore ? "idle" : "done"
      );
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return null;
  }

  return (
    <button
      className="hc-older"
      type="button"
      onClick={load}
      disabled={state === "loading"}
    >
      {state === "loading"
        ? "Loading…"
        : state === "error"
          ? "Retry earlier messages"
          : "Load earlier messages"}
    </button>
  );
}