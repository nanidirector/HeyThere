import { useEffect } from "react";

import { socket } from "../services/socket";

import {
  joinPersonalRoom,
} from "../services/messageService";

export default function usePersonalChat(
  myId,
  peerId,
  addChat
) {
  useEffect(() => {
    function join() {
      joinPersonalRoom(peerId).catch(error => {
        console.warn(
          "Could not join chat",
          error.message
        );
      });
    }

    socket.on("connect", join);

    if (socket.connected) {
      join();
    }

    return () => {
      socket.off("connect", join);
    };
  }, [peerId]);

  useEffect(() => {
    function receive({
      sender,
      recipient,
      message,
    }) {
      const mine =
        String(sender.id) === String(myId);

      if (
        !mine &&
        String(recipient.id) !== String(myId)
      ) {
        return;
      }

      const peer = mine ? recipient : sender;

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
  }, [myId, addChat]);
}