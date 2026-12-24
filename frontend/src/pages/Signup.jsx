import { Link } from "react-router-dom";

import {
  UserRound,
  Mail,
  Phone,
  LoaderCircle,
  CircleCheck,
  CircleAlert,
} from "lucide-react";

import InputField from "../components/InputField";

import PasswordField from "../components/PasswordField";

import useAuthForm from "../hooks/useAuthForm";

import {
  signupUser,
} from "../services/authService";

const initialValues = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
};

function Signup() {
  const {
    getFieldProps,
    handleSubmit,
    loading,
    feedback,
  } = useAuthForm(
    initialValues,
    signupUser
  );

  return (
    <div className="auth-form">

      <div className="form-heading">

        <h2>Create your account</h2>

        <p>
          Join HeyThere and start connecting.
        </p>

      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
      >

        <InputField
          {...getFieldProps("fullName")}
          label="Full name"
          placeholder="Enter your full name"
          autoComplete="name"
          icon={<UserRound size={19} />}
        />

        <InputField
          {...getFieldProps("email")}
          label="Email address"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          icon={<Mail size={19} />}
        />

        <InputField
          {...getFieldProps("phone")}
          label="Phone number"
          type="tel"
          placeholder="+91 98765 43210"
          autoComplete="tel"
          icon={<Phone size={19} />}
        />

        <PasswordField
          {...getFieldProps("password")}
          placeholder="At least 8 characters"
          autoComplete="new-password"
          showStrength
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

              Creating account...
            </>
          ) : (
            "Create account"
          )}

        </button>

      </form>

      <p className="switch-page">

        Already have an account?{" "}

        <Link to="/login">
          Log in
        </Link>

      </p>

    </div>
  );
}

export default Signup;