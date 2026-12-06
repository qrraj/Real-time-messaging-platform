import express from "express";
import dotenv from "dotenv";
import { startSendOtpConsumer } from "./consumer.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

startSendOtpConsumer();

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
