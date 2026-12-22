import amqp from "amqplib";
import dotenv from "dotenv";
import nodemailer from "nodemailer";
import type { ConsumeMessage } from "amqplib";

dotenv.config();

export const startSendOtpConsumer = async () => {
  const hostname: string = process.env.RABBITMQ_HOST as string;
  const port: number = Number(process.env.RABBITMQ_PORT);
  const username: string = process.env.RABBITMQ_USERNAME as string;
  const password: string = process.env.RABBITMQ_PASSWORD as string;
  if (!hostname || !port || !username || !password) {
    throw new Error("RabbitMQ connection parameters are missing");
  }

  const queueName = "send-otp";
  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_PASSWORD,
    },
  });
  let reconnecting = false;

  const connectWithRetry = async (): Promise<void> => {
    if (reconnecting) return;
    reconnecting = true;

    while (true) {
      try {
        const connection = await amqp.connect({
          protocol: "amqp",
          hostname,
          port,
          username,
          password,
        });
        const channel = await connection.createChannel();
        await channel.assertQueue(queueName, { durable: true });

        const consumeResult = await channel.consume(
          queueName,
          async (msg: ConsumeMessage | null) => {
            try {
              if (!msg) return;
              const { to, subject, body } = JSON.parse(msg.content.toString());
              if (!to) {
                throw new Error("Recipient email address is missing");
              }
              await transporter.sendMail({
                from: "chat-app",
                to,
                subject,
                text: body,
              });
              console.log("Email sent successfully to:", to);
              channel.ack(msg);
            } catch (err) {
              console.error("Failed to send otp:", err);
              if (msg) channel.nack(msg, false, false);
            }
          },
        );
        console.log(
          "Mail service started and waiting for messages in queue:",
          queueName,
        );

        connection.on("error", (err) => {
          console.error("RabbitMQ connection error:", err);
        });
        connection.on("close", () => {
          if (consumeResult.consumerTag) {
            console.warn("RabbitMQ connection closed; reconnecting");
          }
          reconnecting = false;
          connectWithRetry();
        });
        reconnecting = false;
        return;
      } catch (err) {
        console.error(
          "Failed to connect to RabbitMQ; retrying in 5 seconds:",
          err,
        );
        await new Promise((resolve) => setTimeout(resolve, 5000));
      }
    }
  };

  await connectWithRetry();
};
