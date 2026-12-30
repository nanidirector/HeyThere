import { useEffect } from "react";

import { socket } from "../services/socket";

import {
  joinPersonalRoom,
  leavePersonalRoom,
  roomFor,
} from "../services/messageService";

export default function usePersonalChat(
  myId,
  peerId,
  addChat,
  setError
) {
  const roomId =
    peerId == null
      ? null
      : roomFor(myId, peerId);

  useEffect(() => {
    if (!roomId) {
      return;
    }

    let active = true;

    function join() {
      joinPersonalRoom(myId, peerId).catch(err => {
        if (active && socket.connected) {
          setError(err.message);
        }
      });
    }

    socket.on("connect", join);

    if (socket.connected) {
      join();
    }

    return () => {
      active = false;

      socket.off("connect", join);

      leavePersonalRoom(roomId);
    };
  }, [myId, peerId, roomId, setError]);

  useEffect(() => {
    if (!roomId) {
      return;
    }

    function receive(data) {
      if (data.roomId !== roomId) {
        return;
      }

      const {
        sender,
        recipient,
        message,
      } = data;

      const mine =
        String(sender.id) === String(myId);

      const peer = mine
        ? recipient
        : sender;

      addChat({
        id: peer.id,
        name: peer.name,

        messages: [
          {
            ...message,
            mine,
          },
        ],
      });
    }

    socket.on("new_message", receive);

    return () => {
      socket.off("new_message", receive);
    };
  }, [myId, roomId, addChat]);
}