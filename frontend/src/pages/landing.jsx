import { Link } from "react-router-dom";

export default function Landing() {
  return (
    <div className="welcome">

      <h1>
        A simple hello
        <br />
        goes a long way<span>.</span>
      </h1>

      <p>
        For the “reached home?” texts, the inside jokes,
        and everything in between.
      </p>

      <div className="welcome-actions">

        <Link to="/signup">
          Create account
        </Link>

        <Link to="/login">
          Log in
        </Link>

      </div>

      <Link
        to="/chat"
        className="ht-preview"
      >
        Preview chat →
      </Link>

    </div>
  );
}