"use client";
import ChatSidebar from "@/components/ChatSidebar";
import Loading from "@/components/Loading";
import { useAppData, User } from "@/context/AppContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useState } from "react";
import toast from "react-hot-toast";
import { chat_service } from "@/context/AppContext";
import Cookies from "js-cookie";
import axios from "axios";
import ChatHeader from "@/components/ChatHeader";
import ChatMessages from "@/components/ChatMessages";
import MessageInput from "@/components/MessageInput";

export interface Message {
  _id: string;
  chatId: string;
  sender: string;
  text?: string;
  image?: {
    url: string;
    publicId: string;
  };
  messageType: "text" | "image";
  seen: boolean;
  seenAt?: string;
  createdAt: string;
  updatedAt: string;
}

const ChatApp = () => {
  const {
    loading,
    isAuth,
    logoutUser,
    chats,
    user: loggedInUser,
    users,
    fetchChats,
    setChats,
  } = useAppData();
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [message, setMessage] = useState<string>("");
  const [sidebar, setSidebar] = useState<boolean>(false);
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [showAllUsers, setShowAllUsers] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(
    null,
  );
  const handlelogout = () => {
    logoutUser();
  };
  const router = useRouter();
  useEffect(() => {
    if (!isAuth && !loading) {
      router.push("/login");
    }
  }, [isAuth, router, loading]);

  async function fetchChat() {
    try {
      const token = Cookies.get("token");
      const { data } = await axios.get(
        `${chat_service}/api/v1/message/${selectedUser}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      setMessages(data.message);
      setUser(data.user);
      await fetchChats();
    } catch (err) {
      console.error(err);
      toast.error("Failed to load Messages");
    }
  }

  async function createChat(u: User) {
    try {
      const token = Cookies.get("token");
      const { data } = await axios.post(
        `${chat_service}/api/v1/chat/new`,
        {
          userId: loggedInUser?._id,
          otherUserId: u._id,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      setSelectedUser(data.chatId);
      setShowAllUsers(false);
      await fetchChats();
    } catch (err) {
      toast.error("failed to start chat");
    }
  }

  useEffect(() => {
    if (selectedUser) {
      fetchChat();
    }
  }, [selectedUser]);

  const handleSendMessage = async (
    e: any,
    imageFile?: File | null,
  ): Promise<void> => {
    e.preventDefault();

    if ((!message?.trim() && !imageFile) || !selectedUser) {
      return;
    }
    const token = Cookies.get("token");
    try {
      const formData = new FormData();
      formData.append("chatId", selectedUser);
      if (message?.trim()) {
        formData.append("text", message);
      }
      if (imageFile) {
        formData.append("image", imageFile);
      }
      const { data } = await axios.post(
        `${chat_service}/api/v1/message`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        },
      );
      setMessages((prev) => {
        const currentMessages = prev || [];
        const messageExists = currentMessages.some(
          (msg) => msg._id === data.message._id,
        );
        if (!messageExists) {
          return [...currentMessages, data.message];
        }
        return currentMessages;
      });
      setMessage("");
      const displayText = imageFile ? "image" : message;
    } catch (err: any) {
      toast.error(err.response.data.message);
    }
  };
  const handleTyping = (value: string) => {
    setMessage(value);
    if (!selectedUser) return;
  };
  if (loading) {
    return <Loading />;
  }
  return (
    <div className="min-h-screen flex bg-gray-900 text-white overflow-hidden relative">
      <ChatSidebar
        selectedUser={selectedUser}
        setSelectedUser={setSelectedUser}
        users={users}
        chats={chats}
        handlelogout={handlelogout}
        loggedInUser={loggedInUser}
        showAllUsers={showAllUsers}
        setShowAllUsers={setShowAllUsers}
        sidebar={sidebar}
        setSidebar={setSidebar}
        createChat={createChat}
      />
      <div
        className="min-w-0 min-h-0 flex-1 flex flex-col justify-between p-4 backdrop-blur-xl
      bg-white/10 border border-white/10"
      >
        <ChatHeader user={user} setSidebar={setSidebar} isTyping={isTyping} />
        <ChatMessages
          selectedUser={selectedUser}
          messages={messages}
          loggedInUser={loggedInUser}
        />
        <MessageInput
          selectedUser={selectedUser}
          setMessage={handleTyping}
          message={message}
          handleMessageSend={handleSendMessage}
        />
      </div>
    </div>
  );
};

export default ChatApp;
