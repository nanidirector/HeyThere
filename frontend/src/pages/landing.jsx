import {
  lazy,
  Suspense,
  useEffect,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  Heart,
  MessageCircleMore,
  Pause,
  Play,
} from "lucide-react";

const BubbleHero = lazy(
  () => import("../components/BubbleHero")
);

const chats = [
  [
    "Chai at six?",
    "I’ll bring the biscuits.",
  ],
  [
    "Reached home?",
    "Just walked in!",
  ],
  [
    "Beach tomorrow?",
    "Meet you at sunrise.",
  ],
];

export default function Landing() {
  const [choice, setChoice] = useState(0);

  const [typing, setTyping] = useState(false);

  const [reduced, setReduced] = useState(false);

  const [paused, setPaused] = useState(false);

  const still = paused || reduced;

  // Respect accessibility preferences

  useEffect(() => {
    const pref = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const update = () => {
      setReduced(pref.matches);
    };

    update();

    pref.addEventListener("change", update);

    return () => {
      pref.removeEventListener("change", update);
    };
  }, []);

  // Interactive conversation preview

  useEffect(() => {
    if (!typing) return;

    const timer = setTimeout(() => {
      setTyping(false);
    }, 850);

    return () => clearTimeout(timer);
  }, [choice, typing]);

  return (
    <div
      className="ht"
      data-still={still}
    >
      {/* HERO SECTION */}

      <section className="ht-grid ht-hero">
        <div className="ht-intro">
          <h1>
            Closer with
            <br />
            every <span>hello.</span>
          </h1>

          <p>
            For the big news, the little updates,
            and the “reached home?” texts in between.
          </p>

          <div className="ht-cta">
  <Link to="/signup">
    Create account
  </Link>

  <Link to="/login">
    Open chats
  </Link>
</div>
        </div>

        {/* 3D HERO */}

        <div className="ht-art">
          <div
            className="ht-orbit"
            aria-hidden="true"
          >
            <Suspense fallback={null}>
              <BubbleHero paused={still} />
            </Suspense>

            {/* Fallback for devices without WebGL */}

            <div className="ht-fallback">
              <MessageCircleMore />
              <Heart />
            </div>
          </div>

          {!reduced && (
            <button
              type="button"
              className="ht-pause"
              onClick={() => setPaused(!paused)}
              aria-label={
                paused
                  ? "Resume motion"
                  : "Pause motion"
              }
            >
              {paused ? (
                <Play size={18} />
              ) : (
                <Pause size={18} />
              )}
            </button>
          )}
        </div>
      </section>

      {/* INTERACTIVE PREVIEW */}

      <section
        className="ht-grid ht-demo"
        aria-label="Sample conversation"
      >
        <div
          className="ht-scene"
          aria-live="polite"
        >
          <div key={choice}>
            <p>
              {chats[choice][0]}
            </p>

            <p key={String(typing)}>
              {typing
                ? "Typing…"
                : chats[choice][1]}
            </p>
          </div>
        </div>

        <div className="ht-pick">
          <h2>
            Say it your way.
          </h2>

          <p>
            Pick a message to try a sample
            conversation.
          </p>

          {chats.map(([text], i) => (
            <button
              type="button"
              key={text}
              aria-pressed={choice === i}
              onClick={() => {
                setChoice(i);
                setTyping(!still);
              }}
            >
              {text}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}