const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { randomUUID } = require("node:crypto");
const { io: connect } = require("socket.io-client");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = randomUUID();
process.env.FRONTEND_ORIGIN = "http://localhost:5173";

const { createChatServer } = require("../src/server");

const {
  roomFor,
} = require("../src/socket-io/handlers/chat");

const token = require("../src/utils/token");
const User = require("../src/models/User");
const Message = require("../src/models/Message");

const alice = {
  id: 1,
  name: "Alice",
};

const bob = {
  id: 2,
  name: "Bob",
};

const cara = {
  id: 3,
  name: "Cara",
};

async function start(t) {
  t.mock.method(User, "findByPk", async id =>
    [alice, bob, cara].find(
      user => String(user.id) === String(id)
    ) ?? null
  );

  t.mock.method(User, "findOne", async ({ where }) => {
    if (where.email === "alice@example.com") {
      return alice;
    }

    if (where.email === "bob@example.com") {
      return bob;
    }

    return null;
  });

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

  const url =
    "http://127.0.0.1:" + server.address().port;

  return {
    url,
    io,
    clients,
  };
}

test("Both users generate the same room ID", () => {
  assert.equal(
    roomFor(1, 2),
    "dm:1:2"
  );

  assert.equal(
    roomFor(2, 1),
    roomFor(1, 2)
  );

  assert.equal(
    roomFor(2, 10),
    "dm:10:2"
  );

  assert.notEqual(
    roomFor(1, 23),
    roomFor(12, 3)
  );
});

const cases = [
  [
    "Missing login",
    null,
    "bob@example.com",
    401,
    "UNAUTHORIZED",
  ],
  [
    "Invalid email",
    1,
    "bad@",
    400,
    "INVALID_INPUT",
  ],
  [
    "Own email",
    1,
    "alice@example.com",
    400,
    "INVALID_INPUT",
  ],
  [
    "Unknown email",
    1,
    "missing@example.com",
    404,
    "NOT_FOUND",
  ],
  [
    "Alice finds Bob",
    1,
    " BOB@EXAMPLE.COM ",
    200,
    bob,
  ],
  [
    "Bob finds Alice",
    2,
    "alice@example.com",
    200,
    alice,
  ],
];

for (const [name, id, email, status, expected] of cases) {
  test(name, { timeout: 10000 }, async t => {
    const { url } = await start(t);

    const path = "/api/messages/lookup";

    const headers = {
      "Content-Type": "application/json",
    };

    if (id !== null) {
      headers.Cookie = "ht_session=" + token.sign(id);

      headers["X-Chat-User"] = String(id);
    }

    const response = await fetch(url + path, {
      method: "POST",

      headers,

      body: JSON.stringify({
        email,
      }),

      signal: AbortSignal.timeout(5000),
    });

    const text = await response.text();

    const details = [
      "POST " + path + " with " + JSON.stringify({ email }),

      "Expected " + status + " " + JSON.stringify(expected),

      "Received " + response.status,

      "Response: " + text,
    ].join("\n");

    assert.equal(
      response.status,
      status,
      details
    );

    const data = JSON.parse(text);

    if (status === 200) {
      assert.deepEqual(
        data.user,
        expected,
        details
      );
    } else {
      assert.equal(
        data.code,
        expected,
        details
      );
    }
  });
}

test(
  "Private rooms isolate messages",
  { timeout: 15000 },
  async t => {
    const {
      url,
      io,
      clients,
    } = await start(t);

    t.mock.method(Message, "create", async data => ({
      ...data,
      id: 1,
      createdAt: new Date(),
    }));

    for (const id of [1, 2, 3]) {
      const client = connect(url, {
        path: "/api/socket.io",

        transports: ["websocket"],

        autoConnect: false,

        reconnection: false,

        forceNew: true,

        auth: {
          account: String(id),
        },

        extraHeaders: {
          Origin: process.env.FRONTEND_ORIGIN,

          Cookie: "ht_session=" + token.sign(id),
        },
      });

      clients.push(client);

      await new Promise((resolve, reject) => {
        client.once("connect", resolve);

        client.once("connect_error", reject);

        client.connect();
      });
    }

    const [a, b, c] = clients;

    const received = clients.map(client => {
      const inbox = [];

      client.on("new_message", data => {
        inbox.push(data.message.text);
      });

      client.on("chat", data => {
        inbox.push(data.messages[0].text);
      });

      return inbox;
    });

    const emit = (client, event, data) =>
      client.timeout(2000).emitWithAck(event, data);

    const join = (client, recipientId, roomId) =>
      emit(client, "join_room", {
        recipientId,
        roomId,
      });

    const roomId = roomFor(1, 2);

    const body = {
      recipientId: 2,
      roomId,
      text: "Hello",
      clientId: randomUUID(),
    };

    const beforeJoin = await emit(
      a,
      "new_message",
      body
    );

    assert.equal(beforeJoin.ok, false);

    assert.deepEqual(
      await join(a, 2, roomId),
      {
        ok: true,
        roomId,
      }
    );

    assert.deepEqual(
      await join(b, 1, roomFor(2, 1)),
      {
        ok: true,
        roomId,
      }
    );

    assert.equal(
      (await join(c, 1, roomId)).ok,
      false
    );

    assert.equal(
      (await join(c, 1, roomFor(3, 1))).ok,
      true
    );

    const wrong = await emit(
      a,
      "new_message",
      {
        ...body,
        roomId: roomFor(1, 3),
      }
    );

    assert.equal(wrong.ok, false);

    const reply = await emit(
      a,
      "new_message",
      {
        ...body,
        senderId: 3,
      }
    );

    assert.equal(
      reply.ok,
      true,
      reply.error
    );

    assert.equal(
      reply.message.senderId,
      1
    );

    b.emit("leave_room", {
      roomId,
    });

    const late = await emit(
      b,
      "new_message",
      {
        ...body,
        recipientId: 1,
        clientId: randomUUID(),
      }
    );

    assert.equal(late.ok, false);

    assert.equal(
      io.sockets.sockets
        .get(b.id)
        .rooms.has(roomId),
      false
    );

    const done = clients.map(client =>
      once(client, "checked")
    );

    io.emit("checked");

    await Promise.all(done);

    assert.deepEqual(received, [
      ["Hello"],
      ["Hello"],
      [],
    ]);

    assert.equal(
      Message.create.mock.callCount(),
      1
    );

    assert.equal(
      Message.create.mock.calls[0].arguments[0].senderId,
      1
    );
  }
);