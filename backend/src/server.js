require("dotenv").config({
  quiet: true,
});

const app = require("./app");

const sequelize = require("./config/database");

const User = require("./models/User");

const Message = require("./models/Message");

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    await sequelize.authenticate();

    console.log(
      "MySQL database connected successfully"
    );

    await User.sync();

    console.log(
      "Users table synchronized successfully"
    );

    await Message.sync();

    console.log(
      "Messages table synchronized successfully"
    );

    const server = app.listen(
      PORT,
      "127.0.0.1",
      () => {
        console.log(
          "Server running on http://127.0.0.1:" +
            PORT
        );
      }
    );

    server.on("error", (error) => {
      console.error(
        "Server error:",
        error.message
      );

      process.exit(1);
    });
  } catch (error) {
    console.error(
      "Database startup failed"
    );

    console.error(
      "Error name:",
      error.name
    );

    console.error(
      "Error code:",
      error.original?.code || error.code
    );

    console.error(
      "Error message:",
      error.original?.sqlMessage ||
        error.message
    );

    process.exit(1);
  }
}

startServer();