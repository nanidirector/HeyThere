const db = require(
  "./config/database"
);

const initModels = require(
  "./models/associations"
);

const app = require("./app");

const port = Number(
  process.env.PORT || 5000
);

// ========================================
// START SERVER
// ========================================

async function start() {
  // Check MySQL connection

  await db.authenticate();

  console.log(
    "MySQL connected."
  );

  // Initialize models and relationships

  await initModels();

  // Start Express server

  const server = app.listen(
    port,

    "127.0.0.1",

    () => {
      console.log(
        "HeyThere running at http://127.0.0.1:" +
          port
      );
    }
  );

  server.on(
    "error",

    fail
  );
}

// ========================================
// HANDLE STARTUP ERRORS
// ========================================

function fail(err) {
  console.error(
    "Startup failed:",

    err.original?.code ||
      err.code ||
      err.name
  );

  console.error(
    err.original?.sqlMessage ||
      err.message
  );

  process.exit(1);
}

start().catch(fail);