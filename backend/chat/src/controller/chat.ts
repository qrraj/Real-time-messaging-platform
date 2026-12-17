import { getReceiverSocketId, io } from "../config/socket.js";
import TryCatch from "../config/trycatch.js";
import type { authRequest } from "../middleware/auth.js";
import { Chat } from "../model/chat.js";
import { Message } from "../model/message.js";
import axios from "axios";

export const createNewChat = TryCatch(async (req: authRequest, res) => {
  const userId = req.user?._id;
  const { otherUserId } = req.body;

  if (!otherUserId) {
    return res.status(400).json({ message: "another user is required" });
  }
  const existingChat = await Chat.findOne({
    users: { $all: [userId, otherUserId], $size: 2 },
  });
  if (existingChat) {
    console.log(existingChat.users);
    return res.status(200).json({
      message: "chat already exist",
      chatId: existingChat._id,
      users: existingChat.users.map((userId) => userId.toString()),
    });
  }
  const newChat = await Chat.create({
    users: [userId, otherUserId],
  });

  return res.status(200).json({
    message: "New Chat created",
    chatId: newChat._id,
    users: newChat.users.map((userId) => userId.toString()),
  });
});

export const getAllChats = TryCatch(async (req: authRequest, res) => {
  const userId = req.user?._id;
  if (!userId) {
    return res.status(400).json({ message: "UserId Missing" });
  }
  const chats = await Chat.find({ users: userId }).sort({ updatedAt: -1 });
  const chatWithUserData = await Promise.all(
    chats.map(async (chat) => {
      const otherUserId = chat.users.find(
        (id) => id.toString() !== userId.toString(),
      );
      const unseenCount = await Message.countDocuments({
        chatId: chat._id,
        sender: { $ne: userId },
        seen: false,
      });
      try {
        const { data } = await axios.get(
          `${process.env.USER_SERVICE}/api/v1/user/${otherUserId}`,
        );
        return {
          user: data,
          chat: {
            ...chat.toObject(),
            latestMessage: chat.latestMessage || null,
            unseenCount,
          },
        };
      } catch (err) {
        console.log(err);
        return {
          user: { _id: otherUserId, name: "unknown user" },
          chat: {
            ...chat.toObject(),
            latestMessage: chat.latestMessage || null,
            unseenCount,
          },
        };
      }
    }),
  );
  return res.status(200).json({ chats: chatWithUserData });
});

export const sendMessage = TryCatch(async (req: authRequest, res) => {
  const senderId = req.user?._id;
  const { chatId, text } = req.body;
  const imageFile = req.file;
  if (!senderId || !chatId) {
    return res
      .status(401)
      .json({ message: "either unauthorized or chatid is required" });
  }
  if (!text && !imageFile) {
    return res
      .status(400)
      .json({ message: "either text or image is required" });
  }
  const chat = await Chat.findById(chatId);
  if (!chat) {
    return res.status(400).json({ message: "Chat not found" });
  }
  const isUserInChat = chat.users.some(
    (userId) => userId.toString() === senderId.toString(),
  );
  if (!isUserInChat) {
    return res
      .status(403)
      .json({ message: "You are not a participants of this chat" });
  }
  const otherUserId = chat.users.find(
    (userId) => userId.toString() !== senderId.toString(),
  );
  if (!otherUserId) {
    return res.status(403).json({ message: "No other user" });
  }

  //socket setup
  const receiverSocketId = getReceiverSocketId(otherUserId.toString());
  let isReceiverInChatRoom = false;

  if (receiverSocketId) {
    const receiverSocket = io.sockets.sockets.get(receiverSocketId);
    if (receiverSocket && receiverSocket.rooms.has(chatId)) {
      isReceiverInChatRoom = true;
    }
  }

  let messageData: any = {
    chatId: chatId,
    sender: senderId,
    seen: isReceiverInChatRoom,
    seenAt: isReceiverInChatRoom ? new Date() : undefined,
  };

  if (imageFile) {
    messageData.image = {
      url: imageFile.path,
      publicId: imageFile.filename,
    };
    messageData.messageType = "image";
    messageData.text = text || "";
  } else {
    messageData.messageType = "text";
    messageData.text = text;
  }
  const message = new Message(messageData);
  const savedMessage = await message.save();
  const latestMessageText = imageFile ? "Image" : text;
  await Chat.findByIdAndUpdate(
    chatId,
    {
      latestMessage: {
        text: latestMessageText,
        sender: senderId,
      },
      updatedAt: new Date(),
    },
    { returnDocument: "after" },
  );

  //emit to socket
  io.to(chatId).emit("newMessage", savedMessage);

  if (receiverSocketId) {
    io.to(receiverSocketId).emit("newMessage", savedMessage);
  }
  const senderSocketId = getReceiverSocketId(senderId.toString());
  if (senderSocketId) {
    io.to(senderSocketId).emit("newMessage", savedMessage);
  }

  if (isReceiverInChatRoom && senderSocketId) {
    io.to(senderSocketId).emit("messageSeen", {
      chatId: chatId,
      seenBy: otherUserId,
      messageIds: [savedMessage._id],
    });
  }

  return res.status(200).json({ message: savedMessage, sender: senderId });
});

export const getMessagesByChat = TryCatch(async (req: authRequest, res) => {
  const userId = req.user?._id;
  const { chatId } = req.params;
  if (!chatId || !userId) {
    return res
      .status(400)
      .json({ message: "either unauthorized or ChatId not found" });
  }
  const chat = await Chat.findById(chatId);
  if (!chat) {
    return res.status(400).json({ message: "Chat not found" });
  }
  const isUserInChat = chat.users.some(
    (user) => user.toString() === userId.toString(),
  );
  if (!isUserInChat) {
    return res
      .status(403)
      .json({ message: "You are not a participants of this chat" });
  }
  const messageToMarkSeen = await Message.find({
    chatId: chatId,
    sender: { $ne: userId },
    seen: false,
  });
  await Message.updateMany(
    {
      chatId: chatId,
      sender: { $ne: userId },
      seen: false,
    },
    {
      seen: true,
      seenAt: new Date(),
    },
  );
  const message = await Message.find({ chatId }).sort({ createdAt: 1 });
  const otherUserId = chat.users.find(
    (id) => id.toString() !== userId.toString(),
  );
  if (!otherUserId) {
    return res.status(403).json({ message: "No other user" });
  }
  try {
    const { data } = await axios.get(
      `${process.env.USER_SERVICE}/api/v1/user/${otherUserId}`,
    );

    //socket work
    if (messageToMarkSeen.length > 0) {
      const otherUserSocketId = getReceiverSocketId(otherUserId.toString());
      if (otherUserSocketId) {
        io.to(otherUserSocketId).emit("messageSeen", {
          chatId: chatId,
          seenBy: userId,
          messageIds: messageToMarkSeen.map((msg) => msg._id),
        });
      }
    }
    res.status(200).json({
      user: data,
      message,
    });
  } catch (err) {
    console.log(err);
    res.status(200).json({
      user: { _id: otherUserId, name: "unknown user" },
      message,
    });
  }
});
