import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import chatRoutes from "./routes/chat.js";
import cors from "cors";
import { app, server } from "./config/socket.js";

dotenv.config();

const port = Number(process.env.PORT ?? 5002);

app.use(express.json());
app.use(cors());
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", message: "chat working fine" });
});

app.use("/api/v1", chatRoutes);

async function start(): Promise<void> {
  try {
    await connectDB();
    server.listen(port, "0.0.0.0", () => {
      console.log(`server running on ${port}`);
    });
  } catch (err) {
    console.log("chat service failed to start:", err);
    process.exit(1);
  }
}

start();
