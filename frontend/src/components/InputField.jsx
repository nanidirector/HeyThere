function InputField({
  label,
  name,
  type = "text",
  icon,
  error,
  children,
  ...props
}) {
  return (
    <div className="form-group">

      <label htmlFor={name}>
        {label}
      </label>

      <div
        className={`input-wrapper ${
          error ? "input-error" : ""
        }`}
      >

        <span className="input-icon" aria-hidden="true">
          {icon}
        </span>

        <input
          id={name}
          name={name}
          type={type}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${name}-error` : undefined
          }
          {...props}
        />

        {children}

      </div>

      {error && (
        <p
          className="error-text"
          id={`${name}-error`}
          role="alert"
        >
          {error}
        </p>
      )}

    </div>
  );
}

export default InputField;