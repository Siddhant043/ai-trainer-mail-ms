import "dotenv/config";
import express from "express";
import { startSendOtpConsumer } from "./consumer.js";

const app = express();

startSendOtpConsumer();

const PORT = process.env.PORT || 5002;
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Mail Service is running");
});

app.listen(PORT, () => {
  console.log(`Mail service is running on port ${PORT}`);
});
