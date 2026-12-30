require("dotenv").config({ quiet: true });

const { createServer } = require("node:http");

const app = require("./app");
const chatSocket = require("./socket-io");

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

  const port = Number(process.env.PORT || 3000);

  await db.authenticate();

  await initModels();

  const { server } = createChatServer();

  server.on("error", fail);

  server.listen(port, "127.0.0.1", () => {
    console.log(
      "HeyThere running at http://127.0.0.1:" + port
    );
  });
}

function fail(err) {
  console.error(
    "Startup failed:",
    err.original?.code || err.code || err.message
  );

  process.exit(1);
}

if (require.main === module) {
  start().catch(fail);
}

module.exports = {
  createChatServer,
};