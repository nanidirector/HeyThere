const express = require("express");

const cookieParser = require(
  "cookie-parser"
);

const authRoutes = require(
  "./routes/authRoutes"
);

const messageRoutes = require(
  "./routes/messageRoutes"
);

const errorMiddleware = require(
  "./middleware/errorMiddleware"
);

const app = express();

// Disable Express identification header

app.disable("x-powered-by");

// Prevent caching private API responses

app.use((req, res, next) => {
  res.set(
    "Cache-Control",
    "no-store"
  );

  next();
});

// Parse incoming JSON

app.use(
  express.json({
    limit: "16kb",
  })
);

// Parse authentication cookies

app.use(cookieParser());

// Authentication endpoints

app.use(
  "/api/auth",
  authRoutes
);

// Message endpoints

app.use(
  "/api/messages",
  messageRoutes
);

// Handle unknown endpoints

app.use((req, res) => {
  res.status(404).json({
    success: false,

    message: "Route not found.",
  });
});

// Centralized error handling

app.use(errorMiddleware);

module.exports = app;