const express = require("express");

const authRoutes = require("./routes/authRoutes");

const errorHandler = require(
  "./middleware/errorHandler"
);

const app = express();


app.disable("x-powered-by");


// Parse incoming JSON

app.use(
  express.json({
    limit: "10kb",
  })
);


// Authentication routes

app.use("/api/auth", authRoutes);


// Handle unknown routes

app.use((req, res) => {
  return res.status(404).json({
    success: false,

    message: "Route not found.",
  });
});


// Centralized error handling

app.use(errorHandler);

module.exports = app;