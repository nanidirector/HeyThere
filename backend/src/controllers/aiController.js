const ai = require("../services/aiService");
const AppError = require("../utils/AppError");

exports.suggest = async (req, res) => {
  const origin =
    process.env.FRONTEND_ORIGIN ||
    "http://localhost:5173";

  if (
    req.get("Origin") &&
    req.get("Origin") !== origin
  ) {
    throw new AppError(
      "FORBIDDEN",
      "Invalid origin."
    );
  }

  const cancel = new AbortController();

  res.once("close", () => cancel.abort());

  try {
    const suggestions = await ai.suggest(
      req.user.id,
      req.validated,
      cancel.signal
    );

    if (!res.destroyed) {
      res.json({
        suggestions,
      });
    }
  } catch (err) {
    if (cancel.signal.aborted) return;

    if (err instanceof AppError) {
      throw err;
    }

    console.error(
      "AI request failed",
      err.name,
      err.status || err.code
    );

    res.status(err.status === 429 ? 429 : 503).json({
      message:
        err.status === 429
          ? "AI quota reached."
          : "AI unavailable. You can still type.",
    });
  }
};