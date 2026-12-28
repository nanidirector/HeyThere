import { Link } from "react-router-dom";

import {
  ArrowRight,
  MessagesSquare,
} from "lucide-react";

export default function Landing() {
  return (
    <>

      {/* Main headline */}

      <h1>
        Closer with
        <br />

        every{" "}

        <em>
          hello.

          <svg
            viewBox="0 0 220 20"
            aria-hidden="true"
          >
            <path
              d="M3 16 Q85 -3 217 9 Q96 5 3 19Z"
              fill="currentColor"
            />
          </svg>

        </em>
      </h1>


      {/* Description */}

      <p>
        For the big news, the little updates,
        and the “reached home?” texts in between.
      </p>


      {/* Action buttons */}

      <div className="coast-actions">

        <Link to="/signup">

          Create account

          <ArrowRight size={19} />

        </Link>

        <Link to="/chat">

          <MessagesSquare size={19} />

          Preview chat

        </Link>

      </div>

    </>
  );
}
