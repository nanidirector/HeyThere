import { useState } from "react";

import {
  Link,
  Outlet,
  useLocation,
} from "react-router-dom";

import {
  ArrowLeft,
  Moon,
  Sun,
} from "lucide-react";

import "../styles/auth.css";


// ========================================
// READ SAVED THEME
// ========================================

function readTheme() {
  try {
    return (
      localStorage.getItem("chirp-theme") === "dark"
    );
  } catch {
    return false;
  }
}


// ========================================
// AUTHENTICATION LAYOUT
// ========================================

export default function AuthLayout() {

  const [dark, setDark] = useState(readTheme);

  const { pathname } = useLocation();

  const home = pathname === "/";


  // ========================================
  // CHANGE THEME
  // ========================================

  function toggle() {
    setDark(!dark);

    try {
      localStorage.setItem(
        "chirp-theme",
        dark ? "light" : "dark"
      );
    } catch {
      // Theme switching still works when
      // browser storage is unavailable.
    }
  }


  // ========================================
  // PAGE INTERFACE
  // ========================================

  return (
    <div
      className="coast"
      data-dark={dark}
      data-home={home}
    >

      {/* ==================================
          BACKGROUND ILLUSTRATION
      ================================== */}

      <div
        className="scenery"
        aria-hidden="true"
      >

        {home && (
          <>

            {/* Left conversation bubble */}

            <span>
              {dark
                ? "Still awake?"
                : "Chai at six?"}
            </span>


            {/* Right conversation bubble */}

            <span>
              {dark
                ? "Barely 😴"
                : "On my way ☕"}
            </span>

          </>
        )}

      </div>


      {/* ==================================
          NAVIGATION HEADER
      ================================== */}

      <header className="coast-nav">

        {/* HeyThere logo */}

        <Link
          className="wordmark"
          to="/"
          aria-label="HeyThere home"
        >

          <svg
            viewBox="0 0 52 44"
            width="40"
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
            THEME BUTTON
        ================================== */}

        <button
          type="button"
          onClick={toggle}
          aria-label={
            dark
              ? "Switch to day"
              : "Switch to night"
          }
        >

          {dark ? (
            <Sun size={20} />
          ) : (
            <Moon size={20} />
          )}

        </button>


        {/* ==================================
            LOGIN OR HOME BUTTON
        ================================== */}

        {home ? (

          <Link to="/login">
            Log in
          </Link>

        ) : (

          <Link to="/">

            <ArrowLeft size={16} />

            Home

          </Link>

        )}

      </header>


      {/* ==================================
          DYNAMIC PAGE CONTENT
      ================================== */}

      <main
        className={
          home
            ? "coast-hero"
            : "coast-card"
        }
      >

        <Outlet />

      </main>

    </div>
  );
}