function userRoom(id) {
  return "user:" + id;
}

function createPresence(io) {
  const counts = new Map();

  function register(socket) {
    const id = String(socket.data.user.id);

    socket.join(userRoom(id));

    counts.set(
      id,
      (counts.get(id) || 0) + 1
    );

    io.emit("presence", [...counts.keys()]);

    socket.once("disconnect", () => {
      const remaining = counts.get(id) - 1;

      if (remaining > 0) {
        counts.set(id, remaining);
      } else {
        counts.delete(id);
      }

      io.emit("presence", [...counts.keys()]);
    });
  }

  function isOnline(id) {
    return counts.has(String(id));
  }

  return {
    register,
    isOnline,
  };
}

module.exports = {
  createPresence,
  userRoom,
};