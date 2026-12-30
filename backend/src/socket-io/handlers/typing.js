const { randomUUID } = require("node:crypto");
const { userRoom } = require("./presence");

function registerTyping(io, socket, isOnline) {
  const from = String(socket.data.user.id);

  const key = randomUUID();

  let peer;
  let idle;

  function stop() {
    clearTimeout(idle);

    if (peer) {
      io.to(userRoom(peer)).emit("typing", {
        key,
        from,
        active: false,
      });
    }

    peer = null;
  }

  socket.on("typing", data => {
    const to = data?.to;

    if (
      typeof to !== "string" ||
      to === from ||
      !isOnline(to)
    ) {
      return;
    }

    if (data.active === false && peer === to) {
      return stop();
    }

    if (data.active !== true) {
      return;
    }

    if (peer !== to) {
      stop();
    }

    peer = to;

    io.to(userRoom(to)).emit("typing", {
      key,
      from,
      active: true,
    });

    clearTimeout(idle);

    idle = setTimeout(stop, 3200);
  });

  socket.once("disconnect", stop);
}

module.exports = registerTyping;