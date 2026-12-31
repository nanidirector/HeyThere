const { z } = require("zod");

const service = require("../../services/groupService");

const AppError = require("../../utils/AppError");

const { userRoom } = require("./presence");

const groupId = z
  .number()
  .int()
  .positive()
  .max(2147483647);

const open = z.strictObject({
  groupId,
});

const send = z.strictObject({
  groupId,
  text: z.string().trim().min(1).max(2000),
  clientId: z.uuidv4(),
});

const room = id => "group:" + id;

module.exports = function registerGroupChat(io, socket) {
  const user = socket.data.user;

  let selected;

  function on(event, schema, run) {
    socket.on(event, async (body, ack) => {
      if (typeof ack !== "function") return;

      const parsed = schema.safeParse(body);

      if (!parsed.success) {
        return ack({
          ok: false,
          error: "Check your input.",
        });
      }

      try {
        const data = await run(parsed.data);

        ack({
          ok: true,
          ...data,
        });
      } catch (err) {
        if (!(err instanceof AppError)) {
  console.error("Group operation failed", {
    event,
    name: err.name,
    code: err.original?.code || err.code,
    message:
      process.env.NODE_ENV === "development"
        ? err.message
        : undefined,
  });
}
        ack({
          ok: false,
          error:
            err instanceof AppError
              ? err.message
              : "Group request failed.",
        });
      }
    });
  }

  on(
    "group:list",
    z.strictObject({}),
    async () => ({
      groups: await service.list(user.id),
    })
  );

  function added(group) {
    socket
      .to(userRoom(user.id))
      .emit("group:added", group);

    return { group };
  }

  on(
    "group:create",
    z.strictObject({
      name: z.string().trim().min(2).max(60),
    }),
    async ({ name }) => {
      const group = await service.create(user.id, name);

      return added(group);
    }
  );

  on(
    "group:join",
    z.strictObject({
      invite: z.uuidv4(),
    }),
    async ({ invite }) => {
      const group = await service.join(user.id, invite);

      return added(group);
    }
  );

  function close() {
    if (selected) {
      socket.leave(room(selected.groupId));
    }

    selected = null;
  }

  socket.on("group:close", body => {
    if (
      selected &&
      selected.groupId === body?.groupId
    ) {
      close();
    }
  });

  on("group:open", open, async data => {
    close();

    selected = data;

    await service.checkMember(
      user.id,
      data.groupId
    );

    if (!socket.connected || selected !== data) {
      throw new AppError(
        "CANCELLED",
        "Group changed."
      );
    }

    await socket.join(room(data.groupId));

    return {
      messages: await service.history(data.groupId),
    };
  });

  on("group:send", send, async data => {
    const name = room(data.groupId);

    if (!socket.rooms.has(name)) {
      throw new AppError(
        "FORBIDDEN",
        "Open the group first."
      );
    }

    const { created, message } =
      await service.send(user, data);

    if (created) {
      io.to(name).emit("group:message", message);
    }

    return { message };
  });
};