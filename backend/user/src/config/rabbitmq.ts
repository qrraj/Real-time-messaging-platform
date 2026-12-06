import amqp from "amqplib";

let channel: amqp.Channel;

export const connectRabbitMQ = async () => {
  try {
    const hostname: string = process.env.RABBITMQ_HOST as string;
    const port: number = Number(process.env.RABBITMQ_PORT);
    const username: string = process.env.RABBITMQ_USERNAME as string;
    const password: string = process.env.RABBITMQ_PASSWORD as string;
    if (!hostname || !port || !username || !password) {
      throw new Error("RabbitMQ connection parameters are missing");
    }
    const connection = await amqp.connect({
      protocol: "amqp",
      hostname,
      port,
      username,
      password,
    });
    channel = await connection.createChannel();
    console.log("Connected to RabbitMQ");
  } catch (err) {
    console.log("failed to connect to RabbitMQ", err);
  }
};

export const publishToQueue = async (queueName: string, message: any) => {
  if (!channel) {
    console.log("RabbitMQ channel is not established");
    return;
  }
  await channel.assertQueue(queueName, { durable: true });
  channel.sendToQueue(queueName, Buffer.from(JSON.stringify(message)), {
    persistent: true,
  });
};
