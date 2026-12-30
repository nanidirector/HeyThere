const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { randomUUID } = require("node:crypto");
const { io: connect } = require("socket.io-client");
const jwt = require("jsonwebtoken");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = randomUUID();
process.env.FRONTEND_ORIGIN = "http://localhost:5173";

const { createChatServer } = require("../src/server");
const token = require("../src/utils/token");
const User = require("../src/models/User");
const Message = require("../src/models/Message");

test(
  "Socket identity comes from login",
  { timeout: 10000 },
  async t => {
    t.mock.method(User, "findByPk", async id =>
      [1, 2].includes(id)
        ? { id, name: "User " + id }
        : null
    );

    t.mock.method(Message, "create", async data => ({
      ...data,
      id: 10,
      createdAt: new Date(),
    }));

    const { server, io } = createChatServer();

    const clients = [];

    t.after(async () => {
      for (const client of clients) {
        client.disconnect();
      }

      await new Promise(resolve => io.close(resolve));
    });

    server.listen(0, "127.0.0.1");

    await once(server, "listening");

    function open(session, account = "1") {
      const client = connect(
        "http://127.0.0.1:" + server.address().port,
        {
          path: "/api/socket.io",
          transports: ["websocket"],
          reconnection: false,
          forceNew: true,

          auth: {
            account,
          },

          extraHeaders: {
            Origin: process.env.FRONTEND_ORIGIN,
            Cookie: session
              ? "ht_session=" + session
              : "",
          },
        }
      );

      clients.push(client);

      return client;
    }

    async function denied(
      session,
      account,
      expected = "UNAUTHORIZED"
    ) {
      const [error] = await once(
        open(session, account),
        "connect_error"
      );

      assert.equal(error.message, expected);

      assert.equal(io.sockets.sockets.size, 0);
    }

    const expired = jwt.sign(
      { userId: 1 },
      process.env.JWT_SECRET,
      { expiresIn: -1 }
    );

    await denied(null);

    await denied("invalid");

    await denied(
      jwt.sign(
        { userId: 1 },
        randomUUID(),
        { expiresIn: "1h" }
      )
    );

    await denied(
      jwt.sign(
        { userId: 1 },
        process.env.JWT_SECRET
      )
    );

    await denied(expired);

    await denied(token.sign(99), "99");

    await denied(
      token.sign(1),
      "2",
      "ACCOUNT_CHANGED"
    );

    const client = open(token.sign(1));

    await once(client, "connect");

    const user = io.sockets.sockets.get(
      client.id
    ).data.user;

    assert.deepEqual(user, {
      id: 1,
      name: "User 1",
    });

    const reply = await client
      .timeout(2000)
      .emitWithAck("message:send", {
        senderId: 2,
        recipientId: 2,
        text: "Hello",
        clientId: randomUUID(),
      });

    assert.equal(reply.ok, true);

    assert.equal(reply.message.senderId, 1);

    assert.equal(
      Message.create.mock.calls[0].arguments[0].senderId,
      1
    );
  }
);