const express = require("express");
const cookieParser = require("cookie-parser");

const authRoutes = require("./routes/authRoutes");
const messageRoutes = require("./routes/messageRoutes");
const mediaRoutes = require("./routes/mediaRoutes");

const errorMiddleware = require("./middleware/errorMiddleware");

const app = express();

app.disable("x-powered-by");

app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.use(
  express.json({
    limit: "16kb",
  })
);

app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/media", mediaRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found.",
  });
});

app.use(errorMiddleware);

module.exports = app;