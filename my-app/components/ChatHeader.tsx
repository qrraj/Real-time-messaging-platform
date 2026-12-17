import { User } from "@/context/AppContext";
import { Menu, UserCircle, UserRound } from "lucide-react";
import React from "react";

interface ChatHeaderProps {
  user: User | null;
  setSidebar: (open: boolean) => void;
  isTyping: boolean;
  onlineUsers: string[];
}
const ChatHeader = ({
  user,
  setSidebar,
  isTyping,
  onlineUsers,
}: ChatHeaderProps) => {
  const isOnlineUser = user && onlineUsers.includes(user?._id);
  return (
    <>
      <div className="sm:hidden fixed top-4 right-4 z-30">
        <button
          className="p-3 bg-gray-800 hover:bg-gray-700 
        rounded-lg transition-colors"
          onClick={() => setSidebar(true)}
        >
          <Menu className="w-5 h-5 text-gray-200" />
        </button>
      </div>
      {/* chat Header */}
      <div className="mb-6 bg-gray-800 rounded-lg border border-gray-700 p-6">
        <div className="flex items-center gap-4">
          {user ? (
            <>
              <div className="relative">
                <div
                  className="w-14 h-14 rounded-full bg-gray-700 flex items-center
                justify-center"
                >
                  <UserRound className="w-8 h-8 text-gray-300" />
                </div>
                {isOnlineUser && (
                  <span
                    className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full
                          bg-green-500 border-2 border-gray-900"
                  >
                    <span
                      className="absolute inset-0 rounded-full bg-green-500
                    animate-ping opacity-75"
                    ></span>
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-1">
                  <h2 className="text-2xl font-bold text-white truncate">
                    {user.name}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  {isTyping ? (
                    <div className="flex items-center gap-2 text-sm">
                      <div className="flex gap-1">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce"></div>
                        <div
                          className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce"
                          style={{ animationDelay: "0.1s" }}
                        ></div>
                        <div
                          className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce"
                          style={{ animationDelay: "0.2s" }}
                        ></div>
                      </div>
                      <div>
                        <span className="text-blue-500 font-medium">
                          typing...
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-2 h-2 rounded-full ${isOnlineUser ? "bg-green-500" : "bg-gray-500"}`}
                      ></div>
                      <span
                        className={`text-sm font-medium ${isOnlineUser ? "text-green-500" : "text-gray-500"}`}
                      >
                        {isOnlineUser ? "Online" : "Offline"}{" "}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-4">
              <div
                className="w-14 h-14 rounded-full bg-gray-700 flex items-center
                justify-center"
              >
                <UserRound className="w-8 h-8 text-gray-300" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-300">
                  Select a conversation
                </h2>
                <p className="text-sm mt-1 text-gray-300">
                  Pick Chat from the sidebar menu to start messaging
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default ChatHeader;
