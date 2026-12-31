import { useRef, useState } from "react";

import {
  Paperclip,
  Send,
  X,
} from "lucide-react";

function size(bytes) {
  return bytes < 1048576
    ? Math.ceil(bytes / 1024) + " KB"
    : (bytes / 1048576).toFixed(1) + " MB";
}

export function MediaButton({
  scope,
  target,
  me,
  disabled,
  onSent,
  onError,
}) {
  const picker = useRef(null);

  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function choose(event) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    setPending(null);
    setError("");
    onError("");

    if (!file.size || file.size > 10 * 1024 * 1024) {
      return onError(
        "Choose a non-empty file up to 10 MB."
      );
    }

    setPending({
      file,
      clientId: crypto.randomUUID(),
    });
  }

  async function upload() {
    if (disabled || busy || !pending) return;

    const { file, clientId } = pending;

    setBusy(true);
    setError("");
    onError("");

    try {
      const res = await fetch(
        "/api/media/" + scope + "/" + target.id,
        {
          method: "POST",

          credentials: "same-origin",

          headers: {
            "Content-Type": "application/octet-stream",
            "X-Chat-User": String(me.id),
            "X-Client-Id": clientId,
            "X-File-Name": encodeURIComponent(file.name),
          },

          body: file,
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || "Upload failed."
        );
      }

      setPending(null);

      onSent(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <input
        hidden
        ref={picker}
        type="file"
        onChange={choose}
        accept=".png,.jpg,.jpeg,.gif,.webp,.mp4,.webm,.pdf,.zip"
      />

      <button
        type="button"
        aria-label="Attach file"
        title="Attach file up to 10 MB"
        className="hc-clip"
        disabled={disabled || busy}
        onClick={() => picker.current.click()}
      >
        <Paperclip size={21} />
      </button>

      {pending && (
        <div className="hc-file-tray">
          <div role="status">
            <strong>
              {pending.file.name}
            </strong>

            <small>
              {size(pending.file.size)}
              {" · "}
              {busy
                ? "Uploading…"
                : "To " + target.name}
            </small>

            {error && (
              <small role="alert">
                {error}
              </small>
            )}
          </div>

          <button
            type="button"
            aria-label="Remove attachment"
            disabled={busy}
            onClick={() => {
              setPending(null);
              onError("");
            }}
          >
            <X size={18} />
          </button>

          <button
            type="button"
            className="hc-send"
            aria-label="Send attachment"
            disabled={busy || disabled}
            onClick={upload}
          >
            <Send size={18} />
          </button>
        </div>
      )}
    </>
  );
}

export function MessageContent({
  message,
  scope,
}) {
  const file = message.media;

  if (!file) {
    return message.text;
  }

  const src =
    "/api/media/" + scope + "/" + message.id;

  return (
    <div className="hc-file">
      {file.type.startsWith("image/") && (
        <img
          src={src}
          alt={file.name}
          loading="lazy"
        />
      )}

      {file.type.startsWith("video/") && (
        <video
          controls
          playsInline
          preload="none"
          src={src}
          aria-label={file.name}
        />
      )}

      <a
        href={src}
        target="_blank"
        rel="noopener noreferrer"
      >
        {file.name}
        {" · "}
        {size(file.size)}
      </a>
    </div>
  );
}