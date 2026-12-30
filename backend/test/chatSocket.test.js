const test = require("node:test");

const assert = require("node:assert/strict");

const { once } = require("node:events");

const { randomUUID } = require("node:crypto");

const {
  io: connect,
} = require("socket.io-client");


// ==========================================
// TEST ENVIRONMENT
// ==========================================

process.env.NODE_ENV = "test";

process.env.JWT_SECRET = randomUUID();

process.env.FRONTEND_ORIGIN =
  "http://localhost:5173";


const {
  createChatServer,
} = require("../src/server");

const token = require("../src/utils/token");

const User = require("../src/models/User");

const Message = require("../src/models/Message");

const chatSocket = require(
  "../src/realtime/chatSocket"
);


// ==========================================
// SOCKET.IO INTEGRATION TEST
// ==========================================

test(
  "HeyThere delivers private messages both ways",

  {
    timeout: 10000,
  },

  async (t) => {
    const rows = [];


    // Simulate database user lookup

    t.mock.method(
      User,

      "findByPk",

      async (id) => ({
        id,

        name: "User " + id,
      })
    );


    // Simulate database message insertion

    t.mock.method(
      Message,

      "create",

      async (data) => {
        const row = {
          ...data,

          id: rows.length + 1,

          createdAt: new Date(),
        };

        rows.push(row);

        return row;
      }
    );


    // Create a real Socket.IO server

    const {
      server,
      io,
    } = createChatServer();

    const clients = [];


    // Cleanup after testing

    t.after(async () => {
      for (const client of clients) {
        client.disconnect();
      }

      await new Promise((resolve) => {
        io.close(resolve);
      });
    });


    // Use an automatically available port

    server.listen(0, "127.0.0.1");

    await once(server, "listening");

    const url =
      "http://127.0.0.1:" +
      server.address().port;


    // ======================================
    // CREATE SIMULATED CLIENTS
    // ======================================

    function clientFor(id) {
      const socket = connect(url, {
        path: "/api/socket.io",

        transports: ["websocket"],

        reconnection: false,

        forceNew: true,

        auth: {
          account: String(id),
        },

        extraHeaders: {
          Origin: process.env.FRONTEND_ORIGIN,

          Cookie: id
            ? "ht_session=" + token.sign(id)
            : "",
        },
      });

      clients.push(socket);

      return socket;
    }


    // ======================================
    // TEST UNAUTHENTICATED CONNECTION
    // ======================================

    const [error] = await once(
      clientFor(0),

      "connect_error"
    );

    assert.equal(
      error.message,

      "UNAUTHORIZED"
    );


    // ======================================
    // CONNECT THREE AUTHENTICATED USERS
    // ======================================

    const users = [
      1,
      2,
      3,
    ].map(clientFor);

    await Promise.all(
      users.map((socket) =>
        once(socket, "connect")
      )
    );


    // Store messages received by each client

    const received = users.map((socket) => {
      const inbox = [];

      socket.on("chat", (chat) => {
        inbox.push(...chat.messages);
      });

      return inbox;
    });


    // ======================================
    // SEND A MESSAGE
    // ======================================

    function send(
      socket,
      recipientId,
      text
    ) {
      return socket
        .timeout(2000)
        .emitWithAck(
          "message:send",

          {
            recipientId,

            text,

            clientId: randomUUID(),
          }
        );
    }


    const [alice, bob] = users;


    // Alice sends a message to Bob

    assert.equal(
      (
        await send(
          alice,
          2,
          "Hi Bob"
        )
      ).ok,

      true
    );


    // Bob replies to Alice

    assert.equal(
      (
        await send(
          bob,
          1,
          "Hi Alice"
        )
      ).ok,

      true
    );


    // Empty messages must be rejected

    assert.equal(
      (
        await send(
          alice,
          2,
          "  "
        )
      ).ok,

      false
    );


    // Verify public broadcasting

    const updates = users.map(
      (socket) => once(socket, "contacts")
    );

    chatSocket.contactsChanged();

    await Promise.all(updates);


    // ======================================
    // VERIFY DATABASE OPERATIONS
    // ======================================

    assert.equal(rows.length, 2);

    assert.deepEqual(
      rows.map((message) => message.senderId),

      [1, 2]
    );


    // ======================================
    // VERIFY MESSAGE DELIVERY
    // ======================================

    assert.deepEqual(
      received[0].map(
        (message) => message.text
      ),

      ["Hi Bob", "Hi Alice"]
    );

    assert.deepEqual(
      received[1].map(
        (message) => message.text
      ),

      ["Hi Bob", "Hi Alice"]
    );


    // Verify sender and receiver ownership

    assert.deepEqual(
      received[0].map(
        (message) => message.mine
      ),

      [true, false]
    );

    assert.deepEqual(
      received[1].map(
        (message) => message.mine
      ),

      [false, true]
    );


    // Third user must receive no private messages

    assert.deepEqual(
      received[2],

      []
    );
  }
);