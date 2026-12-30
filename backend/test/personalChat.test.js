const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { randomUUID } = require("node:crypto");
const { io: connect } = require("socket.io-client");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = randomUUID();
process.env.FRONTEND_ORIGIN = "http://localhost:5173";

const { createChatServer } = require("../src/server");
const token = require("../src/utils/token");
const User = require("../src/models/User");
const Message = require("../src/models/Message");

test(
  "Private rooms isolate messages",
  { timeout: 10000 },
  async t => {
    t.mock.method(User, "findByPk", async id =>
      [1, 2, 3].includes(id)
        ? { id, name: "User " + id }
        : null
    );

    t.mock.method(Message, "create", async data => ({
      ...data,
      id: 1,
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

    for (const id of [1, 2, 3]) {
      const client = connect(
        "http://127.0.0.1:" + server.address().port,
        {
          path: "/api/socket.io",

          transports: ["websocket"],

          auth: {
            account: String(id),
          },

          reconnection: false,

          extraHeaders: {
            Origin: process.env.FRONTEND_ORIGIN,
            Cookie: "ht_session=" + token.sign(id),
          },
        }
      );

      clients.push(client);

      await once(client, "connect");
    }

    const [a, b, c] = clients;

    const events = clients.map(client => {
      const received = [];

      client.on("new_message", data => {
        received.push(data.message.text);
      });

      client.on("chat", data => {
        received.push(data.messages[0].text);
      });

      return received;
    });

    const emit = (client, event, data) =>
      client.timeout(2000).emitWithAck(event, data);

    t.mock.method(User, "findOne", async ({ where }) =>
      where.email === "bob@example.com"
        ? { id: 2, name: "Bob" }
        : null
    );

    const found = await emit(
      a,
      "find_user",
      " BOB@example.com "
    );

    assert.deepEqual(found.user, {
      id: 2,
      name: "Bob",
    });

    const roomId = "dm:1:2";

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

    const join = (client, recipientId, roomId) =>
      emit(client, "join_room", {
        recipientId,
        roomId,
      });

    assert.equal(
      (await join(a, 2, roomId)).roomId,
      roomId
    );

    assert.equal(
      (await join(b, 1, roomId)).roomId,
      roomId
    );

    assert.equal(
      (await join(c, 1, roomId)).ok,
      false
    );

    assert.equal(
      (await join(c, 1, "dm:1:3")).ok,
      true
    );

    const wrong = await emit(a, "new_message", {
      ...body,
      roomId: "dm:1:3",
    });

    assert.equal(wrong.ok, false);

    const reply = await emit(a, "new_message", {
      ...body,
      senderId: 3,
    });

    assert.equal(reply.ok, true);

    assert.equal(reply.message.senderId, 1);

    b.emit("leave_room", {
      roomId,
    });

    const late = await emit(b, "new_message", {
      ...body,
      recipientId: 1,
    });

    assert.equal(late.ok, false);

    assert.equal(
      io.sockets.sockets.get(b.id).rooms.has(roomId),
      false
    );

    const done = clients.map(client =>
      once(client, "checked")
    );

    io.emit("checked");

    await Promise.all(done);

    assert.deepEqual(events, [
      ["Hello"],
      ["Hello"],
      [],
    ]);

    assert.equal(
      Message.create.mock.callCount(),
      1
    );
  }
);