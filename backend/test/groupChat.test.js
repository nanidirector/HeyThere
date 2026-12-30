const test = require("node:test");

const assert = require("node:assert/strict");

const { once } = require("node:events");

const { randomUUID } = require("node:crypto");

const { io: connect } = require("socket.io-client");

process.env.JWT_SECRET = randomUUID();

process.env.FRONTEND_ORIGIN =
  "http://localhost:5173";

const { createChatServer } =
  require("../src/server");

const { sign } = require("../src/utils/token");

const User = require("../src/models/User");

const {
  Member,
  GroupMessage,
} = require("../src/models/groups");

test(
  "Only group members can read, send and receive",
  { timeout: 10000 },
  async t => {
    t.mock.method(
      User,
      "findByPk",
      async id => ({
        id,
        name: "User " + id,
      })
    );

    t.mock.method(
      Member,
      "findOne",
      async ({ where }) => {
        if (
          where.groupId === 7 &&
          [1, 2].includes(where.userId)
        ) {
          return where;
        }

        return null;
      }
    );

    t.mock.method(
      GroupMessage,
      "findAll",
      async () => []
    );

    t.mock.method(
      GroupMessage,
      "create",
      async data => ({
        ...data,
        id: 1,
        createdAt: new Date(),
      })
    );

    const { io, server } = createChatServer();

    const clients = [];

    t.after(async () => {
      clients.forEach(c => c.disconnect());

      await new Promise(resolve =>
        io.close(resolve)
      );
    });

    server.listen(0, "127.0.0.1");

    await once(server, "listening");

    const received = [[], [], []];

    for (const id of [1, 2, 3]) {
      const c = connect(
        "http://127.0.0.1:" +
          server.address().port,
        {
          path: "/api/socket.io",

          transports: ["websocket"],

          auth: {
            account: String(id),
          },

          extraHeaders: {
            Origin: process.env.FRONTEND_ORIGIN,

            Cookie: "ht_session=" + sign(id),
          },
        }
      );

      clients.push(c);

      c.on("group:message", m => {
        received[id - 1].push(m.text);
      });

      await once(c, "connect");
    }

    const [a, b, outsider] = clients;

    const emit = (client, event, body) =>
      client
        .timeout(2000)
        .emitWithAck(event, body);

    const open = c =>
      emit(c, "group:open", {
        groupId: 7,
      });

    const data = {
      groupId: 7,
      text: "Hello",
      clientId: randomUUID(),
    };

    assert.equal((await open(a)).ok, true);

    assert.equal((await open(b)).ok, true);

    assert.equal(
      (await open(outsider)).ok,
      false
    );

    assert.equal(
      (
        await emit(
          outsider,
          "group:send",
          data
        )
      ).ok,
      false
    );

    assert.equal(
      (
        await emit(a, "group:send", {
          ...data,
          senderId: 3,
        })
      ).ok,
      false
    );

    assert.equal(
      (
        await emit(a, "group:send", data)
      ).message.senderId,
      1
    );

    const delivered = clients.map(c =>
      once(c, "done")
    );

    io.emit("done");

    await Promise.all(delivered);

    assert.deepEqual(received, [
      ["Hello"],
      ["Hello"],
      [],
    ]);

    assert.equal(
      GroupMessage.create.mock.callCount(),
      1
    );
  }
);