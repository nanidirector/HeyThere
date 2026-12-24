const app = require("./app");

const sequelize = require("./config/database");

require("./models/User");

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    await sequelize.authenticate();

    console.log(
      "MySQL database connected successfully"
    );

    await sequelize.sync();

    console.log(
      "Database tables synchronized successfully"
    );

    const server = app.listen(
      PORT,
      "127.0.0.1",
      () => {
        console.log(
          "Server running on http://127.0.0.1:" + PORT
        );
      }
    );

    server.on("error", (error) => {
      console.error(
        "Server startup failed:",
        error.code
      );

      process.exit(1);
    });

  } catch (error) {
    console.error(
      "Database startup failed:",
      error.original?.code || error.message
    );

    process.exit(1);
  }
}

startServer();