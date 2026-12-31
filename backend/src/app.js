const path = require("node:path");
const express = require("express");
const cookieParser = require("cookie-parser");

const errorMiddleware = require(
  "./middleware/errorMiddleware"
);

const app = express();

app.disable("x-powered-by");

if (process.env.RAILWAY_ENVIRONMENT_ID) {
  app.set("trust proxy", 1);
}

app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.use(express.json({
  limit: "16kb",
}));

app.use(cookieParser());

app.use(
  "/api/auth",
  require("./routes/authRoutes")
);

app.use(
  "/api/messages",
  require("./routes/messageRoutes")
);

app.use(
  "/api/media",
  require("./routes/mediaRoutes")
);

app.use(
  "/api/ai",
  require("./routes/aiRoutes")
);

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
  });
});

if (process.env.NODE_ENV === "production") {
  const dist = path.resolve(
    __dirname,
    "../../frontend/dist"
  );

  app.use(express.static(dist));

  app.get(
    ["/", "/login", "/signup", "/chat"],
    (req, res) => {
      res.sendFile(
        path.join(dist, "index.html")
      );
    }
  );
}

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found.",
  });
});

app.use(errorMiddleware);

module.exports = app;