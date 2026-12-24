import { Outlet } from "react-router-dom";

import {
  MessageCircleMore,
  CheckCheck,
  Send,
} from "lucide-react";

import "../styles/auth.css";

function AuthLayout() {
  return (
    <main className="auth-container">

      <aside className="auth-showcase">

        <div className="brand">
          <div className="brand-icon">
            <MessageCircleMore size={28} />
          </div>

          <span>Chirp</span>
        </div>

        <div className="showcase-content">

          <h1>
            Small messages.
            <br />
            <span>Big connections.</span>
          </h1>

          <p>
            Stay close to the people who matter,
            wherever life takes you.
          </p>

          <div className="chat-preview" aria-hidden="true">

            <div className="chat-header">
              <div className="avatar">A</div>

              <div>
                <strong>Aarav</strong>
                <div className="online">Online</div>
              </div>
            </div>

            <div className="bubble received">
              Hey! How's the new project going?
              <small>10:24 AM</small>
            </div>

            <div className="bubble sent">
              Just finished the first feature!

              <small>
                10:25 AM
                <CheckCheck size={15} />
              </small>
            </div>

            <div className="bubble received">
              That's awesome! Show me 👀
              <small>10:25 AM</small>
            </div>

            <div className="preview-input">
              <span>Type a message...</span>

              <div className="send-icon">
                <Send size={17} />
              </div>
            </div>

          </div>

        </div>

        <div className="showcase-footer">
          © 2026 Chirp
        </div>

      </aside>

      <section className="auth-panel">

        <div className="auth-wrapper">

          <div className="mobile-brand">
            <MessageCircleMore size={30} />
            <span>Chirp</span>
          </div>

          <Outlet />

          <p className="demo-notice">
            Practice mode · Use test details only.
            Accounts reset when you refresh.
          </p>

        </div>

      </section>

    </main>
  );
}

export default AuthLayout;