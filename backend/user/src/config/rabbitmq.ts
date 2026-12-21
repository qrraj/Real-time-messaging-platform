import amqp from "amqplib";

type RabbitConnection = Awaited<ReturnType<typeof amqp.connect>>;
type RabbitChannel = Awaited<ReturnType<RabbitConnection["createChannel"]>>;

let connection: RabbitConnection | null = null;
let channel: RabbitChannel | null = null;

let connecting: Promise<RabbitChannel> | null = null;

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

const getChannel = async (): Promise<RabbitChannel> => {
  if (channel) return channel;
  if (connecting) return connecting;

  const hostname: string = process.env.RABBITMQ_HOST as string;
  const port: number = Number(process.env.RABBITMQ_PORT);
  const username: string = process.env.RABBITMQ_USERNAME as string;
  const password: string = process.env.RABBITMQ_PASSWORD as string;

  if (
    !hostname ||
    !Number.isInteger(port) ||
    port <= 0 ||
    !username ||
    !password
  ) {
    throw new Error("RabbitMQ connection parameters are missing");
  }

  connecting = (async () => {
    while (true) {
      try {
        if (!connection) {
          const newConnection = await amqp.connect({
            protocol: "amqp",
            hostname,
            port,
            username,
            password,
          });
          connection = newConnection;

          console.log("Connected to RabbitMq");

          newConnection.on("error", (err) => {
            console.error("RabbitMq connection error", err);
          });

          newConnection.on("close", () => {
            console.log("Rabbitmq connection closed");

            if (connection === newConnection) {
              connection = null;
              channel = null;
            }
          });
        }
        const activeConnection = connection;
        if (!activeConnection) continue;

        const newChannel = await activeConnection.createChannel();

        newChannel.on("error", (err) => {
          console.error("RabbitMQ channel error", err);
        });

        newChannel.on("close", () => {
          console.log("Rabbitmq channel closed");

          if (channel === newChannel) {
            channel = null;
          }
        });

        channel = newChannel;
        console.log("RabbitMq channel established");
        return newChannel;
      } catch (err) {
        console.log("Failed to establish RabbitMq connection", err);

        const failedConnection = connection;

        connection = null;
        channel = null;

        if (failedConnection) {
          await failedConnection.close().catch(() => undefined);
        }

        await sleep(5000);
      }
    }
  })();
  try {
    return await connecting;
  } finally {
    connecting = null;
  }
};

export const connectRabbitMQ = async (): Promise<void> => {
  await getChannel();
};

export const publishToQueue = async (
  queueName: string,
  message: unknown,
): Promise<void> => {
  const activeChannel = await getChannel();

  const payload = JSON.stringify(message);
  if (payload === undefined) {
    throw new Error("Message cannot be converted into Json");
  }

  try {
    await activeChannel.assertQueue(queueName, {
      durable: true,
    });
    activeChannel.sendToQueue(queueName, Buffer.from(payload), {
      persistent: true,
    });
  } catch (err) {
    throw err;
  }
};
