import { useRef, useState } from "react";

import { validateField } from "../utils/validation";

function useAuthForm(initialValues, submitAction) {
  const [values, setValues] = useState(initialValues);

  const [touched, setTouched] = useState({});

  const [loading, setLoading] = useState(false);

  const [feedback, setFeedback] = useState(null);

  const submitting = useRef(false);

  function handleChange(event) {
    const { name, value } = event.target;

    setValues((previousValues) => ({
      ...previousValues,
      [name]: value,
    }));

    setFeedback(null);
  }

  function handleBlur(event) {
    const { name } = event.target;

    setTouched((previous) => ({
      ...previous,
      [name]: true,
    }));
  }

  function getFieldProps(name) {
    return {
      name,
      value: values[name],
      onChange: handleChange,
      onBlur: handleBlur,

      error: touched[name]
        ? validateField(name, values[name])
        : "",

      disabled: loading,
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting.current) {
      return;
    }

    setFeedback(null);

    const fieldNames = Object.keys(values);

    const allTouched = {};

    fieldNames.forEach((name) => {
      allTouched[name] = true;
    });

    setTouched(allTouched);

    const firstInvalidField = fieldNames.find(
      (name) => validateField(name, values[name])
    );

    if (firstInvalidField) {
      event.currentTarget.elements
        .namedItem(firstInvalidField)
        ?.focus();

      return;
    }

    try {
      submitting.current = true;

      setLoading(true);

      const result = await submitAction(values);

      setFeedback(result);

      if (result.success) {
        setValues(initialValues);
        setTouched({});
      }

    } catch (error) {
      console.error("Form submission failed:", error);

      setFeedback({
        success: false,
        message: "Something went wrong. Please try again.",
      });

    } finally {
      submitting.current = false;

      setLoading(false);
    }
  }

  return {
    getFieldProps,
    handleSubmit,
    loading,
    feedback,
  };
}

export default useAuthForm;