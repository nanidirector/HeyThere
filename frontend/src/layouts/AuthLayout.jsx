import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Info, Moon, Sun } from "lucide-react";
import "../styles/auth.css";

function HeyThereLogo() {
  return (
    <div className="HeyThere-logo">
      <svg
        viewBox="0 0 52 44"
        fill="currentColor"
        aria-hidden="true"
      >
        <circle
          cx="40"
          cy="9"
          r="6"
          fill="#eb983d"
        />

        <path d="M1 2C15 4 26 9 32 19C36 16 41 16 45 20L51 21L45 23C39 33 27 36 18 32L3 42L12 29L1 25L16 24C11 18 6 11 1 2Z" />

        <path d="M12 0C22 2 30 6 34 14L31 16C26 9 19 4 12 0Z" />
      </svg>

      HeyThere
    </div>
  );
}

function readTheme() {
  try {
    return localStorage.getItem("HeyThere-theme") === "dark";
  } catch {
    return false;
  }
}

export default function AuthLayout() {
  const [dark, setDark] = useState(readTheme);

  const toggleLabel = dark
    ? "Switch to light mode"
    : "Switch to dark mode";

  function toggleTheme() {
    setDark(!dark);

    try {
      localStorage.setItem(
        "HeyThere-theme",
        dark ? "light" : "dark"
      );
    } catch {
      // The switch still works if the browser blocks storage.
    }
  }

  return (
    <main
      className="auth-shell"
      data-theme={dark ? "dark" : "light"}
    >
      <section
        className="auth-panel"
        aria-label="HeyThere account"
      >
        <header className="auth-header">

          <HeyThereLogo />

          <button
            type="button"
            className="theme-switch"
            aria-label={toggleLabel}
            title={toggleLabel}
            onClick={toggleTheme}
          >
            {dark ? (
              <Sun size={19} />
            ) : (
              <Moon size={19} />
            )}
          </button>

        </header>

        <div className="auth-content">
          <Outlet />
        </div>

        <footer className="demo-notice">

  <Info size={15} aria-hidden="true" />

  <span>
    Use your email address or phone number to log in.
  </span>

</footer>
      </section>

      <aside
        className="HeyThere-landscape"
        aria-hidden="true"
      >
        <p>
          Stay close,
          <br />
          wherever you are<span>.</span>
        </p>
      </aside>
    </main>
  );
}