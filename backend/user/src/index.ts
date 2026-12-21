import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import userRoutes from "./routes/user.js";
import { connectRabbitMQ } from "./config/rabbitmq.js";
import { connectRedis } from "./config/redis.js";
import cors from "cors";
dotenv.config();

const app = express();
const PORT = Number(process.env.PORT ?? 5000);

app.use(express.json());
app.use(cors());
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", message: "user working fine" });
});

app.use("/api/v1", userRoutes);

async function start(): Promise<void> {
  try {
    await connectDB();
    await connectRabbitMQ();
    await connectRedis();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (err) {
    console.log("User service failed to start:", err);
    process.exit(1);
  }
}

start();
