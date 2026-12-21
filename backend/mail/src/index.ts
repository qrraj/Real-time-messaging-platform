import express from "express";
import dotenv from "dotenv";
import { startSendOtpConsumer } from "./consumer.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT ?? 3000);

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", message: "mail service working fine" });
});

async function start(): Promise<void> {
  try {
    await startSendOtpConsumer();
    app.listen(port, "0.0.0.0", () => {
      console.log(`Server is running on port ${port}`);
    });
  } catch (err) {
    console.log("mail service not working fine:", err);
  }
}

start();
