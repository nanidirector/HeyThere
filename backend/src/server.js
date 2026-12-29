const { createServer } = require("node:http");

const db = require("./config/database");
const initModels = require("./models/associations");
const app = require("./app");
const chatSocket = require("./realtime/chatSocket");

const port = Number(process.env.PORT || 5000);

async function start() {
  await db.authenticate();

  console.log("MySQL connected.");

  await initModels();

  // Create the HTTP server using our Express application.
  const server = createServer(app);

  // Attach WebSocket functionality.
  chatSocket.attach(server);

  server.listen(port, "127.0.0.1", () => {
    console.log(
      "HeyThere running at http://127.0.0.1:" + port
    );
  });

  server.on("error", fail);
}

function fail(err) {
  console.error(
    "Startup failed:",
    err.original?.code || err.code || err.name
  );

  console.error(
    err.original?.sqlMessage || err.message
  );

  process.exit(1);
}

start().catch(fail);