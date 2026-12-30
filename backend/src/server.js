require("dotenv").config({
  quiet: true,
});

const { createServer } = require("node:http");

const app = require("./app");

const chatSocket = require("./realtime/chatSocket");


function createChatServer() {
  const server = createServer(app);

  const io = chatSocket.attach(server);

  return {
    server,
    io,
  };
}


async function start() {
  const db = require("./config/database");

  const initModels = require("./models/associations");

  const port = Number(
    process.env.PORT || 3000
  );


  // Connect to MySQL

  await db.authenticate();

  console.log(
    "MySQL database connected successfully"
  );


  // Initialize database models

  await initModels();

  console.log(
    "Database models initialized successfully"
  );


  // Create HTTP and Socket.IO server

  const { server } = createChatServer();


  // Handle server errors

  server.on("error", fail);


  // Start listening

  server.listen(
    port,
    "127.0.0.1",
    () => {
      console.log(
        "HeyThere running at http://127.0.0.1:" +
          port
      );

      console.log(
        "Socket.IO server initialized successfully"
      );

      console.log(
        "Waiting for client connections..."
      );
    }
  );
}

function fail(err) {
  console.error(
    "Startup failed:",
    err.original?.code ||
      err.code ||
      err.message
  );

  process.exit(1);
}


if (require.main === module) {
  start().catch(fail);
}


// Export for automated testing

module.exports = {
  createChatServer,
};