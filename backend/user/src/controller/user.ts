import type { Response } from "express";
import TryCatch from "../config/trycatch.js";
import { redisClient } from "../config/redis.js";
import { publishToQueue } from "../config/rabbitmq.js";
import { User, type IUser } from "../model/User.js";
import { generateWebToken } from "../config/generateToken.js";
import type { authRequest } from "../middleware/auth.js";

export const loginUser = TryCatch(async (req, res) => {
  const { email } = req.body;

  if (typeof email !== "string" || !email.trim()) {
    return res.status(400).json({ message: "Valid email is required" });
  }
  const rateLimitKey = `otp:ratelimit:${email}`;
  const rateLimit = await redisClient.get(rateLimitKey);
  if (rateLimit) {
    return res
      .status(429)
      .json({ message: "Too many requests. Please try again later" });
  }
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  const otpkey = `otp:${email}`;

  await redisClient.set(otpkey, otp, { EX: 300 });
  await redisClient.set(rateLimitKey, "true", { EX: 60 });
  const message = {
    to: email.trim(),
    subject: "Your otp code",
    body: `Your otp code is ${otp} . It will expire in 5 minutes`,
  };
  await publishToQueue("send-otp", message);
  res.status(200).json({ message: "OTP sent successfully" });
});

export const verifyUser = TryCatch(async (req, res) => {
  const { email, otp: enteredotp } = req.body;
  if (!email || !enteredotp) {
    return res.json(400).json({ message: "otp and email are required" });
  }
  const otpkey = `otp:${email}`;
  const storedotp = await redisClient.get(otpkey);
  if (!storedotp || storedotp !== enteredotp) {
    return res.status(400).json({ message: "Invalid or expired Otp" });
  }
  await redisClient.del(otpkey);

  let user = await User.findOne({ email });

  if (!user) {
    const name = email.slice(0, 8);
    user = await User.create({ name, email });
  }
  const token = generateWebToken(user);

  return res.json({ message: "User Verified", user, token });
});

export const myprofile = TryCatch(async (req: authRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const user = req.user as IUser;
  return res.status(200).json(user);
});

export const updateName = TryCatch(async (req: authRequest, res) => {
  const user = await User.findById(req.user?._id);
  if (!user) {
    return res.status(400).json({ message: "User not found" });
  }
  user.name = req.body.name;
  await user.save();
  const token = generateWebToken(user);
  return res.status(200).json({
    message: "User name updatetd successfully",
    user,
    token,
  });
});

export const getAllUser = TryCatch(async (req: authRequest, res) => {
  const users = await User.find();
  return res.status(200).json(users);
});

export const getUser = TryCatch(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(400).json({ message: "User not found" });
  }
  return res.status(200).json(user);
});
