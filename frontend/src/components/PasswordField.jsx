import { useState } from "react";

import {
  Eye,
  EyeOff,
  LockKeyhole,
} from "lucide-react";

import InputField from "./InputField";

function PasswordField({
  value,
  showStrength = false,
  ...props
}) {
  const [visible, setVisible] = useState(false);

  function getStrength(password) {
    if (password.length < 8) {
      return 1;
    }

    let score = 2;

    if (password.length >= 12) {
      score++;
    }

    if (
      /[A-Z]/.test(password) &&
      /[a-z]/.test(password) &&
      /\d/.test(password) &&
      /[^A-Za-z0-9]/.test(password)
    ) {
      score++;
    }

    return score;
  }

  const strength = getStrength(value);

  const strengthLabels = [
    "",
    "Too short",
    "Fair",
    "Good",
    "Strong",
  ];

  return (
    <div className="password-section">

      <InputField
        {...props}
        value={value}
        label="Password"
        type={visible ? "text" : "password"}
        icon={<LockKeyhole size={19} />}
      >

        <button
          type="button"
          className="password-toggle"
          onClick={() => setVisible(!visible)}
          aria-label={
            visible ? "Hide password" : "Show password"
          }
          aria-pressed={visible}
        >
          {visible ? (
            <EyeOff size={20} />
          ) : (
            <Eye size={20} />
          )}
        </button>

      </InputField>

      {showStrength && value.length > 0 && (
        <div className="strength-container">

          <div className="strength-bars">

            {[1, 2, 3, 4].map((bar) => (
              <span
                key={bar}
                className={
                  bar <= strength
                    ? `strength-${strength}`
                    : ""
                }
              />
            ))}

          </div>

          <small>
            {strengthLabels[strength]}
          </small>

        </div>
      )}

    </div>
  );
}

export default PasswordField;