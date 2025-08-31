import "dotenv/config";
import amqp from "amqplib";
import nodemailer from "nodemailer";

let channel: amqp.Channel | null = null;

export const connectRabbitMQ = async () => {
  try {
    const connection = await amqp.connect({
      protocol: "amqp",
      hostname: process.env.RABBITMQ_HOST || "localhost",
      port: parseInt(process.env.RABBITMQ_PORT || "5672", 10),
      username: process.env.RABBITMQ_DEFAULT_USER || "user",
      password: process.env.RABBITMQ_DEFAULT_PASS || "password",
    });

    channel = await connection.createChannel();
    console.log("Connected to RabbitMQ");
  } catch (error) {
    console.error("Error connecting to RabbitMQ:", error);
  }
};

export const startSendOtpConsumer = async () => {
  try {
    await connectRabbitMQ();
    if (!channel) {
      throw new Error("RabbitMQ channel is not initialized");
    }
    const queue = process.env.OTP_QUEUE || "";

    await channel.assertQueue(queue, { durable: true });
    console.log("Waiting for messages in queue:", queue);

    channel.consume(queue, async (msg) => {
      if (msg !== null) {
        const { to, subject, body } = JSON.parse(msg.content.toString());
        console.log("Received message:", { to, subject, body });

        const transporter = nodemailer.createTransport({
          service: process.env.EMAIL_SERVICE || "gmail",
          host: process.env.EMAIL_HOST || "smtp.gmail.com",
          port: parseInt(process.env.EMAIL_PORT || "465", 10),
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
          },
        });

        try {
          await transporter.sendMail({
            from: "ChatApp",
            to,
            subject,
            text: body,
          });
          console.log(`OTP email sent to ${to} with subject "${subject}"`);
        } catch (error) {
          console.error("Error sending email:", error);
        }
        if (channel) {
          channel.ack(msg); // Acknowledge the message
        }
      }
    });
  } catch (error) {
    console.error("Error starting Send OTP consumer:", error);
  }
};
