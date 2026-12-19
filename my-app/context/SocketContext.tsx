"use client";

import { io, Socket } from "socket.io-client";
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { chat_service, useAppData } from "./AppContext";

export const chat_socket_url = process.env.NEXT_PUBLIC_CHAT_SOCKET_URL || "http://localhost:5002";

interface SocketContextType {
  socket: Socket | null;
  onlineUsers: string[];
}

const Socketcontext = createContext<SocketContextType>({
  socket: null,
  onlineUsers: [],
});

interface ProviderProps {
  children: ReactNode;
}

export const SocketProvider: React.FC<ProviderProps> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const { user } = useAppData();
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);

  useEffect(() => {
    if (!user?._id) return;
    const newSocket = io(chat_socket_url, {
      query: {
        userId: user._id,
      },
    });

    setSocket(newSocket);
    newSocket.on("getOnlineUser", (users: string[]) => {
      setOnlineUsers(users);
    });
    return () => {
      newSocket.disconnect();
    };
  }, [user?._id]);
  return (
    <Socketcontext.Provider value={{ socket, onlineUsers }}>
      {children}
    </Socketcontext.Provider>
  );
};

export const useSocketData = (): SocketContextType => {
  const context = useContext(Socketcontext);
  if (!context) {
    throw new Error("socket is not available");
  }
  return context;
};
