import { Link } from "react-router-dom";

import {
  AtSign,
  LoaderCircle,
  CircleCheck,
  CircleAlert,
} from "lucide-react";

import InputField from "../components/InputField";

import PasswordField from "../components/PasswordField";

import useAuthForm from "../hooks/useAuthForm";

import {
  loginUser,
} from "../services/authService";

const initialValues = {
  identifier: "",
  password: "",
};

function Login() {
  const {
    getFieldProps,
    handleSubmit,
    loading,
    feedback,
  } = useAuthForm(
    initialValues,
    loginUser
  );

  return (
    <div className="auth-form">

      <div className="form-heading">

        <h2>Welcome back</h2>

        <p>
          Log in to continue your conversations.
        </p>

      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
      >

        <InputField
          {...getFieldProps("identifier")}
          label="Email or phone number"
          placeholder="Enter your email or phone number"
          autoComplete="username"
          icon={<AtSign size={19} />}
        />

        <PasswordField
          {...getFieldProps("password")}
          placeholder="Enter your password"
          autoComplete="current-password"
        />

        {feedback && (
          <div
            className={`feedback ${
              feedback.success
                ? "success"
                : "failure"
            }`}
            role="status"
          >
            {feedback.success ? (
              <CircleCheck size={20} />
            ) : (
              <CircleAlert size={20} />
            )}

            <span>
              {feedback.message}
            </span>

          </div>
        )}

        <button
          className="submit-button"
          type="submit"
          disabled={loading}
        >

          {loading ? (
            <>
              <LoaderCircle
                className="spinner"
                size={21}
              />

              Logging in...
            </>
          ) : (
            "Log in"
          )}

        </button>

      </form>

      <p className="switch-page">

        Don't have an account?{" "}

        <Link to="/signup">
          Create account
        </Link>

      </p>

    </div>
  );
}

export default Login;