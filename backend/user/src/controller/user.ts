import TryCatch from "../config/trycatch.js";
import { redisClient } from "../config/redis.js";
import { publishToQueue } from "../config/rabbitmq.js";
import { User } from "../model/User.js";
import { generateWebToken } from "../config/generateToken.js";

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

  res.json({ message: "User Verified", user, token });
});
