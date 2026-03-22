import { io, type Socket } from "socket.io-client";
import { useAuthStore } from "@/store/authStore";
import { getApiBase } from "./api";

let socket: Socket | null = null;

export function getSocket(): Socket | null {
  return socket;
}

export function connectSocket(): Socket {
  const token = useAuthStore.getState().token;
  if (!token) throw new Error("Not authenticated");

  socket?.disconnect();

  const url = getApiBase() || window.location.origin;
  socket = io(url, {
    auth: { token },
    transports: ["websocket", "polling"],
    autoConnect: true,
  });

  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
