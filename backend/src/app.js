const express = require("express");

const cookieParser = require("cookie-parser");

const {
  UniqueConstraintError,
} = require("sequelize");

const authRoutes = require("./routes/authRoutes");

const messageRoutes = require("./routes/messageRoutes");

const {
  logout,
} = require("./middleware/session");

const app = express();

app.disable("x-powered-by");

// Parse incoming JSON

app.use(
  express.json({
    limit: "10kb",
  })
);

// Parse cookies

app.use(cookieParser());

// Logout API

app.post("/api/auth/logout", logout);

// Authentication APIs

app.use("/api/auth", authRoutes);

// Message APIs

app.use("/api/messages", messageRoutes);

// Unknown routes

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found.",
  });
});

// Global error handling

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (
    err instanceof UniqueConstraintError &&
    req.originalUrl.startsWith("/api/auth/")
  ) {
    return res.status(409).json({
      success: false,

      message:
        "An account with this email or phone already exists.",
    });
  }

  if ([400, 413, 415].includes(err.status)) {
    return res.status(err.status).json({
      success: false,

      message:
        "Check the JSON format and request size.",
    });
  }

  console.error(
    "Request failed:",
    err.name,
    err.original?.code
  );

  res.status(500).json({
    success: false,

    message:
      "Server error. Try again later.",
  });
});

module.exports = app;